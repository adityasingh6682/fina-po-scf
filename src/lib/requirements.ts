/**
 * Purchasing requirements shared with FINA (open sourcing) or sent to one
 * FINA Network supplier (quote request). Prototype store kept in
 * sessionStorage; rules are pure so they can be tested without a browser.
 */
export type RequirementItem = {
  id: string;
  sku: string;
  qty: string;
  uom: string;
  priceMin: string;
  priceMax: string;
};

export type RequirementDraft = {
  /** Locked supplier for a quote request; null for open FINA sourcing. */
  supplierId: string | null;
  title: string;
  expectedDeliveryDate: string;
  addressId: string | null;
  docName: string | null;
  notes: string;
  items: RequirementItem[];
};

export type Requirement = RequirementDraft & {
  id: string;
  ref: string;
  createdAt: string; // ISO
  updatedAt: string | null; // ISO, set on resubmit
};

export const NOTES_MAX = 500;

export const emptyRequirementItem = (id: string): RequirementItem => ({
  id,
  sku: "",
  qty: "",
  uom: "pcs",
  priceMin: "",
  priceMax: "",
});

export const emptyRequirementDraft = (supplierId: string | null, addressId: string | null, itemId: string): RequirementDraft => ({
  supplierId,
  title: "",
  expectedDeliveryDate: "",
  addressId,
  docName: null,
  notes: "",
  items: [emptyRequirementItem(itemId)],
});

/** Items shown after a quotation is read successfully (prototype extraction). */
export function sampleQuotationItems(): RequirementItem[] {
  return [
    { id: "q1", sku: "A4 Copy Paper 80gsm (Box of 5 reams)", qty: "40", uom: "box", priceMin: "68", priceMax: "75" },
    { id: "q2", sku: "HP 26A Black Toner Cartridge", qty: "12", uom: "pcs", priceMin: "410", priceMax: "" },
    { id: "q3", sku: "Ergonomic Office Chair – Mesh Back", qty: "8", uom: "pcs", priceMin: "", priceMax: "" },
  ];
}

export const SEED_REQUIREMENT: Requirement = {
  id: "req_seed_1",
  ref: "REQ-2026-0411",
  supplierId: "s2",
  title: "Q1 Office Laptops",
  expectedDeliveryDate: "2026-12-24",
  addressId: "addr_1",
  docName: null,
  notes: "Prefer 3-year commercial warranty.",
  items: [{ id: "seed_item_1", sku: "Dell Latitude 5540 Laptop (16GB)", qty: "20", uom: "pcs", priceMin: "3200", priceMax: "3500" }],
  createdAt: "2026-12-13T11:15:00.000Z",
  updatedAt: null,
};

export type RequirementItemErrors = Partial<Record<"sku" | "qty" | "priceMin" | "priceMax", string>>;
export type RequirementErrors = { items?: string; notes?: string; itemErrors: Record<string, RequirementItemErrors> };

const num = (s: string) => {
  const n = Number(s);
  return s.trim() !== "" && Number.isFinite(n) ? n : null;
};

/** Name and quantity are required per item; prices are optional but must be sensible. */
export function validateRequirement(d: RequirementDraft): RequirementErrors {
  const errors: RequirementErrors = { itemErrors: {} };
  if (d.items.length === 0) errors.items = "Add at least one item to continue.";
  if (d.notes.length > NOTES_MAX) errors.notes = `Keep notes under ${NOTES_MAX} characters.`;
  for (const item of d.items) {
    const e: RequirementItemErrors = {};
    if (!item.sku.trim()) e.sku = "Enter the SKU or product name.";
    const qty = num(item.qty);
    if (qty === null) e.qty = "Enter the quantity.";
    else if (qty <= 0) e.qty = "Quantity must be more than 0.";
    const min = num(item.priceMin);
    const max = num(item.priceMax);
    if (item.priceMin.trim() && (min === null || min <= 0)) e.priceMin = "Price must be more than 0.";
    if (item.priceMax.trim() && (max === null || max <= 0)) e.priceMax = "Price must be more than 0.";
    else if (min !== null && max !== null && max < min) e.priceMax = "Max price can't be below the desired price.";
    if (Object.keys(e).length > 0) errors.itemErrors[item.id] = e;
  }
  return errors;
}

export function isRequirementValid(d: RequirementDraft): boolean {
  const e = validateRequirement(d);
  return !e.items && !e.notes && Object.keys(e.itemErrors).length === 0;
}

