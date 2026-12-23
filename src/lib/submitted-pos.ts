/**
 * Prototype store for POs the user submits through Create PO.
 * Kept in sessionStorage so the orders list and PO detail page can show
 * exactly what the user entered. Read only after hydration.
 */
export type SubmittedPoItem = { sku: string; product: string; unit: number; qty: number; uom: string };

export type SubmittedPo = {
  poNumber: string;
  submittedAt: string; // ISO
  orderDate: string; // YYYY-MM-DD as entered
  supplierName: string;
  tenorDays: number;
  paymentMode: "Pay Before Delivery" | "Pay After Delivery";
  items: SubmittedPoItem[];
  totals: {
    orderAmount: number;
    vat: number;
    subtotal: number;
    credit: number;
    disbursement: number;
    netPayable: number;
  };
};

const KEY = "fina.submittedPos";

export function readSubmittedPos(): SubmittedPo[] {
  if (typeof window === "undefined") return [];
  try {
    const rows = JSON.parse(window.sessionStorage.getItem(KEY) || "[]") as SubmittedPo[];
    return rows.map((p) => ({ ...p, paymentMode: String(p.paymentMode) === "Pay Supplier First" ? "Pay Before Delivery" : String(p.paymentMode) === "Pay After POD" ? "Pay After Delivery" : p.paymentMode }));
  } catch {
    return [];
  }
}

export function saveSubmittedPo(po: SubmittedPo) {
  const rest = readSubmittedPos().filter((p) => p.poNumber !== po.poNumber);
  window.sessionStorage.setItem(KEY, JSON.stringify([po, ...rest]));
}

export function findSubmittedPo(poNumber: string): SubmittedPo | undefined {
  return readSubmittedPos().find((p) => p.poNumber === poNumber);
}
