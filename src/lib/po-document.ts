import { normalizeMobile, isSaudiMobile } from "./po-supplier";

/**
 * Reads a purchase order from the text layer of a PDF by looking for its printed
 * labels ("Supplier", "Ship-to address", "Unit rate"…). It returns the values and
 * where each section sits on the page, so the form and the highlights agree.
 *
 * It only reports what the document says. Photos and scans have no text layer, and
 * a layout without recognisable labels returns null.
 */

/** A run of document text with its box, in fractions of the page size. */
export type TextBox = { str: string; x: number; y: number; w: number; h: number };

export type PoSection = "supplier" | "order" | "delivery" | "repayment";
export type PoRegion = {
  section: PoSection;
  label: string;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type PoDocument = {
  supplier: { company: string; crs: string[]; contacts: { name: string; phone: string }[] };
  reference: string;
  /** Dates are "YYYY-MM-DD", or empty when the PO doesn't show a readable one. */
  date: string;
  items: { product: string; sku: string; unit: string; qty: string; uom: string }[];
  currency: string;
  delivery: { address: string; city: string; date: string };
  regions: PoRegion[];
};

/* ---------- Values ---------- */

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Reads "11 Sep 2026", "September 11, 2026", "2026-09-11" and day-first "11/09/2026". */
export function parsePoDate(text: string): string {
  const ymd = (y: string, m: number, d: string) => {
    const day = Number(d);
    return m >= 1 && m <= 12 && day >= 1 && day <= 31
      ? `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`
      : "";
  };
  const month = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
  let m = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return ymd(m[1], Number(m[2]), m[3]);
  m = text.match(/(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3,9})\.?,?[\s-]+(\d{4})/i);
  if (m) return ymd(m[3], month(m[2]), m[1]);
  m = text.match(/([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i);
  if (m) return ymd(m[3], month(m[1]), m[2]);
  m = text.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{4})/);
  return m ? ymd(m[3], Number(m[2]), m[1]) : "";
}

/** "1,000.00" becomes "1000"; anything that isn't a number becomes "". */
const parseAmount = (text: string) => {
  const m = text.replace(/,/g, "").match(/\d+(?:\.\d+)?/);
  return m ? String(Number(m[0])) : "";
};

/* ---------- Labels ---------- */

