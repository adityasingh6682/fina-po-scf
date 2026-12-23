import { describe, expect, test } from "bun:test";
import {
  EMPTY_SUPPLIER_DRAFT,
  NEW_CONTACT,
  OWN_CR,
  SEED_SUPPLIERS,
  SUPPLIER_SCENARIOS,
  cleanCr,
  confirmCompany,
  draftFromReading,
  forgetPoContact,
  formatMobile,
  isAddingRecipient,
  isSaudiMobile,
  normalizeMobile,
  pickSupplier,
  resolveCompany,
  resolveRecipient,
  sameCompany,
  sampleReading,
  saveSupplier,
  selectSupplier,
  submitCr,
  updateContacts,
  typeCr,
} from "./po-supplier";

const S = SEED_SUPPLIERS;
const scenario = (label) => {
  const s = SUPPLIER_SCENARIOS.find((x) => x.label === label);
  return draftFromReading(s.reading, S, s.registryDown);
};
const company = (d, list = S) => resolveCompany(d, list);
/** The PO only gives a number; the name is what the user adds. */
const named = (d, name = "Lina Hassan") => ({
  ...d,
  recipientId: NEW_CONTACT,
  newContact: { ...d.reading.contacts[0], name },
});
// Reached by picking a saved supplier too, so these rules hold without a preview case.
const NO_CR_YET = { company: "Palm Foods Co.", crs: ["1010334455"], contacts: [{ name: "", phone: "507654321" }] };
const CR_TAKEN = { company: "Coffee Cherry Wholesale", crs: ["1010123456"], contacts: [{ name: "", phone: "503456789" }] };
const BANK_CONFLICT = { company: "Nakhil Supplies", crs: ["1010556677"], contacts: [] };
const byName = (name, list = S) => list.find((s) => s.name === name);

describe("numbers and names", () => {
  test("mobile numbers are accepted however they are written", () => {
    for (const raw of ["501234567", "0501234567", "+966 50 123 4567", "00966501234567", "+966 (0)50-123-4567", "٠٥٠١٢٣٤٥٦٧"])
      expect(normalizeMobile(raw)).toBe("501234567");
    expect(isSaudiMobile("0112345678")).toBe(false);
    expect(isSaudiMobile("50123456")).toBe(false);
    expect(formatMobile("0501234567")).toBe("+966 50 123 4567");
  });
  test("CR input keeps ten digits, Arabic or Latin", () => {
    expect(cleanCr("CR ١٠١٠-223344 99")).toBe("1010223344");
  });
  test("legal wording is ignored, real differences are not", () => {
    expect(sameCompany("Al-Riyadh Equipment Co.", "Al Riyadh Equipment Company")).toBe(true);
    expect(sameCompany("Coffee Cherry Wholesale", "Coffee Cherry Trading LLC")).toBe(false);
    expect(sameCompany("", "")).toBe(false);
  });
});

