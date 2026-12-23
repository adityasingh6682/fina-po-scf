import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, Globe, Info, Lock } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { MobileChrome } from "@/components/MobileChrome";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";
import { REPAYMENTS, outstandingOf, type Repayment } from "@/routes/repayments";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Secure Checkout — Fina" },
      {
        name: "description",
        content:
          "Choose a payment method and securely settle your selected invoices.",
      },
      { property: "og:title", content: "Secure Checkout — Fina" },
      {
        property: "og:description",
        content:
          "Choose a payment method and securely settle your selected invoices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => {
    const orders = typeof search.orders === "string" ? search.orders : "";
    return { orders };
  },
  component: CheckoutPage,
});


type PaymentMethod = "mada" | "visa" | "mastercard";

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  feeRate: number;
  isCheapest: boolean;
}[] = [
  { id: "mada", label: "Pay by Mada", feeRate: 0.01, isCheapest: true },
  { id: "visa", label: "Pay by Visa", feeRate: 0.025, isCheapest: false },
  { id: "mastercard", label: "Pay by Mastercard", feeRate: 0.025, isCheapest: false },
];

function formatCurrency(amount: number) {
  return `SAR ${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function CheckoutPage() {
  const [collapsed, setCollapsed] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("mada");
  const [isRedirecting, setIsRedirecting] = useState(false);
  const { orders } = Route.useSearch();
  const navigate = useNavigate();

  const selectedIds = orders ? orders.split(",").filter(Boolean) : [];
  const rows: Repayment[] =
    selectedIds.length > 0
      ? REPAYMENTS.filter((r: Repayment) => selectedIds.includes(r.po))
      : REPAYMENTS.filter((r: Repayment) => r.status !== "Closed");
  const total = rows.reduce((sum, r) => sum + outstandingOf(r), 0);

  const selectedMethod = PAYMENT_METHODS.find((m) => m.id === paymentMethod)!;
  const convenienceFee = Math.round(total * selectedMethod.feeRate * 100) / 100;
  const totalToPayToday = total + convenienceFee;

  const continueToPay = () => {
    setIsRedirecting(true);
    window.setTimeout(() => {
      setIsRedirecting(false);
      navigate({
        to: "/payment-success",
        search: {
          orders,
          method: paymentMethod,
          ref: `FIN${Date.now().toString().slice(-10)}`,
        },
      });
    }, 900);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <MobileChrome />
      <main className="h-screen flex-1 overflow-y-auto px-4 py-4 pt-[72px] pb-24 lg:pt-4 lg:pb-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h1 className="text-2xl font-bold">Payments</h1>
          <div className="flex items-center gap-3">
            <CreatePoButton />
            <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex">
              <Globe className="h-4 w-4" /> عربي
            </FinaButton>
          </div>
        </div>

        {/* Breadcrumb */}
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[13px]">
          <Link to="/repayments" className="text-muted-foreground hover:text-foreground">
            All Payments
          </Link>
          <ChevronRight className="h-4 w-4 text-muted-foreground/70" />
          <Link
            to="/bulk-payment"
            search={{ orders }}
            className="text-muted-foreground hover:text-foreground"
          >
            {rows.length === 1 ? "Payment Summary" : "Bulk Payment Summary"}
          </Link>
          <ChevronRight className="h-4 w-4 text-muted-foreground/70" />
          <span className="font-medium text-brand underline underline-offset-2">Checkout</span>
        </div>

        {/* Title block */}
        <div className="mb-5 space-y-1.5">
          <h2 className="text-xl font-bold">Secure Checkout</h2>
          <p className="text-[13px] text-muted-foreground">
            You are about to pay {rows.length} selected {rows.length === 1 ? "invoice" : "invoices"}
          </p>
        </div>

        <div className="flex flex-col gap-5 lg:flex-row">
          {/* Left: payment method + selected invoices (flattened on mobile so the summary can sit between them) */}
          <div className="contents lg:block lg:flex-1 lg:space-y-4">
            {/* Payment methods */}
            <section className="order-1 glass-card rounded-xl p-4 sm:p-5 lg:order-none">
              <h3 className="text-base font-bold">Choose a Payment Method</h3>
              <div
                className="mt-4 grid gap-3"
                style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}
              >
                {PAYMENT_METHODS.map((method) => {
                  const selected = paymentMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id)}
                      aria-pressed={selected}
                      className={`flex min-w-0 items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors ${
                        selected
                          ? "border-brand bg-accent/60 ring-1 ring-brand"
                          : "border-border bg-card hover:bg-muted/50"
                      }`}
                    >
                      <span className="flex min-w-0 flex-col items-start gap-0.5">
                        <span className="truncate text-[15px] font-semibold">{method.label}</span>
                        {method.isCheapest && (
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-green-700 dark:bg-green-900/40 dark:text-green-300">
                            Cheapest
                          </span>
                        )}
                      </span>
                      <span
                        className={`ml-3 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
                          selected ? "border-brand bg-brand" : "border-border"
                        }`}
                      >
                        {selected && <span className="h-2 w-2 rounded-full bg-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

          </div>

          {/* Right: Total Payable card (appears below payment methods on mobile) */}
          <aside className="order-2 w-full lg:order-none lg:sticky lg:top-4 lg:h-fit lg:w-[360px] lg:shrink-0">
            <div className="glass-card overflow-hidden rounded-2xl">
              {/* Header */}
              <div className="border-b border-border/60 px-5 py-4 lg:px-6 lg:py-5">
                <h3 className="text-base font-bold">Order Summary</h3>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  {rows.length} selected {rows.length === 1 ? "invoice" : "invoices"}
                </p>
              </div>

              {/* Breakdown */}
              <div className="space-y-4 px-5 py-5 lg:px-6">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Total to pay</span>
                  <span className="font-semibold">{formatCurrency(total)}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted-foreground">Convenience Fee</span>
                    <span className="rounded bg-accent/60 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-tight text-accent-foreground dark:bg-accent/40">
                      {selectedMethod.label.replace("Pay by ", "")} {(selectedMethod.feeRate * 100).toFixed(selectedMethod.feeRate === 0.01 ? 0 : 1)}%
                    </span>
                  </div>
                  <span className="text-sm font-semibold">+ {formatCurrency(convenienceFee)}</span>
                </div>

                {/* Divider */}
                <div className="border-t border-dashed border-border/70 pt-4">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <span className="block text-sm font-bold">You Pay Today</span>
                      <span className="text-[12px] text-muted-foreground">Charged on this payment only</span>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-brand">{totalToPayToday.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      <span className="ml-0.5 text-xs font-bold uppercase text-brand">sar</span>
                    </div>
                  </div>
                </div>

                {/* Info note */}
                <div className="flex items-start gap-2.5 rounded-xl bg-accent/40 p-3 dark:bg-accent/30">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Transaction fees are determined by your payment method and are non-refundable.
                  </p>
                </div>
              </div>

              {/* Action */}
              <div className="px-5 pb-5 lg:px-6">
                <FinaButton
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={continueToPay}
                  disabled={rows.length === 0 || isRedirecting}
                >
                  {isRedirecting ? "Opening Checkout…" : `Pay ${formatCurrency(totalToPayToday)}`}
                </FinaButton>

                <button
                  type="button"
                  onClick={() => navigate({ to: "/bulk-payment", search: { orders } })}
                  className="mt-2 w-full text-center text-[13px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  {rows.length === 1 ? "Back to Payment Summary" : "Back to Bulk Payment Summary"}
                </button>

                <div className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-muted-foreground">
                  <Lock className="h-3.5 w-3.5" />
                  Secured by Omni Checkout
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

    </div>
  );
}
