/**
 * Supplier rules for Create PO: which company the order is for (confirmed by its
 * commercial registration, CR) and which contact receives it.
 *
 * Everything here is pure and browser-safe. The registry and the document reading
 * are prototype samples; `lookUpRegistry` is the single place a real registry goes.
 */

export type SupplierContact = { id: string; name: string; phone: string };
export type ContactDraft = Omit<SupplierContact, "id"> & {
  /** The PO's number this entry corrects, so the old one isn't offered again once saved. */
  replaces?: string;
};

export type SavedSupplier = {
  id: string;
  name: string;
  /** Empty on older records saved before CR numbers were required. */
  cr: string;
  contacts: SupplierContact[];
  blocked?: boolean;
  /** The CR on the supplier's bank record; a different CR can't be saved over it. */
  bankCr?: string;
};

/** What was read from the uploaded PO. */
export type PoReading = {
  company: string;
  crs: string[];
  contacts: ContactDraft[];
};

export const NEW_CONTACT = "new";
const EMPTY_CONTACT: ContactDraft = { name: "", phone: "" };

export type SupplierDraft = {
  /** Null for manual entry, or once a different supplier is picked from the list. */
  reading: PoReading | null;
  /** What is typed in the CR field; `cr` is the number actually looked up. */
  crInput: string;
  cr: string;
  /** A saved supplier with no CR on file that this PO is completing. */
  recordId: string | null;
  companyConfirmed: boolean;
  /** A saved contact's id, NEW_CONTACT, or null while the default applies. */
  recipientId: string | null;
  /** Null until edited, so the contact read from the PO shows through. */
  newContact: ContactDraft | null;
  /** Prototype: the registry isn't responding. */
  registryDown: boolean;
};

export const EMPTY_SUPPLIER_DRAFT: SupplierDraft = {
  reading: null,
  crInput: "",
  cr: "",
  recordId: null,
  companyConfirmed: false,
  recipientId: null,
  newContact: null,
  registryDown: false,
};

/** The finished step, as the rest of the flow uses it. */
export type SelectedSupplier = {
  company: string;
  cr: string;
  contact: string;
  phone: string;
};

/* ---------- Numbers and names ---------- */

const latinDigits = (s: string) =>
  s
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0));

export const cleanCr = (raw: string) => latinDigits(raw).replace(/\D/g, "").slice(0, 10);

/** "+966 050 123 4567", "0501234567" and "٠٥٠١٢٣٤٥٦٧" all become "501234567". */
export const normalizeMobile = (raw: string) =>
  latinDigits(raw)
    .replace(/[^\d+]/g, "")
    .replace(/^(?:\+?966|00966)?0?/, "");

export const isSaudiMobile = (raw: string) => /^5\d{8}$/.test(normalizeMobile(raw));

/** "50 123 4567" — left as typed when it isn't a complete Saudi mobile. */
export function formatLocalMobile(raw: string) {
  const n = normalizeMobile(raw);
  return isSaudiMobile(raw) ? `${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}` : raw;
}
export const formatMobile = (raw: string) =>
  isSaudiMobile(raw) ? `+966 ${formatLocalMobile(raw)}` : raw;

const LEGAL_WORDS = new Set(["co", "company", "llc", "ltd", "inc", "corp", "est", "شركة"]);
const nameKey = (name: string) =>
  name
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word && !LEGAL_WORDS.has(word))
    .join(" ");

/** True when two names differ only in legal wording ("Co." and "Company"). */
export const sameCompany = (a: string, b: string) => !!nameKey(a) && nameKey(a) === nameKey(b);

/* ---------- Sample data ---------- */

export const OWN_CR = "1010111111";

const REGISTRY: Record<string, string> = {
  "1010645231": "Al-Riyadh Equipment Company",
  "1010223344": "Desert Bloom Trading LLC",
  "1010334455": "Palm Foods Trading Company",
  "1010445566": "شركة دار البن للتجارة",
  "1010556677": "Safa Packaging LLC",
  "1010667788": "Nakhil Supplies LLC",
};

/** Prototype registry: returns the registered name, or null when there is no such CR. */
const lookUpRegistry = (cr: string): string | null => REGISTRY[cr] ?? null;