describe("which company", () => {
  test("a clean PO needs nothing for the company", () => {
    for (const label of ["Contact number on the PO", "Number on the PO is already saved", "New contact number on the PO"])
      expect(company(scenario(label)).review).toBe(null);
    expect(selectSupplier(scenario("Number on the PO is already saved"), S).contact).toBe("Ahmed Ali");
  });
  test("a CR outside the registry is reported", () => {
    expect(company(scenario("CR isn't in the registry")).status).toBe("not-found");
  });
  test("every suggested CR resolves its case", () => {
    for (const s of SUPPLIER_SCENARIOS.filter((x) => x.tryCr))
      expect([s.id, company(submitCr(scenario(s.label), s.tryCr)).status, company(submitCr(scenario(s.label), s.tryCr)).review]).toEqual([s.id, "found", null]);
  });
  test("the buyer's own CR is ignored on the PO and refused when typed", () => {
    const read = { company: "Any Co.", crs: [OWN_CR, "1010445566"], contacts: [] };
    expect(draftFromReading(read, S).cr).toBe("1010445566");
    expect(draftFromReading({ ...read, crs: [OWN_CR] }, S).cr).toBe("");
    expect(company(submitCr(EMPTY_SUPPLIER_DRAFT, OWN_CR)).status).toBe("own");
  });
  test("each blocked situation has its own status", () => {
    expect(company(scenario("Two supplier CRs on the PO")).status).toBe("empty");
    expect(company(scenario("CR number read incorrectly")).status).toBe("invalid");
    expect(company(scenario("Registry isn't responding")).status).toBe("unavailable");
    expect(company(scenario("Supplier is blocked")).status).toBe("blocked");
    expect(company(draftFromReading(BANK_CONFLICT, S)).status).toBe("conflict");
    expect(company(submitCr(EMPTY_SUPPLIER_DRAFT, "1010000000")).status).toBe("not-found");
  });
  test("a saved supplier still works while the registry is down", () => {
    const d = pickSupplier(scenario("Registry isn't responding"), byName("Noor Tech Solutions"));
    expect(company(d).status).toBe("found");
  });
  test("a different name on the PO has to be confirmed", () => {
    const d = scenario("PO name differs from registry");
    const state = company(d);
    expect(state.review).toEqual({ kind: "mismatch", otherName: "Desert Rose Wholesale" });
    expect(selectSupplier(d, S)).toBe(null);
    expect(selectSupplier(named(confirmCompany(d, state.review)), S).company).toBe("Desert Bloom Trading LLC");
  });
  test("typing a CR clears the previous company and its confirmation", () => {
    const d = typeCr({ ...scenario("Contact number on the PO"), companyConfirmed: true }, "10102");
    expect(company(d).status).toBe("empty");
    expect(d.companyConfirmed).toBe(false);
  });
});

test("a PO naming a saved supplier without a CR uses the one on file", () => {
  const d = draftFromReading({ company: "Jeddah Electronics LLC", crs: [], contacts: [] }, S);
  expect(d.cr).toBe("4030200002");
  expect(selectSupplier(d, S).contact).toBe("Ahmed Hassan");
  // An own-only CR still asks, since the PO's numbers need a look.
  expect(draftFromReading({ company: "Jeddah Electronics LLC", crs: [OWN_CR], contacts: [] }, S).cr).toBe("");
});

describe("who receives the order", () => {
  const recipient = (d) => resolveRecipient(d, company(d).supplier);
  test("a saved contact on the PO is selected", () => {
    const r = recipient(scenario("Number on the PO is already saved"));
    expect(r.contacts.find((c) => c.id === r.selected).name).toBe("Ahmed Ali");
  });
  test("an unknown contact on the PO becomes a prefilled new contact", () => {
    const r = recipient(scenario("New contact number on the PO"));
    expect(r.selected).toBe(NEW_CONTACT);
    expect(r.fromPo).toBe(true);
    // A number alone is not enough: the name has to be added and saved.
    expect(r.problem).toBe("name");
    expect(r.editing).toBe(true);
    expect(selectSupplier(named(scenario("New contact number on the PO")), S).contact).toBe("Lina Hassan");
  });
  test("a name is required wherever a contact is added", () => {
    for (const label of ["Contact number on the PO", "New contact number on the PO", "First contact, number on the PO"]) {
      expect(recipient(scenario(label)).problem).toBe("name");
      expect(recipient(named(scenario(label), "  ")).problem).toBe("name");
      expect(recipient(named(scenario(label))).problem).toBe(null);
    }
    for (const label of ["No contact on the PO", "First contact, nothing on the PO"])
      expect(recipient(scenario(label)).editing).toBe(true);
  });
  test("a complete contact on the PO needs no typing", () => {
    const read = { company: "", crs: ["1010645231"], contacts: [{ name: "Faisal", phone: "551234567" }] };
    expect(recipient(draftFromReading(read, S))).toMatchObject({ asRead: true, editing: false, problem: null });
  });
  test("a landline on the PO can't receive the link", () => {
    expect(recipient(scenario("Number on the PO is a landline"))).toMatchObject({ problem: "phone", fromPo: true });
  });
  test("with several saved contacts and none on the PO, the user chooses", () => {
    const r = recipient(scenario("No contact on the PO, choose one"));
    expect(r.selected).toBe(null);
    expect(r.problem).toBe("choose");
  });
  test("with several numbers on the PO, none is guessed", () => {
    const contacts = ["503456789", "509876543"].map((phone) => ({ name: "", phone }));
    const r = recipient(draftFromReading({ company: "Any Co.", crs: ["1010445566"], contacts }, S));
    expect(r.newContact.phone).toBe("");
    expect(r.problem).toBe("phone");
  });
  test("a number that is already saved is not added twice", () => {
    const d = {
      ...scenario("New contact number on the PO"),
      recipientId: NEW_CONTACT,
      newContact: { name: "", phone: "050 123 4567" },
    };
    expect(recipient(d).problem).toBe("saved");
  });
});

