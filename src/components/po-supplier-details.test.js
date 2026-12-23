import { describe, expect, test } from "bun:test";
import { isSupplierComplete } from "./po-supplier-details";

const base = { company: "Al-Riyadh Equipment Co.", vat: "310122393500003", contact: "Faisal Al-Harbi", phone: "+966 55 123 4567", email: "sales@alriyadh-equip.example" };

describe("supplier form completion", () => {
  test("a company name and phone number are enough", () => {
    expect(isSupplierComplete({ ...base, email: "" })).toBe(true);
  });
  test("email alone does not replace the phone number", () => {
    expect(isSupplierComplete({ ...base, phone: "" })).toBe(false);
    expect(isSupplierComplete({ ...base, phone: "   " })).toBe(false);
  });
  test("a phone number without a company name is not enough", () => {
    expect(isSupplierComplete({ ...base, company: "" })).toBe(false);
  });
});
