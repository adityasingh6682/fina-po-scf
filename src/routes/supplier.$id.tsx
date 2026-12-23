import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ChevronRight,
  Globe,
  Info,
  Users,
  FileText,
  User,
  Eye,
} from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { MobileChrome } from "@/components/MobileChrome";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";

export const Route = createFileRoute("/supplier/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Supplier ${params.id} — Fina` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "View supplier details, payment information and documents for this supply chain finance supplier.",
      },
      { property: "og:title", content: `Supplier ${params.id} — Fina` },
      {
        property: "og:description",
        content:
          "View supplier details, payment information and documents for this supply chain finance supplier.",
      },
    ],
  }),
  component: SupplierDetailPage,
});

type SupplierRecord = {
  id: string;
  name: string;
  source: "am" | "self";
  contact: string;
  email: string;
  phone: string;
  vat: string;
  cr: string;
  bankName: string;
  iban: string;
  address?: string;
  documents: string[];
  purchaseOrders: { id: string; number: string; amount: string; status: string }[];
};

const SUPPLIERS: Record<string, SupplierRecord> = {
  "SUP-001": {
    id: "SUP-001",
    name: "Al Rajhi Trading Co.",
    source: "self",
    contact: "Mohammed Al Rajhi",
    email: "m.rajhi@alrajhitrade.com",
    phone: "+966 55 210 4321",
    vat: "310045782100003",
    cr: "1010457821",
    bankName: "Al Rajhi Bank",
    iban: "SA44 8000 0000 6080 1016 2001",
    address: "King Fahd Road, Olaya District, Riyadh 12212",
    documents: ["CR Certificate", "VAT Certificate", "IBAN Letter"],
    purchaseOrders: [
      { id: "001", number: "PO-2025-001", amount: "SAR 340,000", status: "Awaiting Supplier" },
      { id: "045", number: "PO-2025-045", amount: "SAR 265,000", status: "Paid to Supplier" },
    ],
  },
  "SUP-002": {
    id: "SUP-002",
    name: "Jeddah Electronics LLC",
    source: "am",
    contact: "Ahmed Hassan",
    email: "ahmed@jeddahelectro.com",
    phone: "+966 56 882 1140",
    vat: "310027645300003",
    cr: "4030276453",
    bankName: "Saudi National Bank",
    iban: "SA12 1000 0011 2080 1234 5602",
    documents: ["CR Certificate", "VAT Certificate", "Bank Letter"],
    purchaseOrders: [
      { id: "022", number: "PO-2025-022", amount: "SAR 515,000", status: "Authorize Payment" },
      { id: "099", number: "PO-2025-099", amount: "SAR 145,000", status: "Rejected" },
    ],
  },
  "SUP-003": {
    id: "SUP-003",
    name: "Gulf Industrial Supplies",
    source: "self",
    contact: "Khalid Al Dosari",
    email: "khalid@gulfindustrial.sa",
    phone: "+966 54 730 9028",
    vat: "310071244800003",
    cr: "2050712448",
    bankName: "Alinma Bank",
    iban: "SA05 0500 0068 2000 0470 1803",
    address: "Second Industrial City, Dammam 34324",
    documents: ["CR Certificate", "VAT Certificate", "IBAN Letter"],
    purchaseOrders: [
      { id: "110", number: "PO-2025-110", amount: "SAR 610,000", status: "Upload Invoice" },
    ],
  },
  "SUP-004": {
    id: "SUP-004",
    name: "Noor Tech Solutions",
    source: "self",
    contact: "Sara Al Mutairi",
    email: "sara@noortech.sa",
    phone: "+966 53 614 2208",
    vat: "310083512000003",
    cr: "1010835120",
    bankName: "Banque Saudi Fransi",
    iban: "SA55 5500 0000 0099 8812 3004",
    address: "King Abdullah Financial District, Riyadh 13519",
    documents: ["CR Certificate", "VAT Certificate"],
    purchaseOrders: [
      { id: "0187", number: "PO-2025-0187", amount: "SAR 225,000", status: "Upload Invoice" },
      { id: "0189", number: "PO-2025-0189", amount: "SAR 390,000", status: "Review Revision" },
    ],
  },
  "SUP-005": {
    id: "SUP-005",
    name: "Eastern Logistics Group",
    source: "am",
    contact: "Omar Farouk",
    email: "omar@easternlog.com",
    phone: "+966 50 118 7642",
    vat: "310052198700003",
    cr: "2050521987",
    bankName: "Arab National Bank",
    iban: "SA30 0100 0000 1800 1234 5605",
    documents: ["CR Certificate", "VAT Certificate", "IBAN Letter", "Bank Letter"],
    purchaseOrders: [
      { id: "067", number: "PO-2025-067", amount: "SAR 740,000", status: "Paid to Supplier" },
    ],
  },
  "SUP-006": {
    id: "SUP-006",
    name: "Madinah Paper & Print",
    source: "self",
    contact: "Yusuf Ibrahim",
    email: "yusuf@madinahprint.com",
    phone: "+966 55 907 3316",
    vat: "310019873400003",
    cr: "4650198734",
    bankName: "SAB Bank",
    iban: "SA65 4500 0000 0088 7654 3206",
    address: "Quba Road, Madinah 42311",
    documents: ["CR Certificate", "VAT Certificate"],
    purchaseOrders: [
      { id: "088", number: "PO-2025-088", amount: "SAR 96,000", status: "Order Fulfilled" },
    ],
  },
  "SUP-007": {
    id: "SUP-007",
    name: "TechParts Inc.",
    source: "am",
    contact: "Yousef Nassar",
    email: "yousef@techparts.sa",
    phone: "+966 50 987 6543",
    vat: "300098765400003",
    cr: "1010987654",
    bankName: "Riyad Bank",
    iban: "SA03 8000 0000 6080 1016 7519",
    documents: ["CR Certificate", "VAT Certificate", "IBAN Letter", "Bank Letter"],
    purchaseOrders: [
      { id: "088", number: "PO-2025-088", amount: "SAR 420,000", status: "Order Fulfilled" },
      { id: "110", number: "PO-2025-110", amount: "SAR 180,000", status: "Supplier Disbursement" },
    ],
  },
};