const saved = (
  id: string,
  name: string,
  cr: string,
  contacts: [name: string, phone: string][],
  extra: Partial<SavedSupplier> = {},
): SavedSupplier => ({
  id,
  name,
  cr,
  contacts: contacts.map(([n, phone], i) => ({ id: `${id}-c${i + 1}`, name: n, phone })),
  ...extra,
});

export const SEED_SUPPLIERS: SavedSupplier[] = [
  saved("SUP-001", "Al Rajhi Trading Co.", "1010200001", [["Mohammed Al Rajhi", "551110001"]]),
  saved("SUP-008", "Coffee Cherry Trading LLC", "1010123456", [
    ["Ahmed Ali", "501234567"],
    ["Khalid Omar", "502345678"],
  ]),
  saved("SUP-009", "Palm Foods Co.", "", [["Sara Adel", "507654321"]]),
  saved("SUP-002", "Jeddah Electronics LLC", "4030200002", [["Ahmed Hassan", "551110002"]]),
  saved("SUP-010", "Coffee Cherry Wholesale", "", []),
  saved("SUP-003", "Gulf Industrial Supplies", "2050200003", [["Khalid Al Dosari", "551110003"]]),
  saved("SUP-004", "Noor Tech Solutions", "1010200004", []),
  saved("SUP-005", "Eastern Logistics Group", "2051200005", [["Omar Farouk", "551110005"]]),
  saved("SUP-006", "Madinah Paper & Print", "4650200006", [["Yusuf Ibrahim", "551110006"]]),
  saved("SUP-007", "TechParts Inc.", "1010200007", [["Yousef Nassar", "551110007"]]),
  saved("SUP-011", "Nakhil Supplies", "", [], { bankCr: "1010667788" }),
  saved("SUP-012", "Dune Imports", "1010999999", [], { blocked: true }),
];

/** POs usually print a contact's number without saying whose it is. */
const phoneOnly = (phone: string): ContactDraft[] => [{ name: "", phone }];
const NEW_NUMBER = phoneOnly("503456789");
const reading = (
  company: string,
  crs: string[],
  contacts: ContactDraft[] = NEW_NUMBER,
): PoReading => ({ company, crs, contacts });

const SAMPLE_READING = reading("Al-Riyadh Equipment Co.", ["1010645231"], phoneOnly("551234567"));

/** Prototype reading of an uploaded PO: a saved supplier named in the file name, else the sample. */
export function sampleReading(fileName: string, suppliers: SavedSupplier[]): PoReading {
  const hay = fileName.toLowerCase();
  const match = suppliers.find(
    (s) =>
      s.cr &&
      !s.blocked &&
      nameKey(s.name)
        .split(" ")
        .some((word) => word.length > 4 && word !== "trading" && hay.includes(word)),
  );
  if (!match) return SAMPLE_READING;
  const [first] = match.contacts;
  return reading(match.name, [match.cr], first ? [{ name: "", phone: first.phone }] : []);
}

export type SupplierScenario = {
  label: string;
  reading: PoReading;
  registryDown?: boolean;
  /** A CR that resolves this case, offered as a shortcut while presenting. */
  tryCr?: string;
};

/**
 * Prototype-only: every supplier situation a PO can produce, in the order the step settles
 * them: read the CR, check the company, then the contact. The three
 * contact groups ask the same questions: a number on the PO, then none.
 */
