import type { PoOrderDetails } from "./po-order-details";
import { formatDate } from "../lib/format-date";
import type { PoRegion, PoSection, TextBox } from "../lib/po-document";
import { normalizeMobile, type SelectedSupplier } from "../lib/po-supplier";

/**
 * Finds where the details on the current step appear in the uploaded document.
 *
 * This is a plain text match against the PDF's own text layer — it is not
 * extraction. A value is highlighted only if the document really contains it,
 * so photos and scanned PDFs (no text layer) produce no highlights.
 */

/** One detail to look for; any of its spellings counts as a match. */
export type DocTerm = { key: string; label: string; values: string[] };
/** A run of document text with its box, in fractions of the page size. */
export type { TextBox };
export type HitBox = { key: string; label: string; x: number; y: number; w: number; h: number };

/** Shorter values (a quantity of "2", a UOM of "m") would match all over the page. */
const MIN_LENGTH = 3;

const clean = (value: string) => value.toLowerCase().replace(/\s+/g, " ").trim();
const usable = (values: string[]) =>
  Array.from(new Set(values.map(clean))).filter((value) => value.length >= MIN_LENGTH);

/** The common ways a document might print a "2026-10-17" date. */
export function dateVariants(ymd: string): string[] {
  const [y, m, d] = ymd.split("-");
  if (!y || !m || !d) return [];
  const long = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d))).toLocaleDateString("en-US", {
    month: "long",
    timeZone: "UTC",
  });
  return [
    ymd,
    formatDate(ymd),
    `${d}/${m}/${y}`,
    `${d}-${m}-${y}`,
    `${d}.${m}.${y}`,
    `${m}/${d}/${y}`,
    `${Number(d)} ${long} ${y}`,
    `${long} ${Number(d)}, ${y}`,
  ];
}

/** "1250" as typed, plus "1,250.00" and "1250.00" as a document would print it. */
export function amountVariants(raw: string): string[] {
  const n = Number(raw);
  if (!raw.trim() || !Number.isFinite(n)) return [];
  return [
    raw.trim(),
    n.toFixed(2),
    n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  ];
}

/** A mobile as a document may group it, with or without the country code or leading zero. */
export function phoneVariants(raw: string): string[] {
  const n = normalizeMobile(raw);
  if (n.length !== 9) return [raw];
  const local = `${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}`;
  return [`+966 ${local}`, `+966${n}`, `0${local}`, `0${n}`, local, n];
}

function term(key: string, label: string, values: string[]): DocTerm[] {
  const kept = usable(values);
  return kept.length ? [{ key, label, values: kept }] : [];
}

const STEP_SECTIONS: Record<number, PoSection[]> = {
  1: ["supplier"],
  2: ["order"],
  3: ["delivery"],
  4: ["repayment"],
  5: ["supplier", "order", "delivery"],
};

/** The parts of a readable PO that belong to a step, so View Uploaded File points at them directly. */
export const regionsForStep = (step: number, regions: PoRegion[]): PoRegion[] =>
  regions.filter((r) => STEP_SECTIONS[step]?.includes(r.section));

/** The details each step asks the user to check, as things to find in the document. */
export function buildDocTerms(
  step: number,
  draft: {
    supplier: SelectedSupplier | null;
    order: PoOrderDetails;
    delivery: { address: string; city: string; date: string };
  },
): DocTerm[] {
  const s = draft.supplier;
  const supplier = s
    ? [
        ...term("supplier.company", "Company name", [s.company, s.company.replace(/\.+$/, "")]),
        ...term("supplier.cr", "CR number", [s.cr]),
        ...term("supplier.contact", "Contact name", [s.contact]),
        ...term("supplier.phone", "Mobile number", phoneVariants(s.phone)),
      ]
    : [];
  const order = [
    ...term("order.reference", "PO reference number", [draft.order.reference]),
    ...term("order.date", "PO date", dateVariants(draft.order.date)),
    ...draft.order.items.flatMap((item) => [
      ...term(`item.${item.id}.sku`, "SKU", [item.sku]),
      ...term(`item.${item.id}.product`, "Product", [item.product]),
      ...term(`item.${item.id}.unit`, "Unit price", amountVariants(item.unit)),
    ]),
  ];
  const d = draft.delivery;
  const delivery = [
    // An address is rarely printed exactly as typed, so each comma-separated part counts.
    ...term("delivery.address", "Delivery address", [d.address, ...d.address.split(",")]),
    ...term("delivery.city", "City", [d.city]),
    ...term("delivery.date", "Expected delivery date", dateVariants(d.date)),
  ];
  if (step === 1) return supplier;
  if (step === 2) return order;
  if (step === 3) return delivery;
  if (step === 5) return [...supplier, ...order, ...delivery];
  return [];
}

const isWordChar = (ch: string | undefined) => !!ch && /[a-z0-9]/.test(ch);

/** Boxes around every whole-word occurrence of the terms in one page's text. */
export function findHits(boxes: TextBox[], terms: DocTerm[]): HitBox[] {
  // Join the page's text runs with single spaces, remembering which run each character came from.
  let text = "";
  const runs: { start: number; end: number; box: TextBox }[] = [];
  for (const box of boxes) {
    const str = box.str.toLowerCase();
    if (!str.trim()) continue;
    runs.push({ start: text.length, end: text.length + str.length, box });
    text += `${str} `;
  }

  const hits: HitBox[] = [];
  for (const t of terms) {
    for (const needle of t.values) {
      if (needle.length < MIN_LENGTH) continue;
      for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + 1)) {
        const end = at + needle.length;
        // "85.00" must not light up inside "1,285.00".
        if (isWordChar(text[at - 1]) || isWordChar(text[end])) continue;
        for (const run of runs) {
          if (run.end <= at || run.start >= end) continue;
          const length = run.end - run.start;
          const from = (Math.max(at, run.start) - run.start) / length;
          const to = (Math.min(end, run.end) - run.start) / length;
          hits.push({
            key: t.key,
            label: t.label,
            x: run.box.x + from * run.box.w,
            y: run.box.y,
            w: (to - from) * run.box.w,
            h: run.box.h,
          });
        }
      }
    }
  }
  return hits;
}
