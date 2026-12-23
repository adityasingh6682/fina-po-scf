import { describe, expect, test } from "bun:test";
import { computeTenureSummary, formatSar, EMPTY_REPAYMENT_PLAN } from "./po-repayment-plan";
import { emptyLineItem, lineTotal, sampleFetchedOrderDetails } from "./po-order-details";

describe("Tenure summary", () => {
  test("matches the mock example for SAR 18,000 at 30 days", () => {
    const items = [{ ...emptyLineItem("1"), unit: "18000", qty: "1" }];
    const s = computeTenureSummary(items, 30);
    expect(s.orderAmount).toBe(18000);
    expect(s.vat).toBe(2700);
    expect(s.subtotal).toBe(20700);
    expect(s.creditCost).toBe(238.05);
    expect(s.totalRepayable).toBe(20878.54);
    expect(s.netPayout).toBe(20640.49);
  });

  test("scales the credit cost with the tenor", () => {
    const items = [{ ...emptyLineItem("1"), unit: "1000", qty: "1" }];
    const s30 = computeTenureSummary(items, 30);
    const s60 = computeTenureSummary(items, 60);
    expect(s60.creditCost).toBeCloseTo(s30.creditCost * 2, 1);
    expect(s60.totalRepayable).toBeCloseTo(s30.subtotal + s60.creditCost * 0.75, 1);
  });

  test("finances the entered total when prices already include VAT", () => {
    const items = [{ ...emptyLineItem("1"), unit: "1150", qty: "1" }];
    const net = [{ ...emptyLineItem("1"), unit: "1000", qty: "1" }];
    expect(computeTenureSummary(items, 60, true)).toEqual(computeTenureSummary(net, 60));
  });

  test("handles empty manual-entry items without NaN", () => {
    const s = computeTenureSummary([emptyLineItem("1")], 90);
    expect(s.orderAmount).toBe(0);
    expect(s.subtotal).toBe(0);
    expect(s.totalRepayable).toBe(0);
    expect(s.netPayout).toBe(0);
  });
});

test("sample fixture totals stay consistent", () => {
  const details = sampleFetchedOrderDetails();
  const sum = details.items.reduce((acc, item) => acc + lineTotal(item), 0);
  const s = computeTenureSummary(details.items, EMPTY_REPAYMENT_PLAN.tenor);
  expect(s.orderAmount).toBe(Math.round(sum * 100) / 100);
  expect(s.subtotal).toBe(Math.round(s.orderAmount * 1.15 * 100) / 100);
});

test("formatSar renders SAR with two decimals and separators", () => {
  expect(formatSar(20878.54)).toBe("SAR 20,878.54");
  expect(formatSar(0)).toBe("SAR 0.00");
});
