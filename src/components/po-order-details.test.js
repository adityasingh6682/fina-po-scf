import { describe, expect, test } from "bun:test";
import { emptyLineItem, lineTotal, orderTotals, sampleFetchedOrderDetails } from "./po-order-details";

describe("PO line totals", () => {
  test("multiplies unit price by quantity", () => {
    expect(lineTotal({ ...emptyLineItem("1"), unit: "250", qty: "3" })).toBe(750);
  });
  test("rounds currency to two decimals", () => {
    expect(lineTotal({ ...emptyLineItem("1"), unit: "12.35", qty: "1.5" })).toBe(18.53);
  });
});

describe("VAT on entered prices", () => {
  const items = [{ ...emptyLineItem("1"), unit: "500", qty: "2" }];
  test("is added on top when prices exclude it", () => {
    expect(orderTotals(items)).toEqual({ base: 1000, vat: 150, total: 1150 });
  });
  test("is taken out of the total when prices include it", () => {
    expect(orderTotals(items, true)).toEqual({ base: 869.57, vat: 130.43, total: 1000 });
  });
  test("is zero for a blank order", () => {
    expect(orderTotals([emptyLineItem("1")], true)).toEqual({ base: 0, vat: 0, total: 0 });
  });
});

test("sample fetched details return independent editable drafts", () => {
  const first = sampleFetchedOrderDetails();
  first.items[0].product = "Edited product";
  const second = sampleFetchedOrderDetails();
  expect(second.items[0].product).toBe("Industrial water pump");
  expect(second.items.reduce((sum, item) => sum + lineTotal(item), 0)).toBe(4000);
});
import { isOrderDetailsValid as validOrder, validateOrderDetails, EMPTY_ORDER_DETAILS as EMPTY, sampleFetchedOrderDetails as sample } from "./po-order-details";
describe("order details validation", () => {
  test("empty manual order cannot continue", () => {
    expect(validOrder(EMPTY)).toBe(false);
  });
  test("complete order can continue", () => {
    expect(validOrder(sample())).toBe(true);
  });
  test("missing reference blocks", () => {
    expect(validOrder({ ...sample(), reference: " " })).toBe(false);
  });
  test("zero quantity blocks", () => {
    const d = sample(); d.items[0].qty = "0";
    expect(validateOrderDetails(d).itemErrors["sample-1"].qty).toBeDefined();
  });
  test("no line items blocks", () => {
    expect(validOrder({ ...sample(), items: [] })).toBe(false);
  });
});