export const SCENARIO_GROUPS: { title: string; cases: SupplierScenario[] }[] = [
  {
    title: "Reading the CR number",
    cases: [
      {
        label: "No CR number on the PO",
        reading: reading("Safa Packaging", []),
        tryCr: "1010556677",
      },
      {
        label: "CR number read incorrectly",
        reading: reading("Desert Bloom Trading", ["10102"]),
        tryCr: "1010223344",
      },
      {
        label: "Two supplier CRs on the PO",
        reading: reading("Desert Bloom Trading", [OWN_CR, "1010223344", "1010556677"]),
      },
      {
        label: "Supplier can't be read at all",
        reading: reading("", [], []),
        tryCr: "1010223344",
      },
    ],
  },
  {
    title: "Checking the company",
    cases: [
      {
        label: "CR isn't in the registry",
        reading: reading("Desert Bloom Trading", ["1010223345"]),
        tryCr: "1010223344",
      },
      {
        label: "Registry isn't responding",
        reading: reading("Desert Bloom Trading", ["1010223344"]),
        registryDown: true,
      },
      { label: "Supplier is blocked", reading: reading("Dune Imports", ["1010999999"]) },
      {
        label: "PO name differs from registry",
        reading: reading("Desert Rose Wholesale", ["1010223344"]),
      },
    ],
  },
  {
    title: "New supplier",
    cases: [
      { label: "Contact number on the PO", reading: SAMPLE_READING },
      {
        label: "No contact on the PO",
        reading: reading("Al-Riyadh Equipment Co.", ["1010645231"], []),
      },
      {
        label: "Number on the PO is a landline",
        reading: reading("Al-Riyadh Equipment Co.", ["1010645231"], phoneOnly("0112345678")),
      },
    ],
  },
  {
    title: "Saved supplier with contacts",
    cases: [
      {
        label: "New contact number on the PO",
        reading: reading("Coffee Cherry Trading", ["1010123456"]),
      },
      {
        label: "No contact on the PO, choose one",
        reading: reading("Coffee Cherry Trading", ["1010123456"], []),
      },
      {
        label: "Number on the PO is already saved",
        reading: reading("Coffee Cherry Trading", ["1010123456"], phoneOnly("501234567")),
      },
    ],
  },
  {
    title: "Saved supplier without contacts",
    cases: [
      {
        label: "First contact, number on the PO",
        reading: reading("Noor Tech Solutions", ["1010200004"]),
      },
      {
        label: "First contact, nothing on the PO",
        reading: reading("Noor Tech Solutions", ["1010200004"], []),
      },
    ],
  },
];

/** The same cases as one numbered list ("4.2"), for stepping through in order. */
export const SUPPLIER_SCENARIOS: (SupplierScenario & { id: string })[] = SCENARIO_GROUPS.flatMap(
  ({ cases }, g) => cases.map((c, i) => ({ ...c, id: `${g + 1}.${i + 1}` })),
);

/* ---------- Session-scoped store ---------- */

const KEY = "fina.suppliers.v4";

export function readSuppliers(): SavedSupplier[] {
  if (typeof window === "undefined") return SEED_SUPPLIERS;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SavedSupplier[]) : SEED_SUPPLIERS;
  } catch {
    return SEED_SUPPLIERS;
  }
}

export function writeSuppliers(list: SavedSupplier[]) {
  window.sessionStorage.setItem(KEY, JSON.stringify(list));
}

/* ---------- Building the draft ---------- */

/** The buyer's own CR is printed on most POs, so it is never offered as the supplier's. */
export const supplierCrs = (r: PoReading) => r.crs.filter((cr) => cr !== OWN_CR);

export function draftFromReading(
  r: PoReading,
  suppliers: SavedSupplier[],
  registryDown = false,
): SupplierDraft {
  const crs = supplierCrs(r);
  // With no CR on the PO, a saved supplier of the same name already has it on file.
  const named = suppliers.filter((s) => s.cr && !s.blocked && sameCompany(s.name, r.company));
  const cr =
    crs.length === 1 ? crs[0] : r.crs.length === 0 && named.length === 1 ? named[0].cr : "";
  const record = suppliers.find((s) => !s.cr && sameCompany(s.name, r.company));
  return {
    ...EMPTY_SUPPLIER_DRAFT,
    reading: r,
    crInput: cr,
    cr,
    recordId: record?.id ?? null,
    registryDown,
  };
}

/** Every company change starts the confirmation and the recipient over. */
const resetCompany = { companyConfirmed: false, recipientId: null, newContact: null };

export const typeCr = (d: SupplierDraft, raw: string): SupplierDraft => ({
  ...d,
  ...resetCompany,
  crInput: cleanCr(raw),
  cr: "",
});

export const submitCr = (d: SupplierDraft, cr = d.crInput): SupplierDraft => ({
  ...d,
  ...resetCompany,
  crInput: cr,
  cr,
});

