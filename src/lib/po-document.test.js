import { describe, expect, test } from "bun:test";
import { parsePoDate, readPoDocument } from "./po-document";

/** Text runs of purchase-order-EXAMPLE-001.pdf, as [x, baseline, width, text] in points. */
const EXAMPLE = [
  [34, 827, 96, "Purchase Order · EXAMPLE-001"], [34, 51, 151, "PURCHASE ORDER"],
  [403, 43, 31, "Number"], [403, 55, 56, "EXAMPLE-001"], [403, 73, 38, "Issue date"], [403, 85, 47, "11 Sep 2026"],
  [34, 127, 159, "An order prepared by the buyer. It does not con"], [193, 127, 4, "fi"], [198, 127, 151, "rm supplier acceptance, delivery or payment."],
  [34, 151, 23, "Buyer"], [34, 167, 66, "Example Supplies"], [34, 179, 60, "12 Sample Road"], [34, 192, 70, "Example City, India"],
  [309, 151, 32, "Supplier"], [309, 167, 64, "Jeddah Electronics LLC"], [309, 179, 73, "24 Illustration Road"], [309, 192, 70, "Example City, India"],
  [34, 221, 50, "Ship-to name"], [34, 234, 63, "Jeddah Electronics LLC"], [306, 221, 59, "Ship-to address"], [306, 234, 73, "24 Illustration Road"], [306, 247, 70, "Example City, India"],
  [34, 268, 92, "Requested delivery date"], [34, 282, 47, "18 Sep 2026"], [306, 268, 58, "Payment terms"], [306, 282, 207, "Payment within 30 calendar days of the supplier invoice."],
  [34, 309, 66, "Items and amounts"], [101, 309, 58, "(amounts in INR)"],
  [40, 331, 41, "Description"], [203, 331, 52, "Quantity / unit"], [272, 331, 31, "Unit rate"], [346, 331, 42, "Net amount"], [419, 331, 12, "Tax"], [493, 331, 33, "Line total"],
  [40, 352, 68, "Example equipment"], [203, 352, 28, "2 pieces"], [272, 352, 24, "500.00"], [346, 352, 30, "1,000.00"], [419, 352, 44, "Not included"], [493, 352, 30, "1,000.00"],
  [192, 380, 91, "Subtotal before discount"], [528, 380, 33, "1,000.00"], [192, 397, 34, "Discount"], [544, 397, 17, "0.00"],
  [192, 414, 44, "Net amount"], [528, 414, 33, "1,000.00"], [192, 430, 13, "Tax"], [513, 430, 48, "Not included"],
  [192, 455, 50, "Order total"], [244, 455, 23, "(INR)"], [522, 455, 39, "1,000.00"],
  [34, 485, 23, "Notes"], [34, 501, 282, "Fictional example. Replace these details with your own accurate information."],
];
const page = (runs) =>
  runs.map(([x, y, w, str]) => ({ str, x: x / 595, y: (y - 9) / 842, w: w / 595, h: 10.8 / 842 }));
const lines = (list) => page(list.map((str, i) => [40, 60 + i * 16, str.length * 5, str]));

describe("the example PO", () => {
  const doc = readPoDocument([page(EXAMPLE)]);
  test("every value comes from the document", () => {
    expect(doc.supplier).toEqual({ company: "Jeddah Electronics LLC", crs: [], contacts: [] });
    expect(doc.reference).toBe("EXAMPLE-001");
    expect(doc.date).toBe("2026-09-11");
    expect(doc.items).toEqual([{ product: "Example equipment", sku: "", unit: "500", qty: "2", uom: "pieces" }]);
    expect(doc.currency).toBe("INR");
    expect(doc.delivery).toEqual({ address: "24 Illustration Road, Example City, India", city: "Example City", date: "2026-09-18" });
  });
  test("each step has its own sections", () => {
    const of = (s) => doc.regions.filter((r) => r.section === s).map((r) => r.label);
    expect(of("supplier")).toEqual(["Supplier"]);
    expect(of("order")).toEqual(["PO number", "PO date", "Items", "Order total"]);
    expect(of("delivery")).toEqual(["Ship-to name", "Delivery address", "Delivery date"]);
    expect(of("repayment")).toEqual(["Order total", "Payment terms"]);
  });
  test("the supplier section covers its block and nothing below it", () => {
    const r = doc.regions[0];
    expect(r.x * 595).toBeCloseTo(309, 0);
    expect((r.y + r.h) * 842).toBeLessThan(200);
  });
});

test("label: value layouts, CR and mobile numbers", () => {
  const doc = readPoDocument([lines(["PO Number: PO-77", "Date: 05/10/2026", "Supplier: Desert Bloom Trading", "CR 1010223344", "Contact: Lina Hassan", "Mobile +966 50 345 6789", "Delivery address: King Fahd Road"])]);
  expect(doc.reference).toBe("PO-77");
  expect(doc.date).toBe("2026-10-05");
  expect(doc.supplier.company).toBe("Desert Bloom Trading");
  expect(doc.supplier.crs).toEqual(["1010223344"]);
  expect(doc.supplier.contacts).toEqual([{ name: "Lina Hassan", phone: "503456789" }]);
  expect(doc.delivery.address).toBe("King Fahd Road");
});

test("other documents and scans are not read as a PO", () => {
  expect(readPoDocument([lines(["Meeting notes", "Supplier: someone", "Lunch at noon"])])).toBe(null);
  expect(readPoDocument([[]])).toBe(null);
});

test("dates", () => {
  expect(parsePoDate("September 11, 2026")).toBe("2026-09-11");
  expect(parsePoDate("1 Foo 2026")).toBe("");
  expect(parsePoDate("on request")).toBe("");
});
