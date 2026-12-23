import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Globe, Receipt, Search } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";
import { OrderViewSwitcher } from "@/components/OrderViewSwitcher";
import { useUserMode } from "@/hooks/useUserMode";

const DESCRIPTION = "Track supplier invoices financed through Fina, with amounts, dates and verification status.";

export const Route = createFileRoute("/invoice-financing")({
  head: () => ({
    meta: [
      { title: "Invoice Financing — Fina" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Invoice Financing — Fina" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InvoiceFinancingPage,
});

type Status = "Under Verification" | "Disbursed" | "Repaid";
type Row = { ref: string; supplier: string; amount: string; date: string; tenor: string; status: Status };

const ROWS: Row[] = [
  { ref: "INV-8821", supplier: "Bright Metals Co.", amount: "SAR 84,200.00", date: "08 Dec 2026", tenor: "60 days", status: "Disbursed" },
  { ref: "INV-8808", supplier: "Nova Logistics", amount: "SAR 46,700.00", date: "02 Dec 2026", tenor: "30 days", status: "Under Verification" },
  { ref: "INV-8794", supplier: "Gulf Industrial Supplies", amount: "SAR 132,450.00", date: "24 Nov 2026", tenor: "90 days", status: "Disbursed" },
  { ref: "INV-8761", supplier: "Jeddah Electronics LLC", amount: "SAR 18,900.00", date: "11 Nov 2026", tenor: "30 days", status: "Repaid" },
  { ref: "INV-8733", supplier: "Madinah Paper & Print", amount: "SAR 9,640.00", date: "29 Oct 2026", tenor: "30 days", status: "Repaid" },
];

const COLS = "grid min-w-[760px] grid-cols-[0.9fr_1.6fr_1fr_0.9fr_0.7fr_1fr]";

function StatusPill({ status }: { status: Status }) {
  const tone =
    status === "Disbursed"
      ? "bg-tile-green text-tile-green-fg"
      : status === "Under Verification"
        ? "bg-badge-alert text-badge-alert-fg"
        : "bg-foreground/10 text-foreground/80";
  return <span className={`inline-flex w-fit whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${tone}`}>{status}</span>;
}

function InvoiceFinancingPage() {
  const [isNewUser] = useUserMode();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = isNewUser ? [] : ROWS.filter((r) => !q || r.ref.toLowerCase().includes(q) || r.supplier.toLowerCase().includes(q));

  const empty = (
    <div className="px-4 py-12 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-foreground/5 text-muted-foreground">
        <Receipt className="h-6 w-6" />
      </span>
      <p className="mt-3 text-sm text-muted-foreground">
        {isNewUser ? "No invoices financed yet." : "No invoices found."}
      </p>
    </div>
  );

  return (
    <PageShell>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3 pb-2 md:mb-4 md:border-b md:border-border md:pb-4">
        <OrderViewSwitcher active="invoice" title="Invoice Financing" />
        <div className="flex items-center gap-3">
          <CreatePoButton />
          <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex">
            <Globe className="h-4 w-4" /> عربي
          </FinaButton>
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={isNewUser}
          aria-label="Search invoices"
          placeholder="Search by Invoice Number or Supplier Name"
          className="h-[42px] w-full rounded-lg border border-input bg-card pl-11 pr-4 text-sm outline-none placeholder:text-muted-foreground/70 focus:border-[#D4FA7C] disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground/50"
        />
      </div>

      {/* Phones: one card per invoice */}
      <div className="md:hidden">
        {rows.length === 0 ? (
          empty
        ) : (
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.ref} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">Invoice</div>
                    <div className="mt-1 text-sm font-bold">{r.ref}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xs text-muted-foreground">Amount</div>
                    <div className="mt-1 whitespace-nowrap text-sm font-bold tabular-nums">{r.amount}</div>
                  </div>
                </div>
                <div className="mt-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">Supplier</div>
                    <div className="mt-1 truncate text-sm">{r.supplier}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xs text-muted-foreground">Invoice Date</div>
                    <div className="mt-1 text-sm">{r.date}</div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-4">
                  <StatusPill status={r.status} />
                  <span className="text-xs text-muted-foreground">Tenor {r.tenor}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Tablet and up: table */}
      <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
        <div className={`${COLS} items-center bg-muted px-4 py-3 text-sm font-semibold text-foreground/80`}>
          <span>Invoice</span>
          <span>Supplier</span>
          <span className="text-right">Amount</span>
          <span className="pl-6">Invoice Date</span>
          <span>Tenor</span>
          <span>Status</span>
        </div>
        <ul>
          {rows.map((r) => (
            <li key={r.ref} className={`${COLS} items-center border-b border-border px-4 py-4 text-sm`}>
              <span className="font-medium">{r.ref}</span>
              <span className="truncate pr-4">{r.supplier}</span>
              <span className="whitespace-nowrap text-right tabular-nums">{r.amount}</span>
              <span className="pl-6">{r.date}</span>
              <span>{r.tenor}</span>
              <StatusPill status={r.status} />
            </li>
          ))}
        </ul>
        {rows.length === 0 && empty}
      </div>
    </PageShell>
  );
}
