import { computeTenureSummary, type RepaymentTenor } from "@/components/po-repayment-plan";

export type RevisionItem = { sku: string; product: string; unit: number; qty: number; uom: string };
export type ItemRevision = { original: RevisionItem; confirmed: RevisionItem; note: string };
export type RevisionDecision = {
  status: "authorize-payment" | "confirm-delivery" | "rejected" | "awaiting" | "cancelled";
  items: RevisionItem[];
  totals: { orderAmount: number; vat: number; subtotal: number; credit: number; disbursement: number; netPayable: number };
  paymentMode: string;
  cancelledAt?: string;
  cancellationStage?: "pre_supplier_approval";
};

/** Buyers may self-cancel only while the supplier has not yet acted (Awaiting Supplier). */
export function canBuyerCancel(status: string): boolean {
  return status === "awaiting";
}

/** Explicit design-preview examples, not supplier responses fetched from a service. */
export function previewRevisions(items: RevisionItem[]): ItemRevision[] {
  return items.map((original, index) => ({
    original,
    confirmed: { ...original, qty: index === 0 ? Math.floor(original.qty * 0.7) : index === 2 ? 0 : original.qty, unit: index === 1 ? 210 : original.unit },
    note: index === 0 ? "Only this quantity is currently in stock." : index === 1 ? "Updated distributor price." : index === 2 ? "Out of stock; removed from the revised order." : "Confirmed as ordered.",
  }));
}

export function nextRevisionStatus(mode: string): "authorize-payment" | "confirm-delivery" {
  return mode === "Pay Before Delivery" || mode === "Pay Supplier First" ? "authorize-payment" : "confirm-delivery";
}

export function revisionTotals(items: RevisionItem[], tenor: RepaymentTenor) {
  const summary = computeTenureSummary(items.map((i, index) => ({ ...i, id: String(index), unit: String(i.unit), qty: String(i.qty) })), tenor);
  return { orderAmount: summary.orderAmount, vat: summary.vat, subtotal: summary.subtotal, credit: summary.creditCost, disbursement: summary.netPayout, netPayable: summary.totalRepayable };
}

export function acceptedRevision(revisions: ItemRevision[], mode: string, tenor: RepaymentTenor): RevisionDecision {
  const items = revisions.map((r) => r.confirmed).filter((i) => i.qty > 0);
  return { status: nextRevisionStatus(mode), items, totals: revisionTotals(items, tenor), paymentMode: mode };
}

const KEY = "fina.poRevisionDecisions";
export function readRevisionDecisions(): Record<string, RevisionDecision> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(window.sessionStorage.getItem(KEY) || "{}"); } catch { return {}; }
}
export function saveRevisionDecision(id: string, decision: RevisionDecision) {
  window.sessionStorage.setItem(KEY, JSON.stringify({ ...readRevisionDecisions(), [id]: decision }));
}