export function pickSupplier(d: SupplierDraft, supplier: SavedSupplier): SupplierDraft {
  // The PO's contact only still applies if this is the company the PO names.
  const keepReading = !!d.reading && sameCompany(d.reading.company, supplier.name);
  return {
    ...EMPTY_SUPPLIER_DRAFT,
    reading: keepReading ? d.reading : null,
    registryDown: d.registryDown,
    crInput: supplier.cr,
    cr: supplier.cr,
    recordId: supplier.cr ? null : supplier.id,
    // Picking a registered supplier by name is itself the confirmation.
    companyConfirmed: !!supplier.cr,
  };
}

/* ---------- Which company ---------- */

export type CompanyReview =
  /** The PO prints a different name from the registry. */
  | { kind: "mismatch"; otherName: string }
  /** A saved supplier will take the registered name. */
  | { kind: "rename"; otherName: string }
  /** The CR already belongs to a different saved supplier. */
  | { kind: "duplicate"; otherName: string };

export type CompanyState =
  | { status: "empty" | "invalid" | "own" | "unavailable" | "not-found" | "conflict" }
  | { status: "blocked"; name: string }
  | {
      status: "found";
      name: string;
      cr: string;
      /** The saved supplier this order goes to; null when it is new. */
      supplier: SavedSupplier | null;
      /** Set while the user still has to confirm the company. */
      review: CompanyReview | null;
    };

export function resolveCompany(d: SupplierDraft, suppliers: SavedSupplier[]): CompanyState {
  const { cr } = d;
  if (!cr) return { status: "empty" };
  if (!/^\d{10}$/.test(cr)) return { status: "invalid" };
  if (cr === OWN_CR) return { status: "own" };

  const owner = suppliers.find((s) => s.cr === cr) ?? null;
  if (owner?.blocked) return { status: "blocked", name: owner.name };
  const record = suppliers.find((s) => s.id === d.recordId) ?? null;
  if (record?.bankCr && record.bankCr !== cr) return { status: "conflict" };

  // A supplier already saved with this CR needs no lookup, so an outage never blocks it.
  if (!owner && d.registryDown) return { status: "unavailable" };
  const name = owner?.name ?? lookUpRegistry(cr);
  if (!name) return { status: "not-found" };

  let review: CompanyReview | null = null;
  if (!d.companyConfirmed) {
    if (record && owner) review = { kind: "duplicate", otherName: record.name };
    else if (record && !sameCompany(record.name, name))
      review = { kind: "rename", otherName: record.name };
    else if (!record && d.reading?.company && !sameCompany(d.reading.company, name))
      review = { kind: "mismatch", otherName: d.reading.company };
  }
  return { status: "found", name, cr, supplier: owner ?? record, review };
}

/* ---------- Which recipient ---------- */

export type RecipientState = {
  contacts: SupplierContact[];
  /** Selected contact id, NEW_CONTACT, or null when the user still has to choose. */
  selected: string | null;
  newContact: ContactDraft;
  /** The PO's contact, untouched and complete (name and mobile): a card, with nothing to type. */
  asRead: boolean;
  /** A new recipient is being typed and has to be saved before the step can continue. */
  editing: boolean;
  fromPo: boolean;
  problem: "choose" | "phone" | "saved" | "name" | null;
};

export function resolveRecipient(d: SupplierDraft, supplier: SavedSupplier | null): RecipientState {
  const contacts = supplier?.contacts ?? [];
  const onPo = d.reading?.contacts ?? [];
  const known = contacts.find((c) => onPo.some((p) => normalizeMobile(p.phone) === c.phone));

  // Being the recipient grants access to the order, so with several to choose from, nobody is assumed.
  const fallback =
    known?.id ??
    (onPo.length || !contacts.length ? NEW_CONTACT : contacts.length === 1 ? contacts[0].id : null);
  const chosen = d.recipientId ?? fallback;
  const selected =
    chosen === NEW_CONTACT || contacts.some((c) => c.id === chosen) ? chosen : fallback;

  const prefill = !known && onPo.length === 1 ? onPo[0] : EMPTY_CONTACT;
  const newContact = d.newContact ?? prefill;
  const phone = normalizeMobile(newContact.phone);

  const fromPo = !!phone && onPo.some((p) => normalizeMobile(p.phone) === phone);
  const asRead = fromPo && !d.newContact && isSaudiMobile(phone) && !!newContact.name.trim();

  let problem: RecipientState["problem"] = null;
  if (selected === null) problem = "choose";
  else if (selected === NEW_CONTACT) {
    if (!isSaudiMobile(phone)) problem = "phone";
    else if (contacts.some((c) => c.phone === phone)) problem = "saved";
    else if (!newContact.name.trim()) problem = "name";
  }
  return {
    contacts,
    selected,
    newContact,
    asRead,
    editing: selected === NEW_CONTACT && !asRead,
    fromPo,
    problem,
  };
}

