import { expect, test } from "bun:test";
import { categoryCount, filterNetworkSuppliers } from "./fina-network";

const names = (f) => filterNetworkSuppliers(f).map((s) => s.name);

test("search matches supplier name, category, city/address and phone", () => {
  expect(names({ q: "saudi tech" })).toEqual(["Saudi Tech"]);
  expect(names({ q: "manufacturing" })).toEqual(["Dasan M", "Al-Fahd Industrial Co"]);
  expect(names({ q: "jeddah" })).toEqual(["Red Sea Roasters Supply"]);
  expect(names({ q: "olaya" })).toEqual(["Saudi Tech"]);
  expect(names({ q: "55 214" })).toEqual(["Saudi Tech"]);
});
test("search never matches items or SKUs", () => {
  expect(names({ q: "laptop" })).toEqual([]);
});
test("city and category filters combine with search", () => {
  expect(names({ city: "Riyadh", category: "retail" })).toEqual(["Saudi Tech", "ABC Electronics"]);
  expect(names({ city: "Riyadh", category: "all", q: "foods" })).toEqual(["Najd Wholesale Foods"]);
});
test("category counts are live", () => {
  expect(categoryCount("food")).toBe(2);
  expect(categoryCount("all")).toBe(6);
});
