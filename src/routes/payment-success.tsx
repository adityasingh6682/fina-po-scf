import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, ChevronRight, Download, FileText, Globe } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { MobileChrome } from "@/components/MobileChrome";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";
import { REPAYMENTS, type Repayment } from "@/routes/repayments";

export const Route = createFileRoute("/payment-success")({
  head: () => ({
    meta: [
      { title: "Payment Successful — Fina" },
      {
        name: "description",
        content:
          "Your bulk payment is complete. Download the convenience fee tax invoice for each settled order.",
      },
      { property: "og:title", content: "Payment Successful — Fina" },
      {
        property: "og:description",
        content:
          "Your bulk payment is complete. Download the convenience fee tax invoice for each settled order.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    orders: typeof search.orders === "string" ? search.orders : "",
    method: typeof search.method === "string" ? search.method : "mada",
    ref: typeof search.ref === "string" ? search.ref : "",
  }),
  component: PaymentSuccessPage,
});

const parseAmount = (a: string) => Number(a.replace(/[^0-9.]/g, "")) || 0;

const METHODS: Record<string, { label: string; feeRate: number }> = {
  mada: { label: "Mada", feeRate: 0.01 },
  visa: { label: "Visa", feeRate: 0.025 },
  mastercard: { label: "Mastercard", feeRate: 0.025 },
};

const round2 = (n: number) => Math.round(n * 100) / 100;

function formatCurrency(amount: number) {
  return `SAR ${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function PaymentSuccessPage() {
  const [collapsed, setCollapsed] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);
  const { orders, method, ref } = Route.useSearch();


  const selectedIds = orders ? orders.split(",").filter(Boolean) : [];
  const rows: Repayment[] =
    selectedIds.length > 0
      ? REPAYMENTS.filter((r: Repayment) => selectedIds.includes(r.po))
      : REPAYMENTS.filter((r: Repayment) => r.status !== "Closed");

  const selectedMethod = METHODS[method] ?? METHODS.mada;
  const paymentRef = ref || `FIN${Date.now().toString().slice(-10)}`;
  const total = rows.reduce((sum, r) => sum + parseAmount(r.amount), 0);
  const ratePct = (selectedMethod.feeRate * 100).toFixed(
    selectedMethod.feeRate === 0.01 ? 0 : 1,
  );

  const lines = rows.map((r, i) => {
    const amount = parseAmount(r.amount);
    const fee = round2(amount * selectedMethod.feeRate);
    const vat = round2(fee * 0.15);
    return {
      row: r,
      amount,
      fee,
      vat,
      feeWithVat: round2(fee + vat),
      invoiceNo: `CF-${paymentRef.slice(-6)}-${String(i + 1).padStart(2, "0")}`,
    };
  });

  const feeTotal = round2(lines.reduce((s, l) => s + l.fee, 0));
  const vatTotal = round2(lines.reduce((s, l) => s + l.vat, 0));
  const amountPaid = round2(total + feeTotal + vatTotal);

  const paidAt = new Date().toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const downloadInvoice = async (line: (typeof lines)[number]) => {
    setDownloading(line.invoiceNo);
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      let y = 56;
      doc.setFontSize(18);
      doc.text("Tax Invoice — Convenience Fee", 40, y);
      y += 26;
      doc.setFontSize(10);
      doc.text(`Invoice No: ${line.invoiceNo}`, 40, y);
      y += 16;
      doc.text(`Payment Reference: ${paymentRef}`, 40, y);
      y += 16;
      doc.text(`Date: ${paidAt}`, 40, y);
      y += 16;
      doc.text(`Payment Method: ${selectedMethod.label} (${ratePct}%)`, 40, y);
      y += 28;
      doc.setFontSize(12);
      doc.text("Order", 40, y);
      y += 18;
      doc.setFontSize(10);
      doc.text(`Customer: ${line.row.company}`, 40, y);
      y += 16;
      doc.text(`Order No: ${line.row.po}`, 40, y);
      y += 16;
      if (line.row.invoice) {
        doc.text(`Invoice: ${line.row.invoice}`, 40, y);
        y += 16;
      }
      doc.text(`Order amount: ${formatCurrency(line.amount)}`, 40, y);
      y += 28;
      doc.setFontSize(12);
      doc.text("Charges", 40, y);
      y += 18;
      doc.setFontSize(10);
      doc.text("Convenience fee", 40, y);
      doc.text(formatCurrency(line.fee), 400, y);
      y += 16;
      doc.text("VAT (15%)", 40, y);
      doc.text(formatCurrency(line.vat), 400, y);
      y += 20;
      doc.setFontSize(12);
      doc.text("Total fee payable", 40, y);
      doc.text(formatCurrency(line.feeWithVat), 400, y);
      y += 32;
      doc.setFontSize(9);
      doc.text(
        "Convenience fees are charged on this payment only and are non-refundable.",
        40,
        y,
      );
      doc.save(`${line.invoiceNo}.pdf`);
    } finally {
      setDownloading(null);
    }
  };

  const downloadAll = async () => {
    for (const line of lines) {
      // eslint-disable-next-line no-await-in-loop
      await downloadInvoice(line);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <MobileChrome />
      <main className="h-screen flex-1 overflow-y-auto px-4 py-4 pt-[72px] pb-24 lg:pt-4 lg:pb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3 pb-2 md:mb-4 md:pb-4 md:border-b md:border-border">
          <h1 className="text-2xl font-bold">Payments</h1>
          <div className="flex items-center gap-3">
            <CreatePoButton />
            <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex">
              <Globe className="h-4 w-4" /> عربي
            </FinaButton>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2 text-[13px]">
          <Link to="/repayments" className="text-muted-foreground hover:text-foreground">
            All Payments
          </Link>
          <ChevronRight className="h-4 w-4 text-muted-foreground/70" />
          <span className="font-medium text-brand underline underline-offset-2">
            Payment Confirmation
          </span>
        </div>

        {/* Confirmation banner */}
        <section className="glass-card mb-5 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-green-100 dark:bg-green-900/40">
                <CheckCircle2 className="h-7 w-7 text-green-600 dark:text-green-300" />
              </span>
              <div>
                <h2 className="text-xl font-bold">Payment Successful</h2>
                <p className="mt-0.5 text-[13px] text-muted-foreground">
                  {formatCurrency(amountPaid)} paid for {rows.length}{" "}
                  {rows.length === 1 ? "invoice" : "invoices"} via {selectedMethod.label} ·{" "}
                  {paidAt}
                </p>
                <p className="mt-2 inline-block rounded-lg bg-muted px-2.5 py-1 font-mono text-[12px]">
                  {paymentRef}
                </p>
              </div>
            </div>
            <FinaButton variant="secondary" size="md" onClick={downloadAll} disabled={!!downloading}>
              <Download className="h-4 w-4" /> Download all invoices
            </FinaButton>
          </div>
        </section>

        <div className="flex flex-col gap-5 lg:flex-row">
          {/* Per-order convenience fee invoices */}
          <section className="glass-card flex-1 rounded-2xl p-4 sm:p-5">
            <h3 className="text-base font-bold">Convenience Fee Invoices</h3>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              One tax invoice per settled order · {selectedMethod.label} {ratePct}% + VAT 15%
            </p>

            <ul className="mt-4 divide-y divide-border/60">
              {lines.map((line) => (
                <li
                  key={line.row.po}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold">{line.row.company}</p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {line.row.po} · {line.invoiceNo}
                      </p>
                      <p className="mt-1 text-[12px] text-muted-foreground">
                        Order {formatCurrency(line.amount)} · Fee {formatCurrency(line.fee)} · VAT{" "}
                        {formatCurrency(line.vat)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-3 pl-7 sm:pl-0">
                    <span className="text-[14px] font-bold text-brand">
                      {formatCurrency(line.feeWithVat)}
                    </span>
                    <FinaButton
                      variant="secondary"
                      size="sm"
                      onClick={() => downloadInvoice(line)}
                      disabled={downloading === line.invoiceNo}
                    >
                      <Download className="h-4 w-4" />
                      {downloading === line.invoiceNo ? "…" : "Download"}
                    </FinaButton>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Receipt summary */}
          <aside className="w-full lg:sticky lg:top-4 lg:h-fit lg:w-[360px] lg:shrink-0">
            <div className="glass-card overflow-hidden rounded-2xl">
              <div className="border-b border-border/60 px-5 py-4 lg:px-6 lg:py-5">
                <h3 className="text-base font-bold">Receipt</h3>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  {rows.length} settled {rows.length === 1 ? "invoice" : "invoices"}
                </p>
              </div>
              <div className="space-y-3.5 px-5 py-5 text-sm lg:px-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Invoices total</span>
                  <span className="font-semibold">{formatCurrency(total)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Convenience fee</span>
                  <span className="font-semibold">{formatCurrency(feeTotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">VAT (15%) on fee</span>
                  <span className="font-semibold">{formatCurrency(vatTotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-dashed border-border/70 pt-3.5">
                  <span className="font-bold">Amount paid</span>
                  <span className="text-lg font-bold text-brand">{formatCurrency(amountPaid)}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-5 flex justify-center">
          <Link to="/repayments">
            <FinaButton variant="secondary" size="md">Return to Payments</FinaButton>
          </Link>
        </div>
      </main>
    </div>
  );
}
