import { orderTotals, type PoLineItem } from "./po-order-details";

/**
 * Repayment plan maths for the Create PO flow.
 *
 * Extended credit cost = 1% financing fee per 30-day block + 15% VAT,
 * i.e. 1.15% of the subtotal for every started 30 days of tenor.
 * The customer bears 75% of that cost on top of the subtotal; the
 * remaining 25% is deducted from the payout to the supplier.
 */
export type RepaymentTenor = 30 | 60 | 90;

export const TENOR_OPTIONS: RepaymentTenor[] = [30, 60, 90];

export const CREDIT_RATE_PER_30_DAYS = 0.0115;
export const CUSTOMER_COST_SHARE = 0.75;

export type RepaymentPlan = {
  tenor: RepaymentTenor;
  /** "after" = pay after delivery (proof of delivery); "before" = pay supplier before delivery. */
  paymentMode: "after" | "before";
};

export const EMPTY_REPAYMENT_PLAN: RepaymentPlan = { tenor: 30, paymentMode: "after" };

export type TenureSummary = {
  orderAmount: number;
  vat: number;
  subtotal: number;
  creditCost: number;
  totalRepayable: number;
  netPayout: number;
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function computeTenureSummary(
  items: PoLineItem[],
  tenor: RepaymentTenor,
  pricesIncludeVat = false,
): TenureSummary {
  const { base: orderAmount, vat, total: subtotal } = orderTotals(items, pricesIncludeVat);
  const creditCost = round2(subtotal * CREDIT_RATE_PER_30_DAYS * (tenor / 30));
  const totalRepayable = round2(subtotal + round2(creditCost * CUSTOMER_COST_SHARE));
  const netPayout = round2(subtotal - round2(creditCost * (1 - CUSTOMER_COST_SHARE)));
  return { orderAmount, vat, subtotal, creditCost, totalRepayable, netPayout };
}

export function formatSar(n: number): string {
  return `SAR ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
