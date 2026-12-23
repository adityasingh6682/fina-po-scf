import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { Globe, User, Users, Wallet, AlertTriangle, CheckCircle2, CalendarClock, Plus, Sparkles, ChevronDown, Search, Download, SlidersHorizontal, X, CalendarDays, ArrowRight, ArrowUp, ArrowDown, FileSpreadsheet, FileText, Database, Copy, Check, type LucideIcon } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { MobileChrome } from "@/components/MobileChrome";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";
import { useUserMode } from "@/hooks/useUserMode";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export const Route = createFileRoute("/repayments")({
  head: () => ({
    meta: [
      { title: "Repayments — Fina" },
      {
        name: "description",
        content:
          "Track upcoming, overdue and completed supply chain finance repayments with outstanding balances and due dates.",
      },
      { property: "og:title", content: "Repayments — Fina" },
      {
        property: "og:description",
        content:
          "Track upcoming, overdue and completed supply chain finance repayments with outstanding balances and due dates.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RepaymentsPage,
});

type RepStatus = "Upcoming" | "Overdue" | "Closed";

export type Repayment = {
  po: string;
  company: string;
  amount: string;
  due: string;
  status: RepStatus;
  initiatedBy: "Self" | "Account Manager";
  type: "BNPL" | "SCF";
  // BNPL instalment details (shown when the row expands)
  invoice?: string;
  lot?: string;
  tenure?: string;
  instalment?: string;
  // Amount already settled against this order (partial payment)
  paidAmount?: string;
  // Full instalment split; when absent a single pending/paid instalment is derived
  instalments?: { label: string; due: string; amount: string; paid: boolean }[];
};

/** Amount still payable after any partial payment. */
export function outstandingOf(r: Repayment) {
  const total = Number(r.amount.replace(/[^0-9.]/g, "")) || 0;
  const paid = Number((r.paidAmount ?? "").replace(/[^0-9.]/g, "")) || 0;
  return Math.max(total - paid, 0);
}

function AmountCell({ repayment, align = "left" }: { repayment: Repayment; align?: "left" | "right" }) {
  const total = Number(repayment.amount.replace(/[^0-9.]/g, "")) || 0;
  const paid = Number((repayment.paidAmount ?? "").replace(/[^0-9.]/g, "")) || 0;
  const partial = paid > 0 && paid < total;
  const money = (v: number) => `SAR ${v.toLocaleString("en-US")}`;
  if (!partial)
    return (
      <span
        className={`font-semibold tabular-nums whitespace-nowrap ${
          repayment.status === "Overdue" ? "text-[#c22a2a] dark:text-[#ff8a8a]" : ""
        }`}
      >
        {repayment.amount}
      </span>
    );
  return (
    <span className={`flex min-w-0 flex-col gap-0.5 ${align === "right" ? "items-end text-right" : "items-start"}`}>
      <span className="text-[15px] font-bold tabular-nums whitespace-nowrap text-[#c22a2a] dark:text-[#ff8a8a]">
        {money(total - paid)}
      </span>
      <span className="text-[11px] font-medium leading-tight text-muted-foreground tabular-nums">
        Order value {money(total)}
      </span>
      <span className="text-[11px] font-medium leading-tight text-muted-foreground tabular-nums">
        {money(paid)} paid
      </span>
    </span>
  );
}

export const REPAYMENTS: Repayment[] = [
  { po: "PO-2025-0187", company: "Tech Solutions LLC", amount: "SAR 2,500", due: "25 Mar 2026", status: "Upcoming", initiatedBy: "Account Manager", type: "SCF" },
  { po: "PO-2025-0188", company: "Tech Solutions LLC", amount: "SAR 1,800", due: "30 Mar 2026", status: "Upcoming", initiatedBy: "Account Manager", paidAmount: "SAR 700", type: "SCF" },
  { po: "PO-2025-001", company: "TechParts Inc.", amount: "SAR 3,200", due: "15 Apr 2026", status: "Upcoming", initiatedBy: "Self", type: "SCF" },
  { po: "F260406083VDQA6ZP", company: "Alfa Manufacturing", amount: "SAR 4,100", due: "10 Apr 2026", status: "Upcoming", initiatedBy: "Self", paidAmount: "SAR 1,100", type: "BNPL", invoice: "INV-2025-AB010", lot: "Lot 1 of 2", tenure: "90 Days", instalment: "Instalment 2 of 4" },
  { po: "PO-2025-022", company: "Innovative Tech Co.", amount: "SAR 750", due: "05 Feb 2026", status: "Overdue", initiatedBy: "Self", paidAmount: "SAR 450", type: "SCF" },
  { po: "PO-2025-045", company: "Future Gadgets Ltd.", amount: "SAR 900", due: "18 Feb 2026", status: "Overdue", initiatedBy: "Account Manager", type: "SCF" },
  { po: "F260406079VDQA2VK", company: "Global Tech Partners", amount: "SAR 2,600", due: "22 Feb 2026", status: "Overdue", initiatedBy: "Self", type: "BNPL", invoice: "INV-2025-AB011", lot: "Lot 2 of 3", tenure: "30 Days", instalment: "Instalment 1 of 4" },
  { po: "PO-2025-115", company: "Apex Systems", amount: "SAR 1,500", due: "28 Feb 2026", status: "Overdue", initiatedBy: "Self", type: "SCF" },
  { po: "PO-2025-128", company: "Vertex Logistics", amount: "SAR 2,200", due: "01 Mar 2026", status: "Overdue", initiatedBy: "Account Manager", type: "SCF" },
  { po: "PO-2025-136", company: "Prime Components", amount: "SAR 3,100", due: "03 Mar 2026", status: "Overdue", initiatedBy: "Self", paidAmount: "SAR 1,600", type: "SCF" },
  { po: "PO-2025-149", company: "Omega Solutions", amount: "SAR 1,750", due: "08 Mar 2026", status: "Overdue", initiatedBy: "Account Manager", type: "SCF" },
  { po: "F260406082VDQA5XN", company: "Streamline Supplies", amount: "SAR 2,950", due: "25 Feb 2026", status: "Overdue", initiatedBy: "Self", type: "BNPL", invoice: "INV-2025-AB014", lot: "Lot 1 of 2", tenure: "60 Days", instalment: "Instalment 2 of 3" },
  { po: "F260406084VDQA7YR", company: "Horizon Manufacturing", amount: "SAR 1,650", due: "02 Mar 2026", status: "Overdue", initiatedBy: "Account Manager", type: "BNPL", invoice: "INV-2025-AB015", lot: "Lot 2 of 2", tenure: "90 Days", instalment: "Instalment 1 of 4" },
  { po: "F260406085VDQA8ZS", company: "Catalyst Distributors", amount: "SAR 2,300", due: "06 Mar 2026", status: "Overdue", initiatedBy: "Self", type: "BNPL", invoice: "INV-2025-AB016", lot: "Lot 1 of 3", tenure: "30 Days", instalment: "Downpayment (25%)" },
  { po: "F260406090VDQA9BT", company: "Meridian Traders", amount: "SAR 6,000", due: "20 Mar 2026", status: "Overdue", initiatedBy: "Self", type: "BNPL", invoice: "INV-2025-AB017", lot: "Lot 1 of 2", tenure: "90 Days", instalment: "Instalment 2 of 3",
    instalments: [
      { label: "Instalment 1 of 3", due: "20 Jan 2026", amount: "SAR 2,000", paid: true },
      { label: "Instalment 2 of 3", due: "20 Feb 2026", amount: "SAR 2,000", paid: true },
      { label: "Instalment 3 of 3", due: "20 Mar 2026", amount: "SAR 2,000", paid: false },
    ],
  },
  { po: "PO-2025-088", company: "Advanced Robotics Corp.", amount: "SAR 5,000", due: "12 Dec 2025", status: "Closed", initiatedBy: "Account Manager", type: "SCF" },
  { po: "PO-2025-067", company: "NextGen Electronics", amount: "SAR 4,500", due: "20 Nov 2025", status: "Closed", initiatedBy: "Self", type: "SCF" },
  { po: "PO-2025-099", company: "Smart Devices Inc.", amount: "SAR 2,100", due: "15 Oct 2025", status: "Closed", initiatedBy: "Self", type: "SCF" },
  { po: "F260406080VDQA3VL", company: "Digital Dynamics", amount: "SAR 3,800", due: "28 Sep 2025", status: "Closed", initiatedBy: "Account Manager", type: "BNPL", invoice: "INV-2025-AB012", lot: "Lot 1 of 2", tenure: "60 Days", instalment: "Instalment 3 of 4" },
  { po: "F260406081VDQA4WM", company: "Nexus Supplies", amount: "SAR 1,950", due: "05 Sep 2025", status: "Closed", initiatedBy: "Self", type: "BNPL", invoice: "INV-2025-AB013", lot: "Lot 1 of 3", tenure: "90 Days", instalment: "Downpayment (25%)" },
];

const TABS: RepStatus[] = ["Overdue", "Upcoming", "Closed"];

type TabKey = RepStatus | "Payment History";
const ALL_TABS: TabKey[] = ["Overdue", "Upcoming", "Closed", "Payment History"];

type PaymentStatus = "Successful" | "Processing" | "Failed" | "Refunded" | "Partially refunded";
type HistoryFilterStatus = "all" | "Successful" | "Processing" | "Failed" | "Refunded";
type HistoryDateRange = "all" | "today" | "7days" | "30days" | "custom";
type PaymentMethod = "all" | "mada" | "visa" | "mastercard";

export type PaymentRecord = {
  ref: string;
  date: string;
  orders: string[];
  method: Exclude<PaymentMethod, "all">;
  amount: string;
  status: PaymentStatus;
  note?: string;
  gatewayRef?: string;
};

export const PAYMENT_HISTORY: PaymentRecord[] = [
  { ref: "FIN0025242115", date: "21 Sep 2026, 09:42", orders: ["PO-2025-022"], method: "mada", amount: "SAR 1,212.00", status: "Successful", gatewayRef: "MDA-8492016841" },
  { ref: "FIN0025241980", date: "18 Sep 2026, 16:05", orders: ["PO-2025-045", "PO-2025-115"], method: "visa", amount: "SAR 2,469.00", status: "Successful", gatewayRef: "VSA-7743190256" },
  { ref: "FIN0025241744", date: "15 Sep 2026, 11:20", orders: ["F260406079VDQA2VK"], method: "mastercard", amount: "SAR 2,674.75", status: "Processing", note: "Awaiting bank confirmation", gatewayRef: "MCD-6700221840" },
  { ref: "FIN0025241520", date: "12 Sep 2026, 14:58", orders: ["PO-2025-128"], method: "mada", amount: "SAR 2,222.00", status: "Failed", note: "Card declined by issuer", gatewayRef: "MDA-5391004727" },
  { ref: "FIN0025241388", date: "08 Sep 2026, 10:11", orders: ["PO-2025-088", "PO-2025-067"], method: "mada", amount: "SAR 9,743.75", status: "Successful", gatewayRef: "MDA-3917745208" },
  { ref: "FIN0025241207", date: "02 Sep 2026, 18:37", orders: ["F260406082VDQA5XN"], method: "mada", amount: "SAR 2,979.50", status: "Failed", note: "Insufficient funds", gatewayRef: "MDA-2856109364" },
  { ref: "FIN0025241090", date: "28 Aug 2026, 08:24", orders: ["PO-2025-099"], method: "mastercard", amount: "SAR 2,160.38", status: "Processing", note: "3-D Secure verification pending", gatewayRef: "MCD-1884206751" },
  { ref: "FIN0025240912", date: "21 Aug 2026, 13:02", orders: ["F260406080VDQA3VL", "F260406081VDQA4WM"], method: "mastercard", amount: "SAR 5,897.19", status: "Successful", gatewayRef: "MCD-9305174462" },
];

const METHOD_LABEL: Record<PaymentRecord["method"], string> = {
  mada: "Mada",
  visa: "Visa",
  mastercard: "Mastercard",
};

function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  const cls =
    status === "Failed"
      ? "bg-[#ffe4e4] text-[#c22a2a] dark:bg-[#4a1414] dark:text-[#ff8a8a]"
      : status === "Successful"
        ? "bg-[#e6f7ee] text-[#127a4a] dark:bg-[#0d3b27] dark:text-[#4ade80]"
        : status === "Processing"
          ? "bg-[#fdf3d8] text-[#8a6412] dark:bg-[#3a2b00] dark:text-[#ffce4f]"
          : "bg-[#e4e8fd] text-[#3550d6] dark:bg-[#24304f] dark:text-[#b3c5ff]";
  return (
    <span className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  );
}

const HISTORY_GRID = "grid min-w-[980px] grid-cols-[minmax(155px,1.15fr)_1.05fr_1.25fr_0.7fr_0.9fr_1.25fr_96px] gap-x-4";

function OrderSummary({ orders }: { orders: string[] }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="min-w-0">
      <span className="font-mono text-[12px]">{orders[0]}</span>
      {orders.length > 1 && (
        <button type="button" onClick={() => setExpanded((value) => !value)} className="ml-1.5 text-[11px] font-semibold text-brand hover:underline" aria-expanded={expanded}>
          + {orders.length - 1} more
        </button>
      )}
      {expanded && (
        <div className="mt-1.5 space-y-1 border-l border-border pl-2">
          {orders.slice(1).map((order) => <p key={order} className="font-mono text-[11px] text-muted-foreground">{order}</p>)}
        </div>
      )}
    </div>
  );
}

const FEE_RATE: Record<PaymentRecord["method"], number> = { mada: 0.01, visa: 0.025, mastercard: 0.025 };

function parseAmount(value: string) {
  return Number(value.replace(/[^0-9.]/g, "")) || 0;
}

function sar(value: number) {
  return `SAR ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function PaymentDetailsDialog({ payment, onClose }: { payment: PaymentRecord; onClose: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);
  const total = parseAmount(payment.amount);
  const perOrder = payment.orders.length ? total / payment.orders.length : 0;
  const rate = FEE_RATE[payment.method];
  const isSettled = payment.status === "Successful" || payment.status === "Partially refunded";

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(value);
    window.setTimeout(() => setCopied(null), 1500);
  };

  const buildPdf = async (title: string, lines: string[], fileName: string) => {
    const { default: jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ unit: "pt", format: "a4" });
    pdf.setFontSize(18);
    pdf.text(title, 40, 56);
    pdf.setFontSize(10);
    lines.forEach((line, index) => pdf.text(line, 40, 90 + index * 20));
    pdf.save(fileName);
  };

  const feeLines = (order: string, index: number) => {
    const fee = perOrder * rate;
    const vat = fee * 0.15;
    return [
      `Invoice: CFI-${payment.ref.slice(-6)}-${index + 1}`,
      `Payment Reference: ${payment.ref}`,
      `Order: ${order}`,
      `Date: ${payment.date}`,
      `Payment Method: ${METHOD_LABEL[payment.method]} (${(rate * 100).toFixed(1)}%)`,
      `Allocated Amount: ${sar(perOrder)}`,
      `Convenience Fee: ${sar(fee)}`,
      `VAT (15%): ${sar(vat)}`,
      `Total Fee Payable: ${sar(fee + vat)}`,
    ];
  };

  const downloadAllFeeInvoices = async () => {
    const { default: jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ unit: "pt", format: "a4" });
    payment.orders.forEach((order, index) => {
      if (index > 0) pdf.addPage();
      pdf.setFontSize(18);
      pdf.text("Fina Convenience Fee Invoice", 40, 56);
      pdf.setFontSize(10);
      feeLines(order, index).forEach((line, i) => pdf.text(line, 40, 90 + i * 20));
    });
    pdf.save(`convenience-fee-invoices-${payment.ref}.pdf`);
  };


  const downloadFeeInvoice = (order: string, index: number) =>
    buildPdf("Fina Convenience Fee Invoice", feeLines(order, index), `convenience-fee-${order}.pdf`);


  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-foreground/45 backdrop-blur-sm md:items-center md:p-4" onMouseDown={onClose}>
      <section role="dialog" aria-modal="true" aria-label={`Payment details ${payment.ref}`} className="max-h-[88vh] w-full overflow-y-auto rounded-t-2xl border border-border bg-card p-5 shadow-2xl md:max-w-xl md:rounded-xl md:p-6" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Payment details</p>
            <button type="button" onClick={() => copy(payment.ref)} title="Copy Fina payment reference" className="mt-1 flex items-center gap-2 font-mono text-lg font-bold hover:text-brand">
              {payment.ref}{copied === payment.ref ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          <button type="button" onClick={onClose} aria-label="Close payment details" className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
        </div>
        <div className="grid gap-4 py-5 sm:grid-cols-2">
          <div><p className="text-xs text-muted-foreground">Status</p><div className="mt-1.5"><PaymentStatusPill status={payment.status} /></div>{payment.note && <p className="mt-1.5 text-xs text-muted-foreground">{payment.note}</p>}</div>
          <div className="sm:text-right"><p className="text-xs text-muted-foreground">Amount</p><p className="mt-1 text-lg font-bold tabular-nums">{payment.amount}</p></div>
          <div><p className="text-xs text-muted-foreground">Date &amp; time</p><p className="mt-1 text-sm font-medium">{payment.date}</p></div>
          <div><p className="text-xs text-muted-foreground">Payment method</p><p className="mt-1 text-sm font-medium">{METHOD_LABEL[payment.method]}</p></div>
          {payment.gatewayRef && (
            <div className="sm:col-span-2">
              <p className="text-xs text-muted-foreground">External transaction reference</p>
              <button type="button" onClick={() => copy(payment.gatewayRef!)} title="Copy transaction reference" className="mt-1 flex items-center gap-2 font-mono text-sm font-medium hover:text-brand">
                {payment.gatewayRef}{copied === payment.gatewayRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          )}
        </div>

        {/* Allocation breakdown */}
        <div className="border-t border-border pt-4">
          <p className="text-sm font-semibold">Allocation breakdown</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Split equally across {payment.orders.length} {payment.orders.length === 1 ? "order" : "orders"} · convenience fee {(rate * 100).toFixed(1)}% + VAT 15%
          </p>
          <ul className="mt-3 divide-y divide-border/60">
            {payment.orders.map((order, index) => (
              <li key={order} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-secondary text-[11px] font-semibold text-muted-foreground">{index + 1}</span>
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[13px] font-medium">{order}</p>
                    <p className="text-[11px] text-muted-foreground">{sar(perOrder)} allocated · fee {sar(perOrder * rate * 1.15)} incl. VAT</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${isSettled ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" : "bg-secondary text-muted-foreground"}`}>
                    {isSettled ? "Cleared" : payment.status === "Processing" ? "Pending" : "Not cleared"}
                  </span>
                  {isSettled && (
                    <button
                      type="button"
                      onClick={() => downloadFeeInvoice(order, index)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand/30 bg-brand/5 px-2.5 text-xs font-semibold text-brand transition-colors hover:border-brand/60 hover:bg-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                    >
                      <Download className="h-3.5 w-3.5" /> Fee invoice
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        {isSettled && payment.orders.length > 1 && (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
            <div><p className="text-sm font-semibold">All convenience fee invoices</p><p className="text-xs text-muted-foreground">{payment.orders.length} orders in one PDF</p></div>
            <FinaButton variant="secondary" size="sm" onClick={downloadAllFeeInvoices}><Download className="h-4 w-4" /> Download all</FinaButton>
          </div>
        )}

      </section>
    </div>
  );
}

function PaymentHistoryTable({ records }: { records: PaymentRecord[] }) {
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const copyReference = async (ref: string) => {
    await navigator.clipboard.writeText(ref);
    setCopiedRef(ref);
    window.setTimeout(() => setCopiedRef(null), 1500);
  };
  return (
    <>
      {/* Mobile cards */}
      <ul className="block space-y-2 sm:hidden">
        {records.map((p) => (
          <li key={p.ref} className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <button type="button" onClick={() => copyReference(p.ref)} className="flex items-center gap-1.5 font-mono text-[12px] font-semibold text-brand" title="Copy Fina payment reference">
                  {p.ref}{copiedRef === p.ref ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <p className="mt-0.5 text-[12px] text-muted-foreground">{p.date}</p>
              </div>
              <PaymentStatusPill status={p.status} />
            </div>
            <div className="mt-2 flex items-end justify-between gap-3">
              <p className="min-w-0 text-[12px] text-muted-foreground">
                <OrderSummary orders={p.orders} />
                <span className="mt-1 block">{METHOD_LABEL[p.method]}</span>
              </p>
              <span className="shrink-0 text-sm font-bold text-foreground">{p.amount}</span>
            </div>
            {p.note ? <p className="mt-1.5 text-[11px] text-muted-foreground">{p.note}</p> : null}
            <div className="mt-3"><FinaButton variant="secondary" size="sm" onClick={() => setSelectedPayment(p)}>Details</FinaButton></div>
          </li>
        ))}
        {records.length === 0 && (
          <li className="px-4 py-12 text-center text-sm text-muted-foreground">No payments recorded yet.</li>
        )}
      </ul>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-border bg-card sm:block">
        <div className={`${HISTORY_GRID} items-center bg-muted px-6 py-3 text-sm font-semibold text-foreground/80`}>
          <span>Payment Ref</span>
          <span>Date &amp; Time</span>
          <span>Orders</span>
          <span>Method</span>
          <span>Amount</span>
          <span>Status</span>
          <span>Action</span>
        </div>
        <ul>
          {records.map((p) => (
            <li key={p.ref} className="border-b border-border last:border-b-0">
              <div className={`${HISTORY_GRID} items-center px-6 py-4 text-sm`}>
                <button type="button" onClick={() => copyReference(p.ref)} className="flex w-fit items-center gap-1.5 font-mono text-[12px] font-medium text-brand hover:underline" title="Copy Fina payment reference">
                  {p.ref}{copiedRef === p.ref ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <span className="text-muted-foreground">{p.date}</span>
                <span className="min-w-0 pr-3"><OrderSummary orders={p.orders} /></span>
                <span>{METHOD_LABEL[p.method]}</span>
                <span className="font-semibold tabular-nums">{p.amount}</span>
                <span className="flex flex-col items-start">
                  <PaymentStatusPill status={p.status} />
                  {p.note ? <span className="mt-1 text-[11px] leading-snug text-muted-foreground">{p.note}</span> : null}
                </span>
                <span>
                  <FinaButton variant="secondary" size="sm" className="h-8 px-3" onClick={() => setSelectedPayment(p)}>Details</FinaButton>
                </span>
              </div>
            </li>
          ))}
        </ul>
        {records.length === 0 && (
          <div className="px-4 py-12 text-center text-sm text-muted-foreground">No payments recorded yet.</div>
        )}
      </div>
      {selectedPayment && <PaymentDetailsDialog payment={selectedPayment} onClose={() => setSelectedPayment(null)} />}
    </>
  );
}

type DateRange = "month" | "quarter" | "all" | "custom";
type ExportFormat = "xlsx" | "pdf" | "csv";
type SortOption = "due-asc" | "due-desc" | "amount-desc" | "amount-asc";

function repaymentDate(value: string) {
  return new Date(value.replace(/^(\d{2}) (\w{3}) (\d{4})$/, "$2 $1, $3"));
}

function inDateRange(repayment: Repayment, range: DateRange, start: string, end: string) {
  if (range === "all") return true;
  const date = repaymentDate(repayment.due);
  if (range === "custom") {
    if (start && date < new Date(`${start}T00:00:00`)) return false;
    if (end && date > new Date(`${end}T23:59:59`)) return false;
    return true;
  }
  const now = new Date();
  if (range === "month") return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  const quarter = Math.floor(now.getMonth() / 3);
  return date.getFullYear() === now.getFullYear() && Math.floor(date.getMonth() / 3) === quarter;
}

function paymentDate(value: string) {
  return new Date(value.replace(",", ""));
}

function inHistoryDateRange(payment: PaymentRecord, range: HistoryDateRange, start?: Date, end?: Date) {
  if (range === "all") return true;
  const date = paymentDate(payment.date);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (range === "custom") {
    if (start && date < new Date(start.getFullYear(), start.getMonth(), start.getDate())) return false;
    if (end && date > new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59)) return false;
    return true;
  }
  const days = range === "today" ? 0 : range === "7days" ? 6 : 29;
  const lowerBound = new Date(startOfToday);
  lowerBound.setDate(lowerBound.getDate() - days);
  return date >= lowerBound;
}

function ModalShell({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-2xl sm:p-8"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground">{title}</h2>
            {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
          </div>
          <FinaButton variant="tertiary" size="sm" className="h-9 w-9 px-0" aria-label={`Close ${title}`} onClick={onClose}>
            <X className="h-5 w-5" />
          </FinaButton>
        </div>
        {children}
      </section>
    </div>
  );
}

function StatPill({
  label,
  value,
  hint,
  bg,
  ring,
  icon: Icon,
  iconClass,
  valueClass,
}: {
  label: string;
  value: string;
  hint?: string;
  bg: string;
  ring: string;
  icon: LucideIcon;
  iconClass: string;
  valueClass?: string;
}) {
  return (
    <div
      className={`glass-card group relative overflow-hidden rounded-xl border ${ring} ${bg} p-3 transition-all duration-200 hover:-translate-y-0.5 sm:p-4`}
    >
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-muted-foreground sm:text-[13px]">{label}</div>
          <div className={`mt-1 text-lg font-bold leading-tight sm:mt-2 sm:text-2xl ${valueClass ?? ""}`}>{value}</div>
          {hint ? <div className="mt-0.5 hidden text-[12px] text-muted-foreground sm:mt-1 sm:block">{hint}</div> : null}
        </div>
        <span
          className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card/70 sm:flex sm:h-9 sm:w-9 ${iconClass}`}
        >
          <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
        </span>
      </div>
    </div>
  );
}


function StatusPill({ status }: { status: RepStatus }) {
  const cls =
    status === "Overdue"
      ? "bg-[#ffe4e4] text-[#c22a2a] dark:bg-[#4a1414] dark:text-[#ff8a8a]"
      : status === "Closed"
        ? "bg-[#e6f7ee] text-[#127a4a] dark:bg-[#0d3b27] dark:text-[#4ade80]"
        : "bg-[#fdf3d8] text-[#8a6412] dark:bg-[#3a2b00] dark:text-[#ffce4f]";
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  );
}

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

function PayRowButton({ repayment }: { repayment: Repayment }) {
  if (repayment.status === "Closed") return null;
  return (
    <Link
      to="/bulk-payment"
      search={{ orders: repayment.po }}
      className="inline-flex"
      onClick={(e) => e.stopPropagation()}
    >
      <FinaButton variant="primary" size="sm" className="h-8 px-4">
        Pay
      </FinaButton>
    </Link>
  );
}

function BnplRepaymentDetails({ repayment }: { repayment: Repayment }) {
  const isPaid = repayment.status === "Closed";
  const instalments = repayment.instalments ?? [
    { label: repayment.instalment ?? "Instalment 1 of 1", due: repayment.due, amount: repayment.amount, paid: isPaid },
  ];
  const paidCount = instalments.filter((i) => i.paid).length;
  const total = instalments.length;
  const pct = Math.round((paidCount / total) * 100);
  const sum = (list: typeof instalments) =>
    list.reduce((acc, i) => acc + (parseFloat(i.amount.replace(/[^0-9.]/g, "")) || 0), 0);
  const fmt = (n: number) => `SAR ${n.toLocaleString("en-US")}`;
  const paidAmount = fmt(sum(instalments.filter((i) => i.paid)));
  const outstandingAmount = fmt(sum(instalments.filter((i) => !i.paid)));
  const fullyPaid = paidCount === total;

  return (
    <div className="border-t border-dashed border-border bg-muted/30 px-6 py-5 pl-16">
      <div className="flex flex-wrap gap-x-5 gap-y-2 border-b border-border/60 pb-5 text-xs text-muted-foreground">
        <span><span className="font-medium text-foreground">Lot</span> {repayment.lot}</span>
        <span><span className="font-medium text-foreground">Invoice</span> {repayment.invoice}</span>
        <span><span className="font-medium text-foreground">Tenure</span> {repayment.tenure}</span>
      </div>

      <div className="border-b border-border/60 py-5">
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="font-semibold text-foreground">{total} instalment{total > 1 ? "s" : ""} · {paidCount}/{total} paid</span>
          <span className="text-xs font-medium text-muted-foreground">{pct}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-border/70">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${fullyPaid ? "bg-[#127a4a]" : "bg-brand"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="pt-5">
        <div className="mb-3 text-sm font-bold text-foreground">Instalment Splits</div>
        <div className="overflow-hidden rounded-lg border border-border/70 bg-card/50">
          {instalments.map((inst, idx) => (
            <div
              key={idx}
              className={`grid gap-3 px-4 py-4 text-sm sm:grid-cols-[minmax(150px,1fr)_130px] sm:items-center ${idx > 0 ? "border-t border-border/50" : ""}`}
            >
              <div>
                <div className="font-semibold text-foreground">{inst.label}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Due {inst.due} · <span className={inst.paid ? "font-medium text-[#127a4a] dark:text-[#4ade80]" : "font-medium text-[#b45309] dark:text-[#fbbf24]"}>{inst.paid ? "Paid" : "Pending"}</span>
                </div>
              </div>
              <div className="sm:text-right">
                <div className="font-bold text-foreground">{inst.amount}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-x-8 gap-y-2 border-t border-border/60 pt-4 text-sm">
          <span className="text-muted-foreground">Total paid <strong className="ml-2 text-foreground">{paidAmount}</strong></span>
          <span className="text-muted-foreground">Total outstanding <strong className="ml-2 text-foreground">{outstandingAmount}</strong></span>
        </div>
      </div>
    </div>
  );
}

function ScfMobileCard({
  repayment,
  selected,
  disabled = false,
  onToggle,
}: {
  repayment: Repayment;
  selected: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="glass-card rounded-xl border border-border bg-card p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <input
            type="checkbox"
            aria-label={`Select repayment ${repayment.po}`}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-brand disabled:cursor-not-allowed"
            checked={selected}
            disabled={disabled}
            onChange={onToggle}
          />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-foreground">{repayment.company}</div>
            <Link
              to="/po/$id"
              params={{ id: repayment.po.replace("PO-2025-", "") }}
              search={{ initiator: repayment.initiatedBy === "Self" ? "self" : "am" }}
              className="mt-0.5 block truncate text-xs font-medium text-brand underline underline-offset-2"
              onClick={(e) => e.stopPropagation()}
            >
              {repayment.po}
            </Link>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs text-muted-foreground">Amount</div>
          <div className="text-base font-bold text-foreground"><AmountCell repayment={repayment} align="right" /></div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-b border-border/50 pb-3 pl-7">
        <div className="text-xs text-muted-foreground">Due {repayment.due}</div>
        <StatusPill status={repayment.status} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <InitiatorChip initiator={repayment.initiatedBy} />
          <TypeChip type={repayment.type} />
        </span>
        <PayRowButton repayment={repayment} />
      </div>
    </div>
  );
}

function BnplMobileDetails({ repayment }: { repayment: Repayment }) {
  const isPaid = repayment.status === "Closed";
  const instalments = repayment.instalments ?? [
    { label: repayment.instalment ?? "Instalment 1 of 1", due: repayment.due, amount: repayment.amount, paid: isPaid },
  ];
  const paidCount = instalments.filter((i) => i.paid).length;
  const total = instalments.length;
  const pct = Math.round((paidCount / total) * 100);
  const sum = (list: typeof instalments) =>
    list.reduce((acc, i) => acc + (parseFloat(i.amount.replace(/[^0-9.]/g, "")) || 0), 0);
  const fmt = (n: number) => `SAR ${n.toLocaleString("en-US")}`;
  const paidAmount = fmt(sum(instalments.filter((i) => i.paid)));
  const outstandingAmount = fmt(sum(instalments.filter((i) => !i.paid)));
  const fullyPaid = paidCount === total;

  return (
    <div className="mt-3 space-y-3 border-t border-border/50 pt-3">
      {/* Meta */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Lot", value: repayment.lot },
          { label: "Invoice", value: repayment.invoice },
          { label: "Tenure", value: repayment.tenure },
        ].map((m) => (
          <div key={m.label} className="rounded-lg bg-muted/40 px-2.5 py-2">
            <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{m.label}</div>
            <div className="mt-0.5 truncate text-xs font-semibold text-foreground">{m.value}</div>
          </div>
        ))}
      </div>

      {/* Progress */}
      <div className="rounded-lg border border-border/60 bg-card/60 p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-foreground">{paidCount}/{total} instalments paid</span>
          <span className="font-medium text-muted-foreground">{pct}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border/70">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${fullyPaid ? "bg-[#127a4a]" : "bg-brand"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Instalments */}
      <div className="overflow-hidden rounded-lg border border-border/60">
        {instalments.map((inst, idx) => (
          <div
            key={idx}
            className={`flex items-center justify-between gap-3 px-3 py-2.5 ${idx > 0 ? "border-t border-border/50" : ""}`}
          >
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-foreground">{inst.label}</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">Due {inst.due}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="text-xs font-bold text-foreground">{inst.amount}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  inst.paid
                    ? "bg-[#e6f4ec] text-[#127a4a] dark:bg-[#0f2e1e] dark:text-[#4ade80]"
                    : "bg-[#fdf3e3] text-[#b45309] dark:bg-[#2e2410] dark:text-[#fbbf24]"
                }`}
              >
                {inst.paid ? "Paid" : "Pending"}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Totals */}
      <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2.5 text-xs">
        <span className="text-muted-foreground">
          Paid <strong className="ml-1 text-foreground">{paidAmount}</strong>
        </span>
        <span className="text-muted-foreground">
          Outstanding{" "}
          <strong className={`ml-1 ${fullyPaid ? "text-foreground" : "text-[#c22a2a] dark:text-[#ff8a8a]"}`}>
            {outstandingAmount}
          </strong>
        </span>
      </div>
    </div>
  );
}

function BnplMobileCard({
  repayment,
  selected,
  disabled = false,
  onToggle,
  expanded,
  onExpand,
}: {
  repayment: Repayment;
  selected: boolean;
  disabled?: boolean;
  onToggle: () => void;
  expanded: boolean;
  onExpand: () => void;
}) {
  return (
    <div className="glass-card rounded-xl border border-border bg-card p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3" onClick={onExpand}>
        <div className="flex min-w-0 items-start gap-3">
          <span onClick={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              aria-label={`Select repayment ${repayment.po}`}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-brand disabled:cursor-not-allowed"
              checked={selected}
              disabled={disabled}
              onChange={onToggle}
            />
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-foreground">{repayment.company}</div>
            <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-brand">
              <span className="truncate">{repayment.po}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                  expanded ? "rotate-180" : ""
                }`}
              />
            </div>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs text-muted-foreground">Amount</div>
          <div className="text-base font-bold text-foreground"><AmountCell repayment={repayment} align="right" /></div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-b border-border/50 pb-3 pl-7">
        <div className="text-xs text-muted-foreground">Due {repayment.due}</div>
        <StatusPill status={repayment.status} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <InitiatorChip initiator={repayment.initiatedBy} />
          <TypeChip type={repayment.type} />
        </span>
        <PayRowButton repayment={repayment} />
      </div>
      {expanded && <BnplMobileDetails repayment={repayment} />}
    </div>
  );
}

function EmptyStateBanner() {
  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#F7FAF0] via-[#f5f7ff] to-[#F0F7E4] p-6 dark:from-[#1a2318] dark:via-[#1a202e] dark:to-[#182215] sm:p-8">
      <div className="relative z-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-[12px] font-semibold text-brand shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            No repayments yet
          </span>
          <h2 className="mt-3 text-[20px] font-bold leading-snug text-foreground">
            Create your first order to start repayments
          </h2>
          <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-muted-foreground">
            Your repayments history will appear here once your first purchase order is approved and paid.
          </p>
          <div className="mt-4">
            <Link to="/purchase-orders" search={{ initiator: "self" }}>
              <FinaButton variant="primary" size="md">
                <Plus className="h-4 w-4" /> Create Purchase Order
              </FinaButton>
            </Link>
          </div>
        </div>
        <div className="hidden sm:flex h-28 w-40 items-center justify-center rounded-2xl border border-[#E4F6CB] bg-card/70 shadow-sm dark:border-[#2f3d28] dark:bg-card/40">
          <Wallet className="h-12 w-12 text-[#DDF2BE] dark:text-[#4d633f]" />
        </div>
      </div>
    </div>
  );
}

const GRID = "grid min-w-[1000px] grid-cols-[32px_minmax(130px,1.4fr)_1.3fr_0.9fr_0.7fr_0.9fr_0.9fr_0.8fr_88px] gap-x-3";

function RepaymentsPage() {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [activeTab, setActiveTab] = useState<TabKey>("Overdue");
  const [lastOrderTab, setLastOrderTab] = useState<RepStatus>("Overdue");
  const [isNewUser] = useUserMode();
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [orderSearch, setOrderSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [filterRange, setFilterRange] = useState<DateRange>("all");
  const [appliedFilterRange, setAppliedFilterRange] = useState<DateRange>("all");
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");
  const [appliedStart, setAppliedStart] = useState("");
  const [appliedEnd, setAppliedEnd] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("due-asc");
  const [appliedSort, setAppliedSort] = useState<SortOption>("due-asc");
  const [exportRange, setExportRange] = useState<DateRange>("month");
  const [exportStart, setExportStart] = useState("");
  const [exportEnd, setExportEnd] = useState("");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("csv");
  const [historyStatus, setHistoryStatus] = useState<HistoryFilterStatus>("all");
  const [appliedHistoryStatus, setAppliedHistoryStatus] = useState<HistoryFilterStatus>("all");
  const [historyMethod, setHistoryMethod] = useState<PaymentMethod>("all");
  const [appliedHistoryMethod, setAppliedHistoryMethod] = useState<PaymentMethod>("all");
  const [historyDateRange, setHistoryDateRange] = useState<HistoryDateRange>("all");
  const [appliedHistoryDateRange, setAppliedHistoryDateRange] = useState<HistoryDateRange>("all");
  const [historyStart, setHistoryStart] = useState<Date>();
  const [historyEnd, setHistoryEnd] = useState<Date>();
  const [appliedHistoryStart, setAppliedHistoryStart] = useState<Date>();
  const [appliedHistoryEnd, setAppliedHistoryEnd] = useState<Date>();
  const [historyMinAmount, setHistoryMinAmount] = useState("");
  const [historyMaxAmount, setHistoryMaxAmount] = useState("");
  const [appliedHistoryMinAmount, setAppliedHistoryMinAmount] = useState("");
  const [appliedHistoryMaxAmount, setAppliedHistoryMaxAmount] = useState("");
  

  const toggleSet = (set: Set<string>, key: string) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  };

  const isHistory = activeTab === "Payment History";

  const counts = useMemo(() => {
    const base = TABS.reduce<Record<string, number>>((acc, t) => {
      acc[t] = REPAYMENTS.filter((r) => r.status === t).length;
      return acc;
    }, {});
    base["Payment History"] = PAYMENT_HISTORY.length;
    return base;
  }, []);

  const parseAmount = (a: string) => Number(a.replace(/[^0-9.]/g, "")) || 0;
  const rows = useMemo(() => {
    if (isHistory) return [];
    const query = orderSearch.trim().toLowerCase();
    return REPAYMENTS.filter((r) => r.status === activeTab)
      .filter((r) => !query || r.po.toLowerCase().includes(query))
      .filter((r) => inDateRange(r, appliedFilterRange, appliedStart, appliedEnd))
      .sort((a, b) => {
        if (appliedSort === "amount-asc") return parseAmount(a.amount) - parseAmount(b.amount);
        if (appliedSort === "amount-desc") return parseAmount(b.amount) - parseAmount(a.amount);
        const difference = repaymentDate(a.due).getTime() - repaymentDate(b.due).getTime();
        return appliedSort === "due-desc" ? -difference : difference;
      });
  }, [activeTab, isHistory, orderSearch, appliedFilterRange, appliedStart, appliedEnd, appliedSort]);

  const historyRows = useMemo(() => {
    const query = orderSearch.trim().toLowerCase();
    const minimum = Number(appliedHistoryMinAmount);
    const maximum = Number(appliedHistoryMaxAmount);
    return PAYMENT_HISTORY.filter((payment) =>
      (!query || payment.ref.toLowerCase().includes(query) || payment.orders.some((order) => order.toLowerCase().includes(query))) &&
      (appliedHistoryStatus === "all" || payment.status === appliedHistoryStatus) &&
      (appliedHistoryMethod === "all" || payment.method === appliedHistoryMethod) &&
      inHistoryDateRange(payment, appliedHistoryDateRange, appliedHistoryStart, appliedHistoryEnd) &&
      (!appliedHistoryMinAmount || parseAmount(payment.amount) >= minimum) &&
      (!appliedHistoryMaxAmount || parseAmount(payment.amount) <= maximum)
    );
  }, [orderSearch, appliedHistoryStatus, appliedHistoryMethod, appliedHistoryDateRange, appliedHistoryStart, appliedHistoryEnd, appliedHistoryMinAmount, appliedHistoryMaxAmount]);

  const downloadStatement = async () => {
    const exportRows = rows.filter((row) => inDateRange(row, exportRange, exportStart, exportEnd));
    const data = exportRows.map((row) => ({
      "Order ID": row.po,
      Company: row.company,
      "Initiated By": row.initiatedBy,
      Type: row.type,
      Amount: row.amount,
      "Due Date": row.due,
      Status: row.status,
    }));
    const filename = `fina-${activeTab.toLowerCase()}-repayments`;
    if (exportFormat === "xlsx") {
      const XLSX = await import("xlsx");
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data), "Repayments");
      XLSX.writeFile(workbook, `${filename}.xlsx`);
    } else if (exportFormat === "pdf") {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation: "landscape" });
      pdf.setFontSize(18);
      pdf.text("Fina Repayment Statement", 14, 18);
      pdf.setFontSize(9);
      data.forEach((row, index) => {
        const y = 30 + index * 8;
        if (y > 190) { pdf.addPage(); }
        pdf.text(`${row["Order ID"]}  |  ${row.Company}  |  ${row.Amount}  |  ${row["Due Date"]}  |  ${row.Status}`, 14, y > 190 ? 20 : y);
      });
      pdf.save(`${filename}.pdf`);
    } else {
      const headers = ["Order ID", "Company", "Initiated By", "Type", "Amount", "Due Date", "Status"];
      const csv = [headers, ...data.map((row) => headers.map((header) => String(row[header as keyof typeof row])))].map((line) => line.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${filename}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    }
    setExportOpen(false);
  };
  const selectedTotal = rows
    .filter((r) => selectedRows.has(r.po))
    .reduce((sum, r) => sum + outstandingOf(r), 0);

  // SCF and BNPL orders can't be paid together — the first pick locks the type.
  const typeOf = (r: Repayment) => r.type ?? "SCF";
  const firstSelected = REPAYMENTS.find((r) => selectedRows.has(r.po));
  const selectedType = firstSelected ? typeOf(firstSelected) : undefined;
  const LOCK_HINT = "Cannot combine SCF and BNPL in one bulk payment.";
  const isLocked = (r: Repayment) => !!selectedType && typeOf(r) !== selectedType;
  const toggleRow = (r: Repayment) => {
    if (isLocked(r)) return;
    setSelectedRows((prev) => toggleSet(prev, r.po));
  };
  const allTargetType = selectedType ?? (rows[0] ? typeOf(rows[0]) : undefined);
  const selectableRows = rows.filter((r) => typeOf(r) === allTargetType);
  const allChecked = selectableRows.length > 0 && selectableRows.every((r) => selectedRows.has(r.po));
  const toggleAll = () =>
    setSelectedRows((prev) => {
      const next = new Set(prev);
      for (const r of selectableRows) {
        if (allChecked) next.delete(r.po);
        else next.add(r.po);
      }
      return next;
    });

  return (
    <div className="flex h-screen overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <MobileChrome />
      <main className="h-screen flex-1 overflow-y-auto px-4 py-4 pt-[72px] pb-32 md:pt-4 md:pb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3 pb-2 md:mb-4 md:pb-4 md:border-b md:border-border">
          <h1 className="text-2xl font-bold">Repayments</h1>
          <div className="flex items-center gap-3">
            <CreatePoButton />
            <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex">
              <Globe className="h-4 w-4" /> عربي
            </FinaButton>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatPill
            label="Outstanding Amount"
            value={isNewUser ? "SAR 0" : "SAR 31,750"}
            hint={isNewUser ? "No open repayments" : "Across 14 open repayments"}
            bg="bg-[#EAF7D8]/70 dark:bg-[#D4FA7C]/10"
            ring="border-[#DDF2BE]"
            icon={Wallet}
            iconClass="text-brand"
          />
          <StatPill
            label="Overdue"
            value={isNewUser ? "SAR 0" : "SAR 20,150"}
            hint={isNewUser ? "No overdue payments" : "10 payments past due"}
            bg="bg-[#ffe4e4]/65 dark:bg-[#4a2227]/60"
            ring="border-[#f7c4c4]"
            icon={AlertTriangle}
            iconClass="text-[#f04438]"
            valueClass={isNewUser ? "" : "text-[#f04438]"}
          />
          <StatPill
            label="Total Repaid"
            value={isNewUser ? "SAR 0" : "SAR 17,350"}
            hint={isNewUser ? "No repayments made yet" : "Last 12 months"}
            bg="bg-[#e6f7ee]/65 dark:bg-[#183b2d]/60"
            ring="border-[#bfe7d2]"
            icon={CheckCircle2}
            iconClass="text-[#127a4a]"
            valueClass={isNewUser ? "" : "text-[#127a4a]"}
          />
          <StatPill
            label="Next Payment"
            value={isNewUser ? "NA" : "25 Mar 2026"}
            hint={isNewUser ? "No upcoming payments" : "SAR 2,500 · Tech Solutions LLC"}
            bg="bg-[#F4F9EC]/70 dark:bg-[#D4FA7C]/10"
            ring="border-[#E4F6CB]"
            icon={CalendarClock}
            iconClass="text-muted-foreground"
          />
        </div>


        {!isNewUser && (
          <div className="mb-5 flex items-center gap-2">
              <label className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(event) => setOrderSearch(event.target.value)}
                  placeholder={isHistory ? "Search by Payment Reference or Order ID" : "Search by Order ID"}
                  className="h-10 w-full rounded-lg border border-border bg-card/70 pl-10 pr-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </label>
              {(() => {
                const activeCount = isHistory
                  ? (appliedHistoryStatus !== "all" ? 1 : 0) +
                    (appliedHistoryMethod !== "all" ? 1 : 0) +
                    (appliedHistoryDateRange !== "all" ? 1 : 0) +
                    (appliedHistoryMinAmount || appliedHistoryMaxAmount ? 1 : 0)
                  : (appliedFilterRange !== "all" ? 1 : 0) +
                    (appliedSort !== "due-asc" ? 1 : 0);
                return (
                  <button
                    onClick={() => setFilterOpen(true)}
                    aria-label="Open repayment filters"
                    aria-expanded={filterOpen}
                    className={`relative flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border transition ${
                      activeCount > 0
                        ? "border-[#4D7C0F] bg-[#D4FA7C]/30 text-brand"
                        : "border-input bg-card text-foreground/70 hover:border-[#D4FA7C]"
                    }`}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    {activeCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-primary-foreground text-[10px] font-bold">
                        {activeCount}
                      </span>
                    )}
                  </button>
                );
              })()}
            <FinaButton variant="secondary" size="md" className="shrink-0" aria-label="Export repayments" onClick={() => setExportOpen(true)}>
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </FinaButton>
          </div>
        )}

        {/* Level 1 — Orders vs Payments */}
        <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted/50 p-1">
          {([
            { key: "orders", label: "Order Repayments", short: "Orders" },
            { key: "payments", label: "Payment History", short: "Payments" },
          ] as const).map((s) => {
            const active = s.key === (isHistory ? "payments" : "orders");
            return (
              <button
                key={s.key}
                type="button"
                disabled={isNewUser}
                onClick={() => setActiveTab(s.key === "payments" ? "Payment History" : lastOrderTab)}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  isNewUser
                    ? "cursor-not-allowed text-muted-foreground/50"
                    : active
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="sm:hidden">{s.short}</span>
                <span className="hidden sm:inline">{s.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                    active ? "bg-brand text-primary-foreground" : "bg-foreground/10 text-foreground/80 dark:bg-foreground/20"
                  }`}
                >
                  {isNewUser
                    ? 0
                    : s.key === "payments"
                      ? counts["Payment History"] ?? 0
                      : TABS.reduce((sum, t) => sum + (counts[t] ?? 0), 0)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Level 2 — order repayment statuses */}
        {!isHistory && (
          <div className="mb-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((t) => {
              const active = t === activeTab;
              return (
                <button
                  key={t}
                  type="button"
                  disabled={isNewUser}
                  onClick={() => {
                    setActiveTab(t);
                    setLastOrderTab(t);
                  }}
                  className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition-colors sm:text-sm ${
                    isNewUser
                      ? "cursor-not-allowed border-border text-muted-foreground/50"
                      : active
                        ? "border-brand bg-[#D4FA7C]/30 font-semibold text-foreground dark:bg-[#D4FA7C]/15"
                        : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t}
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                      isNewUser
                        ? "bg-foreground/5 text-muted-foreground"
                        : active
                          ? t === "Overdue"
                            ? "bg-badge-alert text-badge-alert-fg"
                            : "bg-brand text-primary-foreground"
                          : "bg-foreground/10 text-foreground/80 dark:bg-foreground/20"
                    }`}
                  >
                    {isNewUser ? 0 : counts[t] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        )}


        {isNewUser ? (
          <EmptyStateBanner />
        ) : isHistory ? (
          <PaymentHistoryTable records={historyRows} />
        ) : (
          <>
            {/* Mobile card list */}
            <div className="block sm:hidden">
              {rows.length > 0 && (
                <div className="mb-3 flex items-center justify-between rounded-lg border border-border bg-card/60 px-3 py-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
                    <input
                      type="checkbox"
                      aria-label="Select all repayments"
                      className="h-4 w-4 cursor-pointer accent-brand"
                      checked={allChecked}
                      onChange={toggleAll}
                    />
                    Select all{selectedType ? ` ${selectedType}` : ""}
                  </label>
                  <span className="text-xs text-muted-foreground">
                    {rows.filter((r) => selectedRows.has(r.po)).length} / {rows.length} selected
                  </span>
                </div>
              )}
              <ul className="space-y-2">
                {rows.map((r) => (
                  <li key={r.po} className={isLocked(r) ? "opacity-50" : ""} title={isLocked(r) ? LOCK_HINT : undefined}>
                    {r.type === "SCF" ? (
                      <ScfMobileCard
                        repayment={r}
                        selected={selectedRows.has(r.po)}
                        disabled={isLocked(r)}
                        onToggle={() => toggleRow(r)}
                      />
                    ) : (
                      <BnplMobileCard
                        repayment={r}
                        selected={selectedRows.has(r.po)}
                        disabled={isLocked(r)}
                        onToggle={() => toggleRow(r)}
                        expanded={expandedRows.has(r.po)}
                        onExpand={() => setExpandedRows((prev) => toggleSet(prev, r.po))}
                      />
                    )}
                  </li>
                ))}
              </ul>
              {rows.length === 0 && (
                <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No repayments in this tab.
                </div>
              )}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <div className={`${GRID} items-center bg-muted px-6 py-3 text-sm font-semibold text-foreground/80`}>
                <span>
                  <input
                    type="checkbox"
                    aria-label="Select all repayments"
                    className="h-4 w-4 cursor-pointer accent-brand"
                    checked={allChecked}
                    onChange={toggleAll}
                  />
                </span>
                <span>Order Number</span>
                <span>Company</span>
                <span>Initiated By</span>
                <span>Type</span>
                <span>Amount</span>
                <span>Due Date</span>
                <span>Status</span>
                <span>Pay</span>
              </div>

              <ul>
                {rows.map((r) => {
                  const expanded = expandedRows.has(r.po);
                  return (
                    <li key={r.po} className="border-b border-border">
                      <div
                        className={`${GRID} items-center px-6 py-4 text-sm ${
                          r.type === "BNPL" ? "cursor-pointer transition-colors hover:bg-muted/50" : ""
                        }`}
                        onClick={r.type === "BNPL" ? () => setExpandedRows((prev) => toggleSet(prev, r.po)) : undefined}
                      >
                        <span
                          onClick={(e) => e.stopPropagation()}
                          title={isLocked(r) ? LOCK_HINT : undefined}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select repayment ${r.po}`}
                            className="h-4 w-4 cursor-pointer accent-brand disabled:cursor-not-allowed disabled:opacity-40"
                            checked={selectedRows.has(r.po)}
                            disabled={isLocked(r)}
                            onChange={() => toggleRow(r)}
                          />
                        </span>
                        <span className="flex min-w-0 items-start gap-1.5">
                          {r.type === "SCF" ? (
                            <Link
                              to="/po/$id"
                              params={{ id: r.po.replace("PO-2025-", "") }}
                              search={{ initiator: r.initiatedBy === "Self" ? "self" : "am" }}
                              className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap font-medium text-brand underline underline-offset-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {r.po}
                            </Link>
                          ) : (
                            <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap font-medium text-brand underline underline-offset-2">{r.po}</span>
                          )}
                          {r.type === "BNPL" && (
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                                expanded ? "rotate-180" : ""
                              }`}
                            />
                          )}
                        </span>
                        <span>{r.company}</span>
                        <span className="pr-3">
                          <InitiatorChip initiator={r.initiatedBy} />
                        </span>

                        <span>
                          <TypeChip type={r.type} />
                        </span>
                        <AmountCell repayment={r} />
                        <span className={activeTab === "Overdue" ? "font-semibold text-[#c22a2a]" : ""}>{r.due}</span>
                        <span className="flex">
                          <StatusPill status={r.status} />
                        </span>
                        <span>
                          <PayRowButton repayment={r} />
                        </span>
                      </div>

                      {r.type === "BNPL" && expanded && (
                        <BnplRepaymentDetails repayment={r} />
                      )}
                    </li>
                  );
                })}
              </ul>
              {rows.length === 0 && (
                <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No repayments in this tab.
                </div>
              )}

            </div>
          </>
        )}

        {!isNewUser && !isHistory && (
          <div className="fixed inset-x-3 bottom-[72px] z-30 md:static md:sticky md:inset-x-auto md:bottom-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCEBC4] bg-gradient-to-r from-[#EDF6DD] via-[#F6FBF0] to-[#E3F0D1] px-4 py-3 md:px-5 md:py-3.5 text-sm dark:border-border dark:bg-glass-tint dark:bg-none dark:backdrop-blur-xl dark:shadow-[0_18px_44px_oklch(0.075_0.012_260/24%)]">
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-2 font-medium text-muted-foreground">
                {selectedRows.size} {selectedType ? `${selectedType} ` : ""}
                {selectedRows.size === 1 ? "Payment" : "Payments"} Selected
                {selectedType && (
                  <button
                    type="button"
                    onClick={() => setSelectedRows(new Set())}
                    className="text-xs font-semibold text-brand underline underline-offset-2"
                  >
                    Clear
                  </button>
                )}
              </span>
              {selectedType && (
                <span className="text-[11px] leading-snug text-muted-foreground">
                  {selectedType === "SCF" ? "BNPL" : "SCF"} orders can't be combined in the same payment.
                </span>
              )}
            </span>
            <div className="flex items-center gap-6">
              <span className="text-muted-foreground">
                Total{" "}
                <span className="ml-1 text-base font-bold text-foreground">
                  SAR {selectedTotal.toLocaleString("en-US")}
                </span>
              </span>
              {selectedRows.size === 0 ? (
                <FinaButton variant="primary" size="md" disabled>
                  Pay
                </FinaButton>
              ) : (
                <Link
                  to="/bulk-payment"
                  search={{ orders: [...selectedRows].join(",") }}
                >
                  <FinaButton variant="primary" size="md">
                    {selectedRows.size === 1 ? "Pay" : "Bulk Pay"}
                  </FinaButton>
                </Link>
              )}
            </div>
          </div>
        )}
      </main>

      {exportOpen && (
        <ModalShell title="Download Statement" subtitle="For accounting & reconciliation" onClose={() => setExportOpen(false)}>
          <div className="mt-6">
            <h3 className="text-sm font-bold text-foreground">Date Range</h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {([
                ["month", "This month", "Sep"],
                ["quarter", "This quarter", "Q3 2026"],
                ["all", "All time", ""],
              ] as const).map(([value, label, hint]) => (
                <FinaButton key={value} type="button" variant="tertiary" className={`h-auto min-h-20 flex-col items-start px-4 py-3 text-left ${exportRange === value ? "border-brand bg-accent" : ""}`} onClick={() => setExportRange(value)}>
                  <span className="text-base">{label}</span>{hint ? <span className="font-normal text-muted-foreground">{hint}</span> : null}
                </FinaButton>
              ))}
            </div>
            <FinaButton type="button" variant="tertiary" fullWidth className={`mt-3 justify-start ${exportRange === "custom" ? "border-brand bg-accent" : ""}`} onClick={() => setExportRange("custom")}>
              <CalendarDays className="h-4 w-4" /> Custom range
            </FinaButton>
            {exportRange === "custom" && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input type="date" aria-label="Export start date" value={exportStart} onChange={(event) => setExportStart(event.target.value)} className="h-10 rounded-lg border border-border bg-card px-3 text-sm text-foreground" />
                <input type="date" aria-label="Export end date" value={exportEnd} onChange={(event) => setExportEnd(event.target.value)} className="h-10 rounded-lg border border-border bg-card px-3 text-sm text-foreground" />
              </div>
            )}
          </div>
          <div className="mt-6">
            <h3 className="text-sm font-bold text-foreground">Format</h3>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {([
                ["xlsx", "XLSX", FileSpreadsheet],
                ["pdf", "PDF", FileText],
                ["csv", "CSV", Database],
              ] as const).map(([value, label, Icon]) => (
                <FinaButton key={value} type="button" variant="tertiary" className={`h-20 flex-col ${exportFormat === value ? "border-brand bg-accent" : ""}`} onClick={() => setExportFormat(value)}>
                  <Icon className="h-6 w-6" /><span>{label}</span>
                </FinaButton>
              ))}
            </div>
          </div>
          <FinaButton fullWidth size="lg" className="mt-6" onClick={downloadStatement}>
            Download Statement <ArrowRight className="h-5 w-5" />
          </FinaButton>
        </ModalShell>
      )}

      {filterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/45 backdrop-blur-sm md:items-center md:p-4"
          onMouseDown={() => setFilterOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Filter repayments"
            className="max-h-[85vh] w-full overflow-y-auto rounded-t-2xl border border-border bg-card p-4 pb-6 shadow-2xl animate-in slide-in-from-bottom duration-200 md:max-h-[92vh] md:max-w-lg md:rounded-xl md:p-6 md:animate-in md:fade-in md:slide-in-from-bottom-0 md:zoom-in-95 md:duration-150"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="relative mb-3 flex items-center justify-between md:mb-1">
              <div className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-border md:hidden" />
              <h2 className="pt-2 text-sm font-semibold md:pt-0 md:text-2xl md:font-bold">Filters</h2>
              <button
                onClick={() => setFilterOpen(false)}
                aria-label="Close filters"
                className="pt-2 text-muted-foreground hover:text-foreground md:pt-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {isHistory ? (
              <div className="mt-4 space-y-5 md:mt-6 md:space-y-6">
                <div>
                  <span className="mb-3 block text-sm font-semibold text-foreground">Status</span>
                  <div className="flex flex-wrap gap-2">
                    {(["all", "Successful", "Processing", "Failed", "Refunded"] as const).map((value) => (
                      <button key={value} type="button" aria-pressed={historyStatus === value} onClick={() => setHistoryStatus(value)} className={`h-9 rounded-full border px-4 text-sm font-medium transition-colors ${historyStatus === value ? "border-brand bg-accent text-brand" : "border-border bg-card text-foreground hover:border-brand/50"}`}>
                        {value === "all" ? "All" : value}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="mb-3 block text-sm font-semibold text-foreground">Payment method</span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(["all", "mada", "visa", "mastercard"] as const).map((value) => (
                      <button key={value} type="button" aria-pressed={historyMethod === value} onClick={() => setHistoryMethod(value)} className={`h-10 rounded-lg border px-3 text-sm font-medium transition-colors ${historyMethod === value ? "border-brand bg-accent text-brand" : "border-border bg-card text-foreground hover:border-brand/50"}`}>
                        {value === "all" ? "All" : METHOD_LABEL[value]}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="mb-3 block text-sm font-semibold text-foreground">Date</span>
                  <div className="flex flex-wrap gap-2">
                    {([['all', 'All time'], ['today', 'Today'], ['7days', 'Last 7 days'], ['30days', 'Last 30 days'], ['custom', 'Custom range']] as const).map(([value, label]) => (
                      <button key={value} type="button" aria-pressed={historyDateRange === value} onClick={() => setHistoryDateRange(value)} className={`h-9 rounded-full border px-4 text-sm font-medium transition-colors ${historyDateRange === value ? "border-brand bg-accent text-brand" : "border-border bg-card text-foreground hover:border-brand/50"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                  {historyDateRange === "custom" && (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {([['Start date', historyStart, setHistoryStart], ['End date', historyEnd, setHistoryEnd]] as const).map(([label, value, setter]) => (
                        <Popover key={label}>
                          <PopoverTrigger asChild>
                            <FinaButton variant="tertiary" size="md" className="w-full justify-start px-3 font-normal">
                              <CalendarDays className="h-4 w-4" /> {value ? format(value, "dd MMM yyyy") : label}
                            </FinaButton>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={value} onSelect={setter} initialFocus className="pointer-events-auto p-3" />
                          </PopoverContent>
                        </Popover>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <span className="mb-3 block text-sm font-semibold text-foreground">Amount</span>
                  <div className="grid grid-cols-2 gap-3">
                    <label><span className="sr-only">Minimum amount</span><input type="number" min="0" value={historyMinAmount} onChange={(event) => setHistoryMinAmount(event.target.value)} placeholder="Min" className="h-11 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" /></label>
                    <label><span className="sr-only">Maximum amount</span><input type="number" min="0" value={historyMaxAmount} onChange={(event) => setHistoryMaxAmount(event.target.value)} placeholder="Max" className="h-11 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" /></label>
                  </div>
                </div>
                <div className="flex flex-col gap-3 pt-1 md:grid md:grid-cols-2">
                  <FinaButton variant="secondary" size="lg" onClick={() => { setHistoryStatus("all"); setHistoryMethod("all"); setHistoryDateRange("all"); setHistoryStart(undefined); setHistoryEnd(undefined); setHistoryMinAmount(""); setHistoryMaxAmount(""); setAppliedHistoryStatus("all"); setAppliedHistoryMethod("all"); setAppliedHistoryDateRange("all"); setAppliedHistoryStart(undefined); setAppliedHistoryEnd(undefined); setAppliedHistoryMinAmount(""); setAppliedHistoryMaxAmount(""); setFilterOpen(false); }}>Clear Filters</FinaButton>
                  <FinaButton size="lg" onClick={() => { setAppliedHistoryStatus(historyStatus); setAppliedHistoryMethod(historyMethod); setAppliedHistoryDateRange(historyDateRange); setAppliedHistoryStart(historyStart); setAppliedHistoryEnd(historyEnd); setAppliedHistoryMinAmount(historyMinAmount); setAppliedHistoryMaxAmount(historyMaxAmount); setFilterOpen(false); }}>Apply</FinaButton>
                </div>
              </div>
            ) : (
            <div className="mt-4 space-y-5 md:mt-6 md:space-y-6">
              <div>
                <span className="mb-3 block text-sm font-semibold text-foreground">Disbursement Date</span>
                <div className="flex flex-wrap gap-2">
                  {([
                    ["all", "All time"],
                    ["month", "This month"],
                    ["quarter", "This quarter"],
                    ["custom", "Custom range"],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={filterRange === value}
                      onClick={() => setFilterRange(value)}
                      className={`h-9 rounded-full border px-4 text-sm font-medium transition-colors ${filterRange === value ? "border-brand bg-accent text-brand" : "border-border bg-card text-foreground hover:border-brand/50"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {filterRange === "custom" && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input type="date" aria-label="Filter start date" value={filterStart} onChange={(event) => setFilterStart(event.target.value)} className="h-11 rounded-lg border border-border bg-card px-3 text-sm text-foreground" />
                    <input type="date" aria-label="Filter end date" value={filterEnd} onChange={(event) => setFilterEnd(event.target.value)} className="h-11 rounded-lg border border-border bg-card px-3 text-sm text-foreground" />
                  </div>
                )}
              </div>
              <div>
                <span className="mb-3 block text-sm font-semibold text-foreground">Sort By</span>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    ["due-asc", "Due date", ArrowUp],
                    ["due-desc", "Due date", ArrowDown],
                    ["amount-desc", "Amount", ArrowDown],
                    ["amount-asc", "Amount", ArrowUp],
                  ] as const).map(([value, label, Icon]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={sortBy === value}
                      onClick={() => setSortBy(value)}
                      className={`flex h-11 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors ${sortBy === value ? "border-brand bg-accent text-brand" : "border-border bg-card text-foreground hover:border-brand/50"}`}
                    >
                      <span>{label}</span>
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-3 pt-1 md:grid md:grid-cols-2">
                <FinaButton variant="secondary" size="lg" onClick={() => { setFilterRange("all"); setFilterStart(""); setFilterEnd(""); setSortBy("due-asc"); setAppliedFilterRange("all"); setAppliedStart(""); setAppliedEnd(""); setAppliedSort("due-asc"); setFilterOpen(false); }}>
                  Clear Filters
                </FinaButton>
                <FinaButton size="lg" onClick={() => { setAppliedFilterRange(filterRange); setAppliedStart(filterStart); setAppliedEnd(filterEnd); setAppliedSort(sortBy); setFilterOpen(false); }}>
                  Apply
                </FinaButton>
              </div>
            </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
