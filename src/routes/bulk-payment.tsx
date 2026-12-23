import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Globe,
  Info,
  Lock,
  User,
  Users,
} from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { MobileChrome } from "@/components/MobileChrome";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";
import { REPAYMENTS, outstandingOf, type Repayment } from "@/routes/repayments";

export const Route = createFileRoute("/bulk-payment")({
  head: () => ({
    meta: [
      { title: "Payment Summary — Fina" },
      {
        name: "description",
        content:
          "Review your selected BNPL and SCF orders and continue to a secure checkout to settle them.",
      },
      { property: "og:title", content: "Payment Summary — Fina" },
      {
        property: "og:description",
        content:
          "Review your selected BNPL and SCF orders and continue to a secure checkout to settle them.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => {
    const orders = typeof search.orders === "string" ? search.orders : "";
    return { orders };
  },
  component: BulkPaymentPage,
});

function InitiatorChip({ initiator }: { initiator: "Self" | "Account Manager" }) {
  const self = initiator === "Self";
  return (
    <span className="inline-flex w-fit max-w-full items-center gap-1.5 rounded border border-border bg-secondary px-2.5 py-1 text-[11px] font-medium leading-snug text-muted-foreground">
      {self ? (
        <User className="h-3 w-3 text-muted-foreground" />
      ) : (
        <Users className="h-3 w-3 text-muted-foreground" />
      )}
      {self ? "Self Initiated" : "Account Manager"}
    </span>
  );
}

function TypeChip({ type }: { type: "BNPL" | "SCF" }) {
  return (
    <span className="inline-flex items-center rounded border border-border bg-secondary px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
      {type}
    </span>
  );
}


const amountLabel = (r: Repayment) =>
  `SAR ${outstandingOf(r).toLocaleString("en-US")}`;

const GRID =
  "grid grid-cols-[minmax(170px,1.4fr)_1fr_1fr_0.6fr_0.8fr_0.9fr]";

function BulkPaymentPage() {
  const [collapsed, setCollapsed] = useState(true);
  const [infoOpen, setInfoOpen] = useState(false);
  const { orders } = Route.useSearch();
  const navigate = useNavigate();

  const openCheckout = () => {
    navigate({ to: "/checkout", search: { orders } });
  };

  const selectedIds = orders ? orders.split(",").filter(Boolean) : [];
  const rows: Repayment[] =
    selectedIds.length > 0
      ? REPAYMENTS.filter((r: Repayment) => selectedIds.includes(r.po))
      : REPAYMENTS.filter((r: Repayment) => r.status !== "Closed");
  const total = rows.reduce((sum, r) => sum + outstandingOf(r), 0);
  const isSingle = rows.length === 1;
  const summaryLabel = isSingle ? "Payment Summary" : "Bulk Payment Summary";

  return (
    <div className="flex h-screen overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <MobileChrome />
      <main className="h-screen flex-1 overflow-y-auto px-4 py-4 pt-[72px] pb-80 md:pb-64 lg:pt-4 lg:pb-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h1 className="text-2xl font-bold">Repayments</h1>
          <div className="flex items-center gap-3">
            <CreatePoButton />
            <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex">
              <Globe className="h-4 w-4" /> عربي
            </FinaButton>
          </div>
        </div>

        {/* Breadcrumb — same pattern as individual PO pages */}
        <div className="mb-3 flex items-center gap-2 text-[13px]">
          <Link to="/repayments" className="text-muted-foreground hover:text-foreground">
            All Repayments
          </Link>
          <ChevronRight className="h-4 w-4 text-muted-foreground/70" />
          <span className="font-medium text-brand underline underline-offset-2">
            {summaryLabel}
          </span>
        </div>

        {/* Title block */}
        <div className="mb-5 space-y-1.5">
          <h2 className="text-xl font-bold">{summaryLabel}</h2>
          <p className="text-[13px] text-muted-foreground">
            You are about to pay {rows.length} selected {rows.length === 1 ? "order" : "orders"}
          </p>
        </div>

        <div className="flex flex-col gap-5 lg:flex-row">
          {/* Selected orders table */}
          <div className="min-w-0 flex-1">
            <div className="mb-2 text-[13px] font-semibold text-muted-foreground">
              Selected Orders ({rows.length})
            </div>
            {/* Mobile cards */}
            <ul className="space-y-3 sm:hidden">
              {rows.map((r) => (
                <li
                  key={r.po}
                  className="glass-card rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[13px] text-muted-foreground">{r.company}</div>
                      <Link
                        to="/po/$id"
                        params={{ id: r.po }}
                        search={{ initiator: r.initiatedBy === "Self" ? "self" : "am" }}
                        className="mt-0.5 block truncate font-medium text-brand underline underline-offset-2"
                      >
                        {r.po}
                      </Link>
                      {r.type === "BNPL" && r.invoice && (
                        <div className="mt-0.5 text-[12px] text-muted-foreground">
                          {r.invoice} · {r.lot}
                        </div>
                      )}
                    </div>
                    <div className="text-base font-bold">{amountLabel(r)}</div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3">
                    <span
                      className={`text-[13px] ${r.status === "Overdue" ? "font-semibold text-[#c22a2a]" : "text-muted-foreground"}`}
                    >
                      Due {r.due}
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <InitiatorChip initiator={r.initiatedBy} />
                      <TypeChip type={r.type} />
                    </span>
                  </div>
                </li>
              ))}
              {rows.length === 0 && (
                <li className="glass-card rounded-xl px-4 py-12 text-center text-sm text-muted-foreground">
                  No orders selected for payment.
                </li>
              )}
            </ul>

            {/* Desktop table */}
            <div className="glass-card hidden overflow-x-auto rounded-xl sm:block">
              <div className="min-w-[720px]">
                <div
                  className={`${GRID} items-center border-b border-border bg-muted/60 px-6 py-3 text-sm font-semibold text-foreground/80`}
                >
                  <span>Order Number</span>
                  <span>Company</span>
                  <span>Initiated By</span>
                  <span>Type</span>
                  <span>Amount</span>
                  <span>Due Date</span>
                </div>
                <ul>
                  {rows.map((r) => (
                    <li
                      key={r.po}
                      className={`${GRID} items-center border-b border-border px-6 py-4 text-sm last:border-b-0`}
                    >
                      <span className="min-w-0">
                        <span className="block overflow-hidden text-ellipsis whitespace-nowrap font-medium text-brand underline underline-offset-2">
                          {r.po}
                        </span>
                        {r.type === "BNPL" && r.invoice && (
                          <span className="mt-0.5 block text-[12px] text-muted-foreground">
                            {r.invoice} · {r.lot}
                          </span>
                        )}
                      </span>
                      <span>{r.company}</span>
                      <span>
                        <InitiatorChip initiator={r.initiatedBy} />
                      </span>
                      <span>
                        <TypeChip type={r.type} />
                      </span>
                      <span className="font-semibold">{amountLabel(r)}</span>
                      <span className={r.status === "Overdue" ? "font-semibold text-[#c22a2a]" : ""}>
                        {r.due}
                      </span>
                    </li>
                  ))}
                </ul>
                {rows.length === 0 && (
                  <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No orders selected for payment.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Total payable card */}
          <aside className="fixed bottom-[72px] left-3 right-3 z-30 md:bottom-4 lg:sticky lg:left-auto lg:right-auto lg:bottom-auto lg:top-4 lg:h-fit lg:w-[360px] lg:shrink-0">
            <div className="glass-card rounded-xl p-4 lg:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-base font-bold lg:text-lg">Total Payable</div>
                  <div className="mt-1 text-[12px] text-muted-foreground">
                    {rows.length} Selected {rows.length === 1 ? "Order" : "Orders"}
                  </div>
                </div>
                <div className="text-base font-bold lg:text-lg">SAR {total.toLocaleString("en-US")}</div>
              </div>

              <div className="mt-3 rounded-lg border border-border bg-muted/50 p-3 lg:mt-4 lg:p-4">
                <button
                  type="button"
                  onClick={() => setInfoOpen((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 text-left text-[13px] font-semibold lg:cursor-default"
                >
                  <span className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-primary-foreground">
                      <Info className="h-3 w-3" />
                    </span>
                    Payment Information
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground transition-transform duration-200 lg:hidden ${infoOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <ul
                  className={`mt-2 list-disc space-y-1 overflow-hidden pl-4 text-[12px] leading-relaxed text-muted-foreground transition-all duration-200 lg:mt-2.5 lg:block lg:pl-5 ${infoOpen ? "max-h-40 opacity-100" : "max-h-0 opacity-0 lg:max-h-40 lg:opacity-100"}`}
                >
                  <li>Redirected to Omni Checkout</li>
                  <li>Processed securely through your bank</li>
                  <li>Paid invoices updated automatically</li>
                  <li>Allocated using FIFO.</li>
                </ul>
              </div>

              <FinaButton
                type="button"
                variant="primary"
                size="sm"
                className="mt-3 w-full justify-center lg:mt-4 lg:size-md"
                onClick={openCheckout}
                disabled={rows.length === 0}
              >
                Continue to Secure Checkout
              </FinaButton>

              <div className="mt-2 flex items-center justify-center gap-1.5 text-[12px] text-muted-foreground lg:mt-3">
                <Lock className="h-3.5 w-3.5" />
                Secured by Omni Checkout
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
