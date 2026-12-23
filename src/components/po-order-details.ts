export type PoLineItem = {
  id: string;
  sku: string;
  product: string;
  unit: string;
  qty: string;
  uom: string;
};

export type PoOrderDetails = {
  reference: string;
  date: string;
  items: PoLineItem[];
  /** True when the entered unit prices already contain VAT; left out, VAT is added on top. */
  pricesIncludeVat?: boolean;
};

export const VAT_RATE = 0.15;

export const emptyLineItem = (id: string): PoLineItem => ({
  id, sku: "", product: "", unit: "", qty: "", uom: "",
});

export const EMPTY_ORDER_DETAILS: PoOrderDetails = {
  reference: "", date: "", items: [emptyLineItem("initial")],
};

/** Design-preview fixture only; no document parsing is performed. */
export function sampleFetchedOrderDetails(): PoOrderDetails {
  return {
    reference: "PO-2026-045",
    date: "2026-10-17",
    items: [
      { id: "sample-1", sku: "PMP-001", product: "Industrial water pump", unit: "1250", qty: "2", uom: "pcs" },
      { id: "sample-2", sku: "VLV-025", product: "Brass ball valve — 25 mm", unit: "85", qty: "10", uom: "pcs" },
      { id: "sample-3", sku: "PIP-050", product: "PVC pressure pipe — 50 mm", unit: "32.50", qty: "20", uom: "m" },
    ],
  };
}

export function lineTotal(item: PoLineItem): number {
  const unit = Number(item.unit);
  const qty = Number(item.qty);
  return Number.isFinite(unit) && Number.isFinite(qty) && unit >= 0 && qty >= 0
    ? Math.round((unit * qty + Number.EPSILON * Math.max(1, unit * qty)) * 100) / 100
    : 0;
}

export type OrderTotals = { base: number; vat: number; total: number };

/** Splits the entered prices into base and VAT; switching the mode never changes the prices themselves. */
export function orderTotals(items: PoLineItem[], pricesIncludeVat = false): OrderTotals {
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const entered = round2(items.reduce((sum, item) => sum + lineTotal(item), 0));
  if (pricesIncludeVat) {
    const base = round2(entered / (1 + VAT_RATE));
    return { base, vat: round2(entered - base), total: entered };
  }
  const vat = round2(entered * VAT_RATE);
  return { base: entered, vat, total: round2(entered + vat) };
}

export type OrderItemErrors = Partial<Record<keyof Omit<PoLineItem, "id">, string>>;
export type OrderDetailsErrors = {
  reference?: string;
  date?: string;
  items?: string;
  itemErrors: Record<string, OrderItemErrors>;
};

/** Every order field is required; unit price and quantity must be positive numbers. */
export function validateOrderDetails(d: PoOrderDetails): OrderDetailsErrors {
  const errors: OrderDetailsErrors = { itemErrors: {} };
  if (!d.reference.trim()) errors.reference = "Enter the PO reference number";
  if (!d.date) errors.date = "Select the PO date";
  if (d.items.length === 0) errors.items = "Add at least one line item";
  for (const item of d.items) {
    const e: OrderItemErrors = {};
    if (!item.sku.trim()) e.sku = "Enter the SKU";
    if (!item.product.trim()) e.product = "Enter the product name";
    if (!item.unit.trim()) e.unit = "Enter the unit price";
    else if (!(Number(item.unit) > 0)) e.unit = "Unit price must be more than 0";
    if (!item.qty.trim()) e.qty = "Enter the quantity";
    else if (!(Number(item.qty) > 0)) e.qty = "Quantity must be more than 0";
    if (!item.uom.trim()) e.uom = "Enter the unit of measure";
    if (Object.keys(e).length) errors.itemErrors[item.id] = e;
  }
  return errors;
}

export function isOrderDetailsValid(d: PoOrderDetails): boolean {
  const e = validateOrderDetails(d);
  return !e.reference && !e.date && !e.items && Object.keys(e.itemErrors).length === 0;
}
