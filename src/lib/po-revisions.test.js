import { expect, test } from "bun:test";
import { acceptedRevision, nextRevisionStatus, previewRevisions } from "./po-revisions";

test("Pay Before Delivery proceeds to Authorize Payment", () => {
  expect(nextRevisionStatus("Pay Before Delivery")).toBe("authorize-payment");
});
test("Pay After Delivery proceeds to Confirm Delivery", () => {
  expect(nextRevisionStatus("Pay After Delivery")).toBe("confirm-delivery");
});
const items = [
  { sku: "1", product: "Printer", unit: 320, qty: 10, uom: "Piece" },
  { sku: "2", product: "Scanner", unit: 185, qty: 15, uom: "Piece" },
  { sku: "3", product: "Paper", unit: 40, qty: 80, uom: "Piece" },
];
test("unavailable items are removed from the accepted order", () => {
  const result = acceptedRevision(previewRevisions(items), "Pay Before Delivery", 30);
  expect(result.items.map((i) => i.sku)).toEqual(["1", "2"]);
});
test("reduced quantities and updated prices recalculate the order", () => {
  const result = acceptedRevision(previewRevisions(items), "Pay After Delivery", 30);
  expect(result.items[0].qty).toBe(7);
  expect(result.items[1].unit).toBe(210);
  expect(result.totals.orderAmount).toBe(5390);
  expect(result.totals.subtotal).toBe(6198.5);
  expect(result.totals.netPayable).toBe(6251.96);
});
import { canBuyerCancel as canCancel } from "./po-revisions";
test("buyer can self-cancel only while awaiting supplier", () => {
  expect(canCancel("awaiting")).toBe(true);
  for (const s of ["review-revision", "authorize-payment", "upload-invoice", "confirm-delivery", "paid-supplier", "order-fulfilled", "rejected", "cancelled"]) expect(canCancel(s)).toBe(false);
});