/* ---------- Finishing the step ---------- */

/** The supplier as the review and submission use it, or null while anything is still open. */
export function selectSupplier(
  d: SupplierDraft,
  suppliers: SavedSupplier[],
): SelectedSupplier | null {
  const company = resolveCompany(d, suppliers);
  if (company.status !== "found" || company.review) return null;
  const recipient = resolveRecipient(d, company.supplier);
  if (recipient.problem) return null;
  const contact =
    recipient.contacts.find((c) => c.id === recipient.selected) ?? recipient.newContact;
  return {
    company: company.name,
    cr: company.cr,
    contact: contact.name.trim(),
    phone: formatMobile(contact.phone),
  };
}

export const confirmCompany = (d: SupplierDraft, review: CompanyReview): SupplierDraft => ({
  ...d,
  companyConfirmed: true,
  // A duplicate continues with the supplier that owns the CR; the other record is left alone.
  recordId: review.kind === "duplicate" ? null : d.recordId,
});

/** True while a new recipient's form is open for a settled company. */
export function isAddingRecipient(d: SupplierDraft, suppliers: SavedSupplier[]): boolean {
  const company = resolveCompany(d, suppliers);
  return (
    company.status === "found" && !company.review && resolveRecipient(d, company.supplier).editing
  );
}

/** True when continuing adds or changes something in the supplier list. */
export function hasUnsavedSupplier(d: SupplierDraft, suppliers: SavedSupplier[]): boolean {
  const company = resolveCompany(d, suppliers);
  if (company.status !== "found") return false;
  return !company.supplier?.cr || resolveRecipient(d, company.supplier).selected === NEW_CONTACT;
}

/** Saves the new supplier, its CR and the new contact, and points the draft at the saved records. */
export function saveSupplier(
  d: SupplierDraft,
  suppliers: SavedSupplier[],
): { draft: SupplierDraft; suppliers: SavedSupplier[] } {
  const company = resolveCompany(d, suppliers);
  if (!selectSupplier(d, suppliers) || company.status !== "found") return { draft: d, suppliers };
  const recipient = resolveRecipient(d, company.supplier);

  const base: SavedSupplier = company.supplier ?? {
    id: `SUP-${company.cr}`,
    name: company.name,
    cr: company.cr,
    contacts: [],
  };
  let contacts = base.contacts;
  let recipientId = recipient.selected;
  if (recipientId === NEW_CONTACT) {
    const { name, phone } = recipient.newContact;
    recipientId = `${base.id}-${normalizeMobile(phone)}`;
    contacts = [...contacts, { id: recipientId, name: name.trim(), phone: normalizeMobile(phone) }];
  }
  const next: SavedSupplier = {
    ...base,
    name: company.name,
    cr: company.cr,
    contacts,
  };
  const replaced = recipient.selected === NEW_CONTACT && d.newContact?.replaces;
  const settled =
    replaced && replaced !== normalizeMobile(recipient.newContact.phone)
      ? forgetPoContact(d, replaced)
      : d;
  return {
    draft: { ...settled, recordId: null, companyConfirmed: true, recipientId, newContact: null },
    suppliers: company.supplier
      ? suppliers.map((s) => (s.id === base.id ? next : s))
      : [...suppliers, next],
  };
}

/** A number the user replaced or removed must not come back as "the contact on your PO". */
export const forgetPoContact = (d: SupplierDraft, phone: string): SupplierDraft =>
  d.reading
    ? {
        ...d,
        reading: {
          ...d.reading,
          contacts: d.reading.contacts.filter((c) => normalizeMobile(c.phone) !== phone),
        },
      }
    : d;

export const updateContacts = (
  suppliers: SavedSupplier[],
  supplierId: string,
  change: (contacts: SupplierContact[]) => SupplierContact[],
): SavedSupplier[] =>
  suppliers.map((s) => (s.id === supplierId ? { ...s, contacts: change(s.contacts) } : s));