test("a removed contact is not offered again from the PO", () => {
  const d = scenario("Number on the PO is already saved");
  const list = updateContacts(S, "SUP-008", (c) => c.filter((x) => x.phone !== "501234567"));
  const r = resolveRecipient(forgetPoContact(d, "501234567"), byName("Coffee Cherry Trading LLC", list));
  expect(r.newContact.phone).toBe("");
  expect(r.contacts.map((c) => c.name)).toEqual(["Khalid Omar"]);
});

describe("saving", () => {
  test("a new supplier and contact are there for the next PO", () => {
    const saved = saveSupplier(named(scenario("Contact number on the PO")), S);
    expect(saved.suppliers).toHaveLength(S.length + 1);
    const again = draftFromReading(sampleReading("po.pdf", []), saved.suppliers);
    const state = company(again, saved.suppliers);
    expect(state.supplier.contacts).toHaveLength(1);
    expect(resolveRecipient(again, state.supplier).selected).toBe(state.supplier.contacts[0].id);
    expect(saveSupplier(saved.draft, saved.suppliers).suppliers).toEqual(saved.suppliers);
  });
  test("completing a record adds the CR and keeps its contacts", () => {
    let d = draftFromReading(NO_CR_YET, S);
    const { review } = company(d);
    expect(review.kind).toBe("rename");
    d = confirmCompany(d, review);
    const { suppliers } = saveSupplier(d, S);
    expect(suppliers).toHaveLength(S.length);
    const palm = byName("Palm Foods Trading Company", suppliers);
    expect(palm.cr).toBe("1010334455");
    expect(palm.contacts).toEqual(byName("Palm Foods Co.").contacts);
  });
  test("a duplicate uses the CR's owner and leaves the other record alone", () => {
    let d = draftFromReading(CR_TAKEN, S);
    const { review } = company(d);
    expect(review.kind).toBe("duplicate");
    d = confirmCompany(d, review);
    const { suppliers } = saveSupplier(named(d), S);
    expect(byName("Coffee Cherry Wholesale", suppliers)).toEqual(byName("Coffee Cherry Wholesale"));
    expect(byName("Coffee Cherry Trading LLC", suppliers).contacts).toHaveLength(3);
  });
  test("a typed recipient is saved first, then is a selected card like the rest", () => {
    const d = {
      ...scenario("New contact number on the PO"),
      recipientId: NEW_CONTACT,
      newContact: { name: "Noura", phone: "0555555555" },
    };
    expect(isAddingRecipient(d, S)).toBe(true);
    const saved = saveSupplier(d, S);
    expect(isAddingRecipient(saved.draft, saved.suppliers)).toBe(false);
    expect(selectSupplier(saved.draft, saved.suppliers).contact).toBe("Noura");
    // The PO's own contact is still on offer, unless this entry corrected it.
    expect(saved.draft.reading.contacts).toHaveLength(1);
    const fixed = { ...d, newContact: { ...d.newContact, replaces: "503456789" } };
    expect(saveSupplier(fixed, S).draft.reading.contacts).toHaveLength(0);
  });
  test("nothing is saved while the step is incomplete", () => {
    const d = scenario("PO name differs from registry");
    expect(saveSupplier(d, S)).toEqual({ draft: d, suppliers: S });
  });
});
