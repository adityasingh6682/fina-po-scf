import { describe, expect, test } from "bun:test";
import { amountVariants, buildDocTerms, dateVariants, findHits } from "./po-doc-highlights";
import { sampleFetchedOrderDetails } from "./po-order-details";

const box = (str, x = 0) => ({ str, x, y: 0.1, w: 0.4, h: 0.02 });
const term = (key, ...values) => ({ key, label: key, values });

describe("finding step details in document text", () => {
  test("highlights only the matching part of a text run", () => {
    const [hit] = findHits([box("Reference: PO-2026-045")], [term("ref", "po-2026-045")]);
    expect(hit.key).toBe("ref");
    expect(hit.x).toBeCloseTo(0.4 * (11 / 22), 5);
    expect(hit.w).toBeCloseTo(0.4 * (11 / 22), 5);
  });

  test("matches a value split across text runs", () => {
    const hits = findHits([box("Industrial"), box("water pump", 0.5)], [term("p", "industrial water pump")]);
    expect(hits).toHaveLength(2);
    expect(hits[1].x).toBe(0.5);
  });

  test("does not match inside a longer number or word", () => {
    expect(findHits([box("Total 1,285.00")], [term("unit", "85.00")])).toEqual([]);
    expect(findHits([box("Total 85.00 SAR")], [term("unit", "85.00")])).toHaveLength(1);
  });

  test("a page with no text yields no highlights", () => {
    expect(findHits([], [term("ref", "po-2026-045")])).toEqual([]);
  });
});

describe("spellings a document may use", () => {
  test("dates", () => {
    const v = dateVariants("2026-10-17");
    expect(v).toContain("17 Oct 2026");
    expect(v).toContain("17/10/2026");
    expect(v).toContain("October 17, 2026");
    expect(dateVariants("")).toEqual([]);
  });
  test("amounts", () => {
    expect(amountVariants("1250")).toEqual(["1250", "1250.00", "1,250.00"]);
    expect(amountVariants("")).toEqual([]);
  });
});

describe("details per step", () => {
  const draft = {
    supplier: { company: "Al-Riyadh Equipment Co.", cr: "1010645231", contact: "", phone: "" },
    order: sampleFetchedOrderDetails(),
    delivery: { address: "King Fahd Road, Al Olaya, Riyadh", city: "Riyadh", date: "" },
  };
  test("each step looks only for its own details", () => {
    expect(buildDocTerms(1, draft).map((t) => t.key)).toEqual(["supplier.company", "supplier.cr"]);
    expect(buildDocTerms(2, draft)[0].key).toBe("order.reference");
    expect(buildDocTerms(3, draft).map((t) => t.key)).toEqual(["delivery.address", "delivery.city"]);
    expect(buildDocTerms(4, draft)).toEqual([]);
  });
  test("the review looks for everything", () => {
    const keys = buildDocTerms(5, draft).map((t) => t.key);
    expect(keys).toContain("supplier.company");
    expect(keys).toContain("order.reference");
    expect(keys).toContain("delivery.city");
  });
  test("values too short to be meaningful are left out", () => {
    const order = { reference: "", date: "", items: [{ id: "a", sku: "X1", product: "", unit: "5", qty: "2", uom: "m" }] };
    expect(buildDocTerms(2, { ...draft, order }).map((t) => t.key)).toEqual(["item.a.unit"]);
  });
});