/** Lowest and highest line value for one item, or null when no price was given. */
export function itemRange(item: RequirementItem): { min: number; max: number } | null {
  const qty = num(item.qty);
  const lo = num(item.priceMin);
  const hi = num(item.priceMax);
  if (qty === null || qty <= 0 || (lo === null && hi === null)) return null;
  const low = lo ?? hi ?? 0;
  const high = hi ?? lo ?? 0;
  return { min: qty * Math.min(low, high), max: qty * Math.max(low, high) };
}

/**
 * Estimated total across priced items. `unpriced` counts items left open to
 * supplier pricing; when every item is open, min and max are null.
 */
export function estimateTotal(items: RequirementItem[]): { min: number | null; max: number | null; unpriced: number } {
  let min = 0;
  let max = 0;
  let priced = 0;
  for (const item of items) {
    const r = itemRange(item);
    if (!r) continue;
    priced += 1;
    min += r.min;
    max += r.max;
  }
  if (priced === 0) return { min: null, max: null, unpriced: items.length };
  return { min, max, unpriced: items.length - priced };
}

/** Next reference in the REQ-YYYY-NNNN series, continuing from the highest number used that year. */
export function nextReference(existing: Pick<Requirement, "ref">[], year: number): string {
  const prefix = `REQ-${year}-`;
  const highest = existing.reduce((top, r) => {
    if (!r.ref.startsWith(prefix)) return top;
    const n = Number(r.ref.slice(prefix.length));
    return Number.isFinite(n) && n > top ? n : top;
  }, 0);
  return `${prefix}${String(highest + 1).padStart(4, "0")}`;
}

export function createRequirement(list: Requirement[], draft: RequirementDraft, id: string, now: Date): Requirement {
  return { ...draft, id, ref: nextReference(list, now.getFullYear()), createdAt: now.toISOString(), updatedAt: null };
}

/** Updates the same record in place: reference and submitted time stay, it becomes Resubmitted. */
export function resubmitRequirement(list: Requirement[], id: string, draft: RequirementDraft, now: Date): Requirement[] {
  return list.map((r) => (r.id === id ? { ...r, ...draft, updatedAt: now.toISOString() } : r));
}

export type RequirementStatus = "With FINA team" | "Resubmitted";
export const requirementStatus = (r: Pick<Requirement, "updatedAt">): RequirementStatus =>
  r.updatedAt ? "Resubmitted" : "With FINA team";

export type RequirementType = "FINA Sourcing" | "Quote Request";
export const requirementType = (r: Pick<Requirement, "supplierId">): RequirementType =>
  r.supplierId ? "Quote Request" : "FINA Sourcing";

export function itemSummary(items: RequirementItem[]): string {
  const first = items[0];
  if (!first) return "No items";
  const head = `${first.sku} (${first.qty} ${first.uom})`;
  return items.length > 1 ? `${head} + ${items.length - 1} more` : head;
}

const KEY = "fina.requirements";

function readStored(): Requirement[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.sessionStorage.getItem(KEY) || "[]") as Requirement[];
  } catch {
    return [];
  }
}

/**
 * Every request the buyer can see, newest first. Existing-user demos include
 * the sample request unless the buyer has already edited it.
 */
export function readRequirements(includeSample: boolean): Requirement[] {
  const stored = readStored();
  const list = includeSample && !stored.some((r) => r.id === SEED_REQUIREMENT.id) ? [...stored, SEED_REQUIREMENT] : stored;
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function findRequirement(id: string): Requirement | undefined {
  return readRequirements(true).find((r) => r.id === id);
}

export function saveNewRequirement(draft: RequirementDraft): Requirement {
  const all = readRequirements(true);
  const created = createRequirement(all, draft, `req_${crypto.randomUUID()}`, new Date());
  window.sessionStorage.setItem(KEY, JSON.stringify([created, ...readStored()]));
  return created;
}

export function saveResubmission(id: string, draft: RequirementDraft): Requirement | undefined {
  const all = resubmitRequirement(readRequirements(true), id, draft, new Date());
  const updated = all.find((r) => r.id === id);
  if (!updated) return undefined;
  const stored = readStored().filter((r) => r.id !== id);
  window.sessionStorage.setItem(KEY, JSON.stringify([updated, ...stored]));
  return updated;
}