function SourceChip({ source }: { source: "am" | "self" }) {
  const am = source === "am";
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded border border-border bg-secondary px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
      {am ? (
        <Users className="h-3 w-3 text-muted-foreground" />
      ) : (
        <User className="h-3 w-3 text-muted-foreground" />
      )}
      {am ? "Account Manager" : "Self"}
    </span>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[13px] text-muted-foreground">{label}</div>
      <div className="text-[15px] text-foreground">{value}</div>
    </div>
  );
}

function SupplierDetailPage() {
  const { id } = Route.useParams();
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [tab, setTab] = useState<"details" | "pos">("details");
  const supplier = SUPPLIERS[id] ?? SUPPLIERS["SUP-007"]!;
  const isAM = supplier.source === "am";

  return (
    <div className="flex h-screen overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <MobileChrome />
      <main className="h-screen flex-1 overflow-y-auto px-4 py-4 pt-[72px] pb-24 md:pt-4 md:pb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3 pb-2 md:mb-4 md:pb-4 md:border-b md:border-border">
          <h1 className="text-2xl font-bold">Supplier</h1>
          <div className="flex items-center gap-3">
            <CreatePoButton />
            <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex">
              <Globe className="h-4 w-4" /> عربي
            </FinaButton>
          </div>
        </div>

        <div className="mb-3 flex items-center gap-2 text-[13px]">
          <Link to="/suppliers" className="text-muted-foreground hover:text-foreground">
            All Suppliers
          </Link>
          <ChevronRight className="h-4 w-4 text-muted-foreground/70" />
          <span className="font-medium text-brand underline underline-offset-2">
            {supplier.id}
          </span>
        </div>

        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">{supplier.name}</h2>
            <div className="mt-1 text-[15px] text-muted-foreground">{supplier.id}</div>
          </div>
          <SourceChip source={supplier.source} />
        </div>

        {isAM && (
          <div className="mb-6 flex items-start gap-3 rounded-xl bg-secondary p-4">
            <Info className="mt-0.5 h-5 w-5 flex-none text-muted-foreground" />
            <div className="text-[15px] text-foreground/80">
              Added by your account manager. View-only — editing isn't available for this
              supplier.
            </div>
          </div>
        )}

        <div className="mb-6 flex items-center gap-6 border-b border-border">
          <button
            onClick={() => setTab("details")}
            className={`-mb-px border-b-2 pb-2 text-[15px] ${
              tab === "details"
                ? "border-brand font-semibold text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Details
          </button>
          <button
            onClick={() => setTab("pos")}
            className={`-mb-px border-b-2 pb-2 text-[15px] ${
              tab === "pos"
                ? "border-brand font-semibold text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Purchase orders{" "}
            <span className="text-muted-foreground">{supplier.purchaseOrders.length}</span>
          </button>
        </div>

        {tab === "details" ? (
          <div className="space-y-6 pb-10">
            <section className="max-w-4xl">
              <h3 className="mb-3 text-[15px] font-semibold">Basic information</h3>
              <div className="glass-card rounded-xl border p-4">
                <div className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2">
                  <Field label="Contact person" value={supplier.contact} />
                  <Field label="Email" value={supplier.email} />
                  <Field label="Phone number" value={supplier.phone} />
                  <Field label="VAT number" value={supplier.vat} />
                  <Field label="CR number" value={supplier.cr} />
                </div>
              </div>
            </section>

            <section className="max-w-4xl">
              <h3 className="mb-3 text-[15px] font-semibold">Address information</h3>
              <div className="glass-card rounded-xl border p-4">
                {supplier.address ? (
                  <p className="text-[15px] text-foreground">{supplier.address}</p>
                ) : (
                  <div className="rounded-xl border border-border px-4 py-4 text-[15px] text-muted-foreground">
                    Not available for account manager–added suppliers yet
                  </div>
                )}
              </div>
            </section>

            <section className="max-w-4xl">
              <h3 className="mb-3 text-[15px] font-semibold">Payment information</h3>
              <div className="glass-card rounded-xl border p-4">
                <div className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2">
                  <Field label="Bank name" value={supplier.bankName} />
                  <Field label="IBAN number" value={supplier.iban} />
                </div>
              </div>
            </section>

            <section>
              <h3 className="mb-3 text-[15px] font-semibold">Documents</h3>
              <div className="glass-card rounded-xl border p-4">
                <ul className="divide-y divide-border">
                  {supplier.documents.map((doc) => (
                    <li
                      key={doc}
                      className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                    >
                      <span className="flex items-center gap-2 text-[14px] text-foreground">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        {doc}
                      </span>
                      <FinaButton variant="secondary" size="sm">
                        <Eye className="h-4 w-4" /> View
                      </FinaButton>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        ) : (
          <div className="max-w-4xl overflow-hidden">
            <div className="grid grid-cols-[1.2fr_1fr_1.2fr] items-center bg-muted px-4 py-3 text-sm font-semibold text-foreground/80">
              <span>PO Number</span>
              <span>Amount</span>
              <span>Status</span>
            </div>
            {supplier.purchaseOrders.map((po) => (
              <Link
                key={po.id}
                to="/po/$id"
                params={{ id: po.id }}
                search={{ initiator: isAM ? "am" : "self" }}
                className="grid grid-cols-[1.2fr_1fr_1.2fr] items-center border-b border-border px-4 py-4 text-sm hover:bg-secondary"
              >
                <span className="font-medium text-brand underline underline-offset-2">
                  #{po.number}
                </span>
                <span>{po.amount}</span>
                <span>{po.status}</span>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