const LABELS = {
  supplier: /^(supplier|vendor|seller)( name| details)?$/i,
  buyer: /^(buyer|bill[- ]?to|customer|purchaser)( name| details)?$/i,
  reference:
    /^((po|p\.o\.|purchase order|order) )?(number|no\.?|#|ref(erence)?( (number|no\.?))?)$/i,
  date: /^((issue|order|po|purchase order) )?date( issued)?$/i,
  shipName: /^(ship|deliver)[- ]?to name$/i,
  shipTo: /^((ship|deliver)[- ]?to( address)?|(delivery|shipping) address)$/i,
  deliveryDate: /^((requested|expected|required) )?(delivery|shipping) date$/i,
  terms: /^payment ?terms$/i,
  total: /^(order |grand )?total( (amount|due))?( \([a-z]{3}\))?$/i,
  other: /^(notes?|items?( and amounts)?( \(.*\))?|subtotal.*|discount|net amount|tax|vat)$/i,
};
type LabelKey = keyof typeof LABELS;

const COLUMNS = {
  product: /^(description|items?|product)( (description|name))?$/i,
  sku: /^(sku|(item |product )?code|part (no\.?|number))$/i,
  qty: /^(qty|quantity)\b/i,
  uom: /^(uom|unit)$/i,
  unit: /^(unit (rate|price|cost)|rate|price)\b/i,
  rest: /./,
};
const SUMMARY_ROW = /^(sub ?-?total|total|net|discount|tax|vat|order total|grand total)\b/i;

type Segment = TextBox & { page: number; label: LabelKey | null; inline: string };

/** Joins the runs of one visual phrase, which PDFs often split in the middle of a word. */
function toSegments(boxes: TextBox[], page: number): Segment[] {
  const sorted = boxes
    .filter((b) => b.str.trim())
    .sort((a, b) => (Math.abs(a.y - b.y) < 0.004 ? a.x - b.x : a.y - b.y));
  const out: TextBox[] = [];
  for (const b of sorted) {
    const last = out[out.length - 1];
    const gap = last ? b.x - (last.x + last.w) : 1;
    if (last && Math.abs(last.y - b.y) < 0.004 && gap > -0.01 && gap < 0.013) {
      const joiner = gap > 0.0025 && !/\s$/.test(last.str) && !/^\s/.test(b.str) ? " " : "";
      last.str += joiner + b.str;
      last.w = b.x + b.w - last.x;
      last.h = Math.max(last.h, b.h);
    } else out.push({ ...b });
  }
  return out.map((b) => {
    const str = b.str.replace(/\s+/g, " ").trim();
    // "Reference: PO-1" carries its value on the same line; "Reference" has it nearby.
    const [, head, inline] = str.match(/^([^:]{2,30}):\s*(.*)$/) ?? ["", str, ""];
    const label =
      (Object.keys(LABELS) as LabelKey[]).find((k) => LABELS[k].test(head.trim())) ?? null;
    return { ...b, str, page, label, inline: label ? inline : "" };
  });
}

/** A label's value: on the same line after a colon, else directly below, else to its right. */
function valueOf(label: Segment, all: Segment[], multiline: boolean): Segment[] {
  const onPage = all.filter((s) => s.page === label.page && s !== label);
  const lines: Segment[] = [];
  let bottom = label.y;
  for (const s of onPage.filter((s) => s.y > label.y + 0.004 && Math.abs(s.x - label.x) < 0.02)) {
    if (s.label || s.y - bottom > label.h * 2.4) break;
    lines.push(s);
    bottom = s.y;
    if (!multiline) break;
  }
  if (label.inline) return multiline ? lines : [];
  if (lines.length) return lines;
  const right = onPage
    .filter((s) => Math.abs(s.y - label.y) < 0.006 && s.x > label.x)
    .sort((a, b) => a.x - b.x)[0];
  return right && !right.label ? [right] : [];
}

const union = (parts: TextBox[]) => {
  const x = Math.min(...parts.map((p) => p.x));
  const y = Math.min(...parts.map((p) => p.y));
  return {
    x,
    y,
    w: Math.max(...parts.map((p) => p.x + p.w)) - x,
    h: Math.max(...parts.map((p) => p.y + p.h)) - y,
  };
};

/* ---------- Items table ---------- */

function readItems(all: Segment[]) {
  const row = (s: Segment) =>
    all.filter((o) => o.page === s.page && Math.abs(o.y - s.y) < 0.006).sort((a, b) => a.x - b.x);
  const first = all.find(
    (s) => COLUMNS.product.test(s.str) && row(s).some((o) => COLUMNS.qty.test(o.str)),
  );
  if (!first) return null;
  const header = row(first);
  const columns = header.map((h, i) => ({
    key: (Object.keys(COLUMNS) as (keyof typeof COLUMNS)[]).find((k) => COLUMNS[k].test(h.str))!,
    from: i === 0 ? 0 : h.x - 0.01,
    to: header[i + 1] ? header[i + 1].x - 0.01 : 1,
  }));
  const columnOf = (s: Segment) => {
    const overlap = (c: (typeof columns)[number]) =>
      Math.min(c.to, s.x + s.w) - Math.max(c.from, s.x);
    return columns.reduce((best, c) => (overlap(c) > overlap(best) ? c : best)).key;
  };

  const items: PoDocument["items"] = [];
  const used: Segment[] = [...header];
  let bottom = first.y;
  const below = all.filter((s) => s.page === first.page && s.y > first.y + 0.006);
  for (let i = 0; i < below.length; ) {
    const cells = row(below[i]);
    i += Math.max(1, below.slice(i).filter((s) => cells.includes(s)).length);
    if (cells[0].y - bottom > first.h * 5 || SUMMARY_ROW.test(cells[0].str)) break;
    const text = (key: keyof typeof COLUMNS) =>
      cells
        .filter((c) => columnOf(c) === key)
        .map((c) => c.str)
        .join(" ");
    const qty = parseAmount(text("qty"));
    if (qty && text("product")) {
      items.push({
        product: text("product"),
        sku: text("sku"),
        unit: parseAmount(text("unit")),
        qty,
        uom:
          text("uom") ||
          text("qty")
            .replace(/[\d.,\s]+/, "")
            .trim(),
      });
    } else if (items.length && text("product") && cells.length === 1) {
      items[items.length - 1].product += ` ${text("product")}`;
    } else break;
    used.push(...cells);
    bottom = cells[0].y;
  }
  return items.length ? { items, used } : null;
}

/* ---------- The document ---------- */

export function readPoDocument(pages: TextBox[][]): PoDocument | null {
  const all = pages.flatMap((boxes, i) => toSegments(boxes, i + 1));
  const regions: PoRegion[] = [];
  const mark = (section: PoSection, label: string, parts: Segment[]) =>
    regions.push({ section, label, page: parts[0].page, ...union(parts) });
  const find = (key: LabelKey, multiline = false) => {
    for (const label of all.filter((s) => s.label === key)) {
      const value = valueOf(label, all, multiline);
      const lines = [label.inline, ...value.map((v) => v.str)].filter(Boolean);
      if (lines.length) return { lines, parts: [label, ...value] };
    }
    return null;
  };

  const supplier = find("supplier", true);
  if (supplier) mark("supplier", "Supplier", supplier.parts);
  const reference = find("reference");
  if (reference) mark("order", "PO number", reference.parts);
  const date = find("date");
  if (date) mark("order", "PO date", date.parts);
  const table = readItems(all);
  if (table) mark("order", "Items", table.used);
  const total = find("total");
  if (total) {
    mark("order", "Order total", total.parts);
    mark("repayment", "Order total", total.parts);
  }
  const shipName = find("shipName");
  if (shipName) mark("delivery", "Ship-to name", shipName.parts);
  const shipTo = find("shipTo", true);
  if (shipTo) mark("delivery", "Delivery address", shipTo.parts);
  const deliveryDate = find("deliveryDate");
  if (deliveryDate) mark("delivery", "Delivery date", deliveryDate.parts);
  const terms = find("terms", true);
  if (terms) mark("repayment", "Payment terms", terms.parts);

  // One recognised label could be a coincidence in any PDF; two make it a purchase order.
  if ([supplier, reference, table, shipTo].filter(Boolean).length < 2) return null;

  const crsIn = (lines: string[]) =>
    lines.flatMap((l) =>
      Array.from(
        l.matchAll(/(?:\bc\.?r\.?\b|commercial reg\w*)\D{0,14}(\d{10})(?!\d)/gi),
        (m) => m[1],
      ),
    );
  const supplierLines = supplier?.lines ?? [];
  const own = crsIn(supplierLines);
  const phone = supplierLines
    .flatMap((l) => l.match(/\+?[\d][\d\s()-]{7,}\d/g) ?? [])
    .find(isSaudiMobile);
  const contact = supplierLines
    .map((l) => l.match(/^(?:contact|attn)\.?:?\s+([^\d+]+)/i)?.[1].trim())
    .find(Boolean);

  const address = shipTo?.lines ?? [];
  const cityLine = address.length > 1 ? address[address.length - 1] : "";
  return {
    supplier: {
      company: supplierLines[0] ?? "",
      crs: Array.from(new Set(own.length ? own : crsIn(all.map((s) => s.str)))),
      contacts: phone ? [{ name: contact ?? "", phone: normalizeMobile(phone) }] : [],
    },
    reference: reference?.lines[0] ?? "",
    date: parsePoDate(date?.lines[0] ?? ""),
    items: table?.items ?? [],
    currency:
      all
        .map((s) => s.str.match(/\((?:amounts in )?([A-Z]{3})\)/)?.[1])
        .find((c): c is string => !!c) ?? "",
    delivery: {
      address: address.join(", "),
      city: cityLine.includes(",") ? cityLine.split(",")[0].trim() : "",
      date: parsePoDate(deliveryDate?.lines[0] ?? ""),
    },
    regions,
  };
}
