import { expect, test } from "bun:test";
import {
  createRequirement, emptyRequirementItem, estimateTotal, isRequirementValid, nextReference,
  requirementStatus, requirementType, resubmitRequirement, validateRequirement, SEED_REQUIREMENT,
} from "./requirements";
import { markLastUsed, removeAddress, SEED_ADDRESSES, upsertAddress, lastUsedAddress } from "./saved-addresses";

const draft = (items, extra = {}) => ({ supplierId: null, title: "", expectedDeliveryDate: "", addressId: "addr_1", docName: null, notes: "", items, ...extra });
const item = (over) => ({ ...emptyRequirementItem("i1"), ...over });

test("an item needs a name and a quantity; title, date, prices and notes are optional", () => {
  expect(isRequirementValid(draft([item({ sku: "Laptop", qty: "5" })]))).toBe(true);
  const e = validateRequirement(draft([item({})]));
  expect(e.itemErrors.i1.sku).toBeDefined();
  expect(e.itemErrors.i1.qty).toBeDefined();
});
test("a request with no items cannot be submitted", () => {
  expect(isRequirementValid(draft([]))).toBe(false);
});
test("max unit price cannot be below the desired price", () => {
  const e = validateRequirement(draft([item({ sku: "Laptop", qty: "5", priceMin: "300", priceMax: "200" })]));
  expect(e.itemErrors.i1.priceMax).toBeDefined();
});
test("notes are limited to 500 characters", () => {
  expect(isRequirementValid(draft([item({ sku: "Laptop", qty: "5" })], { notes: "x".repeat(501) }))).toBe(false);
  expect(isRequirementValid(draft([item({ sku: "Laptop", qty: "5" })], { notes: "x".repeat(500) }))).toBe(true);
});
test("estimated total is a range from desired to max price across items", () => {
  const t = estimateTotal([
    item({ id: "a", sku: "Laptop", qty: "20", priceMin: "3200", priceMax: "3500" }),
    item({ id: "b", sku: "Mouse", qty: "10", priceMin: "50" }),
    item({ id: "c", sku: "Chair", qty: "4" }),
  ]);
  expect(t).toEqual({ min: 64500, max: 70500, unpriced: 1 });
});
test("with no prices the request is open to supplier pricing", () => {
  expect(estimateTotal([item({ sku: "Chair", qty: "4" })])).toEqual({ min: null, max: null, unpriced: 1 });
});
test("references follow REQ-YYYY-NNNN and continue the year's series", () => {
  expect(nextReference([SEED_REQUIREMENT], 2026)).toBe("REQ-2026-0412");
  expect(nextReference([SEED_REQUIREMENT], 2027)).toBe("REQ-2027-0001");
});
test("resubmitting updates the same record in place and marks it Resubmitted", () => {
  const now = new Date("2026-12-14T08:00:00Z");
  const list = resubmitRequirement([SEED_REQUIREMENT], SEED_REQUIREMENT.id, draft([item({ sku: "Laptop", qty: "25" })], { supplierId: "s2" }), now);
  expect(list).toHaveLength(1);
  expect(list[0].ref).toBe(SEED_REQUIREMENT.ref);
  expect(list[0].createdAt).toBe(SEED_REQUIREMENT.createdAt);
  expect(list[0].items[0].qty).toBe("25");
  expect(requirementStatus(list[0])).toBe("Resubmitted");
});
test("a new request starts With FINA team, typed by whether a supplier is locked", () => {
  const r = createRequirement([], draft([item({ sku: "Laptop", qty: "5" })]), "r1", new Date("2026-12-14T08:00:00Z"));
  expect(requirementStatus(r)).toBe("With FINA team");
  expect(requirementType(r)).toBe("FINA Sourcing");
  expect(requirementType({ supplierId: "s2" })).toBe("Quote Request");
});
test("the last-used address is preselected and moves when another is used", () => {
  expect(lastUsedAddress(SEED_ADDRESSES).id).toBe("addr_1");
  expect(lastUsedAddress(markLastUsed(SEED_ADDRESSES, "addr_3")).id).toBe("addr_3");
});
test("deleting the last-used address hands the mark to another; editing keeps it", () => {
  expect(lastUsedAddress(removeAddress(SEED_ADDRESSES, "addr_1")).id).toBe("addr_2");
  const edited = upsertAddress(SEED_ADDRESSES, { id: "addr_1", label: "HQ", street: "New St", city: "Riyadh" });
  expect(edited).toHaveLength(3);
  expect(edited[0]).toEqual({ id: "addr_1", label: "HQ", street: "New St", city: "Riyadh", lastUsed: true });
});
