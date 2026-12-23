import { readRevisionDecisions, type RevisionDecision } from "@/lib/po-revisions";
import { readSubmittedPos } from "@/lib/submitted-pos";
import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import * as React from "react";
import { useState, useMemo, useRef, useLayoutEffect, useEffect } from "react";
import {
  Globe,
  Search,
  Plus,
  Send,
  FilePen,
  Clock,
  CheckCircle2,
  XCircle,
  User,
  Users,
  Sparkles,
  FilePlus,
  SlidersHorizontal,
  X,
  PackageCheck,
} from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { MobileChrome } from "@/components/MobileChrome";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";
import { OrderViewSwitcher } from "@/components/OrderViewSwitcher";
import { SegmentedTabs, SegmentCount, segmentClass } from "@/components/SegmentedTabs";
import { useUserMode } from "@/hooks/useUserMode";
import { Pagination } from "@/components/Pagination";

export const Route = createFileRoute("/purchase-orders")({
  head: () => ({
    meta: [
      { title: "Purchase Orders — Fina" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "Manage, search and track all supply chain finance purchase orders in one place.",
      },
      { property: "og:title", content: "Purchase Orders — Fina" },
      {
        property: "og:description",
        content:
          "Manage, search and track all supply chain finance purchase orders in one place.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => {
    const initiator = search.initiator === "am" ? "am" : search.initiator === "self" ? "self" : undefined;
    return initiator ? { initiator } : {};
  },
  component: PurchaseOrdersPage,
});

type Status =
  | "Awaiting Supplier"
  | "Upload Invoice"
  | "Authorize Payment"
  | "Review Revision"
  | "Paid to Supplier"
  | "Confirm Delivery"
  | "Order Fulfilled"
  | "Rejected"
  | "Cancelled";

type Initiator = "Self" | "Account Manager";

type Row = {
  po: string;
  supplier: string;
  total: string;
  type: "BNPL" | "SCF";
  mode: "Pay Before Delivery" | "Pay After Delivery";
  status: Status;
  initiator: Initiator;
};

const ROWS: Row[] = [
  { po: "PO-2025-001", supplier: "TechParts Inc.", total: "SAR 2,461.00", type: "SCF", mode: "Pay Before Delivery", status: "Awaiting Supplier", initiator: "Self" },
  { po: "PO-2025-0187", supplier: "Tech Solutions LLC", total: "SAR 20,010.00", type: "BNPL", mode: "Pay After Delivery", status: "Upload Invoice", initiator: "Account Manager" },
  { po: "PO-2025-0188", supplier: "Tech Solutions LLC", total: "SAR 18,354.00", type: "SCF", mode: "Pay Before Delivery", status: "Authorize Payment", initiator: "Account Manager" },
  { po: "PO-2025-0189", supplier: "Tech Solutions LLC", total: "SAR 10,551.25", type: "BNPL", mode: "Pay Before Delivery", status: "Review Revision", initiator: "Self" },
  { po: "PO-2025-0190", supplier: "Tech Solutions LLC", total: "SAR 10,551.25", type: "SCF", mode: "Pay After Delivery", status: "Review Revision", initiator: "Self" },
  { po: "PO-2025-022", supplier: "Innovative Tech Co.", total: "SAR 3,392.50", type: "SCF", mode: "Pay Before Delivery", status: "Authorize Payment", initiator: "Self" },
  { po: "PO-2025-045", supplier: "Future Gadgets Ltd.", total: "SAR 7,043.75", type: "BNPL", mode: "Pay Before Delivery", status: "Paid to Supplier", initiator: "Account Manager" },
  { po: "PO-2025-067", supplier: "NextGen Electronics", total: "SAR 1,144.25", type: "SCF", mode: "Pay After Delivery", status: "Paid to Supplier", initiator: "Self" },
  { po: "PO-2025-088", supplier: "Advanced Robotics Corp.", total: "SAR 5,117.50", type: "BNPL", mode: "Pay After Delivery", status: "Order Fulfilled", initiator: "Account Manager" },
  { po: "PO-2025-099", supplier: "Smart Devices Inc.", total: "SAR 6,210.00", type: "SCF", mode: "Pay Before Delivery", status: "Rejected", initiator: "Self" },
  { po: "PO-2025-110", supplier: "Digital Innovations LLC", total: "SAR 3,013.00", type: "BNPL", mode: "Pay After Delivery", status: "Upload Invoice", initiator: "Account Manager" },
  { po: "PO-2025-115", supplier: "Emirates Electro Supply", total: "SAR 5,692.50", type: "SCF", mode: "Pay After Delivery", status: "Confirm Delivery", initiator: "Self" },
];

function InitiatorChip({ initiator }: { initiator: Initiator }) {
  const self = initiator === "Self";
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded border px-2.5 py-1 text-[11px] font-medium ${
        self
          ? "border-border bg-secondary text-muted-foreground"
          : "border-border bg-secondary text-muted-foreground"
      }`}
    >
      {self ? (
        <User className="h-3 w-3 text-muted-foreground" />
      ) : (
        <Users className="h-3 w-3 text-muted-foreground" />
      )}
      {self ? "Self Initiated" : "Account Manager"}
    </span>
  );
}

// Account Manager–initiated POs are tracked by activity-timeline stage
const AM_STAGE: Record<Status, string> = {
  "Awaiting Supplier": "Purchase Order Verification",
  "Review Revision": "Purchase Order Verification",
  "Authorize Payment": "Purchase Order Verification",
  "Upload Invoice": "Supplier Disbursement",
  "Paid to Supplier": "Order Fulfilled",
  "Confirm Delivery": "Order Fulfilled",
  "Order Fulfilled": "Order Fulfilled",
  Rejected: "Rejected",
  Cancelled: "Cancelled",
};

const AM_STAGE_STYLE: Record<string, string> = {
  "Purchase Order Verification": "bg-[#d7f2ee] text-[#0f766e] dark:bg-[#073a35] dark:text-[#5eead4]",
  "Supplier Disbursement": "bg-[#dcf1fb] text-[#06638e] dark:bg-[#0b3247] dark:text-[#7cd4fd]",
  "Order Fulfilled": "bg-[#d1fadf] text-[#05603a] dark:bg-[#0d3b27] dark:text-[#4ade80]",
  Rejected: "bg-[#ffe4e4] text-[#c22a2a] dark:bg-[#4a1414] dark:text-[#ff8a8a]",
  Cancelled: "bg-muted text-muted-foreground",
};

function AmStagePill({ label }: { label: string }) {
  const done = label === "Order Fulfilled";
  const rejected = label === "Rejected" || label === "Cancelled";
  const cls = AM_STAGE_STYLE[label] ?? "bg-[#f1f5f9] text-[#334155]";
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>
      {rejected ? (
        <XCircle className="h-3.5 w-3.5" />
      ) : done ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <Clock className="h-3.5 w-3.5" />
      )}
      {label}
    </span>
  );
}


const TABS = ["All Purchase Orders", "In Progress", "Order Fulfilled", "Rejected"] as const;

type TypeFilter = "All" | "BNPL" | "SCF";
type StatusFilter = "All" | Status;

function FilterPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
        active
          ? "border-[#4D7C0F] bg-[#D4FA7C]/40 text-brand"
          : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function FilterDropdown({
  typeFilter,
  statusFilter,
  onTypeChange,
  onStatusChange,
}: {
  typeFilter: TypeFilter;
  statusFilter: StatusFilter;
  onTypeChange: (t: TypeFilter) => void;
  onStatusChange: (s: StatusFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const activeCount = (typeFilter !== "All" ? 1 : 0) + (statusFilter !== "All" ? 1 : 0);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Filter orders"
        className={`relative flex h-[42px] w-[42px] items-center justify-center rounded-lg border transition ${
          activeCount > 0
            ? "border-[#4D7C0F] bg-[#D4FA7C]/30 text-brand"
            : "border-input bg-card text-foreground/70 hover:border-[#D4FA7C]"
        }`}
      >
        <SlidersHorizontal className="h-4 w-4" />
        {activeCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#4D7C0F] text-[10px] font-bold text-white">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-30 bg-foreground/40 md:bg-transparent"
            onClick={() => setOpen(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto rounded-t-2xl border border-border bg-card p-4 pb-6 shadow-2xl animate-in slide-in-from-bottom duration-200 md:absolute md:inset-x-auto md:bottom-auto md:right-0 md:top-[calc(100%+8px)] md:max-h-none md:w-72 md:rounded-lg md:p-4 md:shadow-lg md:animate-in md:fade-in md:slide-in-from-top-1 md:duration-150">
            {/* Mobile drawer header */}
            <div className="mb-3 flex items-center justify-between md:hidden">
              <div className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-border" />
              <span className="pt-2 text-sm font-semibold">Filters</span>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close filters"
                className="pt-2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Order Type
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["All", "BNPL", "SCF"] as TypeFilter[]).map((t) => (
                <FilterPill key={t} label={t} active={typeFilter === t} onClick={() => onTypeChange(t)} />
              ))}
            </div>

            <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Status
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <FilterPill
                label="All"
                active={statusFilter === "All"}
                onClick={() => onStatusChange("All")}
              />
              {(
                [
                  "Awaiting Supplier",
                  "Upload Invoice",
                  "Authorize Payment",
                  "Review Revision",
                  "Paid to Supplier",
                  "Confirm Delivery",
                  "Order Fulfilled",
                  "Rejected",
                  "Cancelled",
                ] as Status[]
              ).map((s) => (
                <FilterPill key={s} label={s} active={statusFilter === s} onClick={() => onStatusChange(s)} />
              ))}
            </div>

            {activeCount > 0 && (
              <button
                onClick={() => {
                  onTypeChange("All");
                  onStatusChange("All");
                }}
                className="mt-4 text-xs font-semibold text-brand underline underline-offset-2 hover:opacity-80"
              >
                Clear all filters
              </button>
            )}

            {/* Mobile apply button */}
            <button
              onClick={() => setOpen(false)}
              className="mt-5 h-10 w-full rounded-md bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 active:bg-primary/80 md:hidden"
            >
              Apply
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: Status }) {
  const map: Record<Status, { bg: string; text: string; icon: React.ReactNode }> = {
    "Awaiting Supplier": {
      bg: "bg-[#EAF7D8] dark:bg-[#233506]",
      text: "text-[#365314] dark:text-[#D4FA7C]",
      icon: <Send className="h-3.5 w-3.5" />,
    },
    "Upload Invoice": {
      bg: "bg-[#fff4d6] dark:bg-[#3a2b00]",
      text: "text-[#8a5a00] dark:text-[#ffce4f]",
      icon: <FilePen className="h-3.5 w-3.5" />,
    },
    "Authorize Payment": {
      bg: "bg-[#ece4ff] dark:bg-[#2a1f5e]",
      text: "text-[#5b3fd8] dark:text-[#b7a5ff]",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
    "Review Revision": {
      bg: "bg-[#fff4d6] dark:bg-[#3a2200]",
      text: "text-[#c2751a] dark:text-[#ffa45c]",
      icon: <FilePen className="h-3.5 w-3.5" />,
    },
    "Paid to Supplier": {
      bg: "bg-[#e6f7ee] dark:bg-[#0d3b27]",
      text: "text-[#127a4a] dark:text-[#4ade80]",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    "Confirm Delivery": {
      bg: "bg-[#d7f2ee] dark:bg-[#073a35]",
      text: "text-[#0f766e] dark:text-[#5eead4]",
      icon: <PackageCheck className="h-3.5 w-3.5" />,
    },
    "Order Fulfilled": {
      bg: "bg-[#e6f7ee] dark:bg-[#0d3b27]",
      text: "text-[#127a4a] dark:text-[#4ade80]",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    Rejected: {
      bg: "bg-[#ffe4e4] dark:bg-[#4a1414]",
      text: "text-[#c22a2a] dark:text-[#ff8a8a]",
      icon: <XCircle className="h-3.5 w-3.5" />,
    },
    Cancelled: {
      bg: "bg-muted",
      text: "text-muted-foreground",
      icon: <XCircle className="h-3.5 w-3.5" />,
    },
  };
  const s = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${s.bg} ${s.text}`}
    >
      {s.icon}
      {status}
    </span>
  );
}

function EmptyStateBanner({ onCreate }: { onCreate: () => void }) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-warm-border bg-gradient-to-r from-[#F7FAF0] via-[#f5f7ff] to-[#F0F7E4] p-6 dark:from-[#1a2318] dark:via-[#1a202e] dark:to-[#182215]">
      <div className="relative z-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#D4FA7C]/30 px-3 py-1 text-xs font-semibold text-brand">
            <Sparkles className="h-3.5 w-3.5" />
            No orders created yet
          </div>
          <h2 className="mt-3 text-[22px] font-bold leading-tight text-foreground">
            Create your first purchase order
          </h2>
          <p className="mt-2 text-[15px] text-muted-foreground">
            Start a PO, get it financed, and pay your supplier on terms that work for you.
          </p>
          <div className="mt-4">
            <FinaButton size="md" onClick={onCreate}>
              <Plus className="h-4 w-4" /> Create Purchase Order
            </FinaButton>
          </div>
        </div>

        <div className="relative flex h-36 w-full flex-none items-center justify-center sm:w-48">
          <div className="absolute inset-0 rounded-2xl bg-[#D4FA7C]/15" />
          <div className="relative flex flex-col items-center justify-center rounded-2xl bg-card px-4 py-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D4FA7C]/30">
              <FilePlus className="h-5 w-5 text-brand" />
            </span>
            <span className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              First PO
            </span>
          </div>
          <span className="absolute bottom-3 left-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#22c58a]/15">
            <CheckCircle2 className="h-5 w-5 text-[#127a4a]" />
          </span>
        </div>
      </div>
    </section>
  );
}


function PurchaseOrdersPage() {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [isNewUser, setIsNewUser] = useUserMode();
  const search = useSearch({ from: "/purchase-orders" });
  const initiatorFilter: "Self" | "Account Manager" =
    search.initiator === "am" ? "Account Manager" : "Self";
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("All Purchase Orders");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // The demo switch in the corner can change the mode from anywhere, so the
  // list always returns to its first page when it does.
  useEffect(() => {
    setPage(1);
  }, [isNewUser]);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const tableWrapRef = useRef<HTMLDivElement>(null);
  const headerRowRef = useRef<HTMLDivElement>(null);
  

  const [typeFilter, setTypeFilter] = useState<TypeFilter>("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const [progressGroup, setProgressGroup] = useState<"All" | "Action needed" | "Awaiting Supplier">("All");
  const ACTION_NEEDED = ["Upload Invoice", "Authorize Payment", "Review Revision", "Confirm Delivery"];
  const AWAITING = ["Awaiting Supplier"];

  const [decisions, setDecisions] = useState<Record<string, RevisionDecision>>({});
  useEffect(() => setDecisions(readRevisionDecisions()), []);
  const [submittedRows, setSubmittedRows] = useState<Row[]>([]);
  useEffect(() => {
    setSubmittedRows(
      readSubmittedPos().map((p) => ({
        po: p.poNumber,
        supplier: p.supplierName,
        total: `SAR ${p.totals.subtotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        type: "SCF",
        mode: p.paymentMode,
        status: "Awaiting Supplier",
        initiator: "Self",
      })),
    );
  }, []);

  const baseRows = useMemo(() => {
    if (isNewUser) return [];
    return [...submittedRows, ...ROWS].map((r) => {
      const decision = decisions[r.po] ?? decisions[r.po.replace("PO-2025-", "")];
      if (!decision) return r;
      const labels: Record<RevisionDecision["status"], Status> = { "authorize-payment": "Authorize Payment", "confirm-delivery": "Confirm Delivery", rejected: "Rejected", awaiting: "Awaiting Supplier", cancelled: "Cancelled" };
      return { ...r, status: labels[decision.status], mode: decision.paymentMode as Row["mode"], total: `SAR ${decision.totals.subtotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` };
    }).filter((r) => {
      if (initiatorFilter === "Self" && r.initiator !== "Self") return false;
      if (initiatorFilter === "Account Manager" && r.initiator !== "Account Manager") return false;
      if (typeFilter !== "All" && r.type !== typeFilter) return false;
      if (statusFilter !== "All" && r.status !== statusFilter) return false;
      if (activeTab === "In Progress") return [...ACTION_NEEDED, ...AWAITING].includes(r.status);
      if (activeTab === "Order Fulfilled")
        return r.status === "Order Fulfilled" || r.status === "Paid to Supplier";
      if (activeTab === "Rejected") return r.status === "Rejected" || r.status === "Cancelled";
      return true;
    }).filter(
      (r) =>
        !query ||
        r.po.toLowerCase().includes(query.toLowerCase()) ||
        r.supplier.toLowerCase().includes(query.toLowerCase()),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initiatorFilter, activeTab, query, isNewUser, typeFilter, statusFilter, submittedRows, decisions]);

  // Counts for the Self Initiated / Account Manager switch, before any filter.
  const initiatorCounts = useMemo(() => {
    const all = isNewUser ? [] : [...submittedRows, ...ROWS];
    return {
      Self: all.filter((r) => r.initiator === "Self").length,
      "Account Manager": all.filter((r) => r.initiator === "Account Manager").length,
    };
  }, [isNewUser, submittedRows]);

  // Switching creator starts the list again from its first page.
  useEffect(() => {
    setPage(1);
  }, [initiatorFilter]);

  const groupCounts = {
    All: baseRows.length,
    "Action needed": baseRows.filter((r) => ACTION_NEEDED.includes(r.status)).length,
    "Awaiting Supplier": baseRows.filter((r) => AWAITING.includes(r.status)).length,
  };

  const filtered = useMemo(() => {
    if (activeTab !== "In Progress" || progressGroup === "All") return baseRows;
    const set = progressGroup === "Action needed" ? ACTION_NEEDED : AWAITING;
    return baseRows.filter((r) => set.includes(r.status));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseRows, activeTab, progressGroup]);

  // Compute how many rows can fit in the remaining vertical space.
  useLayoutEffect(() => {
    const compute = () => {
      if (!window.matchMedia("(min-width: 768px)").matches) return; // mobile uses the card list, no pagination
      const wrap = tableWrapRef.current;
      const header = headerRowRef.current;
      if (!wrap || !header) return;
      const wrapTop = wrap.getBoundingClientRect().top;
      const paginationH = 40 + 16; // pagination height + top margin (mt-4)
      const available = window.innerHeight - wrapTop - header.getBoundingClientRect().height - paginationH - 16;
      const rowH = 57; // approx row height (py-4 + text) - measured
      const fit = Math.max(1, Math.floor(available / rowH));
      setItemsPerPage(fit);
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, [isNewUser, filtered.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage);

  return (
    <div className="flex h-screen overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <MobileChrome />
      <main className="h-screen flex-1 overflow-y-auto px-4 py-4 pt-[72px] pb-24 md:pt-4 md:pb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3 pb-2 md:mb-4 md:pb-4 md:border-b md:border-border">
          <OrderViewSwitcher active="po" title="Purchase Orders" />
          <div className="flex items-center gap-3">
            <CreatePoButton />
            <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex">
              <Globe className="h-4 w-4" /> عربي
            </FinaButton>
          </div>
        </div>

        <SegmentedTabs label="Purchase orders by creator">
          {(
            [
              { key: "self", label: "Self Initiated", count: initiatorCounts.Self },
              { key: "am", label: "Account Manager", count: initiatorCounts["Account Manager"] },
            ] as const
          ).map((t) => {
            const active = (search.initiator === "am" ? "am" : "self") === t.key;
            return (
              <Link
                key={t.key}
                to="/purchase-orders"
                search={{ initiator: t.key }}
                role="tab"
                aria-selected={active}
                className={segmentClass(active)}
              >
                <span className="truncate">{t.label}</span>
                <SegmentCount active={active}>{t.count}</SegmentCount>
              </Link>
            );
          })}
        </SegmentedTabs>

        <div className="mb-4 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              disabled={isNewUser}
              placeholder="Search by Purchase Order Number or Company Name"
              className="h-[42px] w-full rounded-lg border border-input bg-card pl-11 pr-4 text-sm outline-none placeholder:text-muted-foreground/70 focus:border-[#D4FA7C] disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground/50"
            />
          </div>
          {!isNewUser && (
            <FilterDropdown
              typeFilter={typeFilter}
              statusFilter={statusFilter}
              onTypeChange={(t) => {
                setTypeFilter(t);
                setPage(1);
              }}
              onStatusChange={(s) => {
                setStatusFilter(s);
                setPage(1);
              }}
            />
          )}
        </div>

        <div className="mb-4 border-b border-border">
          <div className="-mx-4 flex overflow-x-auto px-4 md:mx-0 md:px-0">
            {TABS.map((t) => {
              const active = activeTab === t;
              const disabled = isNewUser && t !== "All Purchase Orders";
              return (
                <button
                  key={t}
                  onClick={() => {
                    if (disabled) return;
                    setActiveTab(t);
                    setPage(1);
                  }}
                  disabled={disabled}
                  className={`relative shrink-0 whitespace-nowrap px-3 pb-3 pt-2 text-sm transition md:flex-1 md:text-center md:px-2 ${
                    active
                      ? "font-bold text-foreground"
                      : disabled
                        ? "cursor-not-allowed font-medium text-muted-foreground/50"
                        : "font-medium text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="sm:hidden">{t === "All Purchase Orders" ? "All POs" : t}</span>
                  <span className="hidden sm:inline">{t}</span>
                  {active && (
                    <span className="absolute inset-x-3 -bottom-px h-0.5 bg-brand md:inset-x-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {!isNewUser && activeTab === "In Progress" && (
          <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
            {(["All", "Action needed", "Awaiting Supplier"] as const).map((g) => {
              const active = progressGroup === g;
              return (
                <button
                  key={g}
                  onClick={() => {
                    setProgressGroup(g);
                    setPage(1);
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {g === "Action needed" && (
                    <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                  )}
                  {g}
                  <span
                    className={`rounded-full px-1.5 text-xs font-semibold ${
                      active ? "bg-primary-foreground/20" : "bg-muted text-foreground/70"
                    }`}
                  >
                    {groupCounts[g]}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {isNewUser ? (
          <EmptyStateBanner onCreate={() => setIsNewUser(false)} />
        ) : (
          <>
            {/* Mobile: stacked PO cards */}
            <div className="md:hidden">
              {filtered.length === 0 ? (
                <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No purchase orders match your search.
                </div>
              ) : (
                <ul className="space-y-3">
                  {filtered.map((r) => (
                    <li key={r.po} className="rounded-xl border border-border bg-card p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-xs text-muted-foreground">PO Number</div>
                          <Link
                            to="/po/$id"
                            params={{ id: r.po.startsWith("PO-2025-") ? r.po.replace("PO-2025-", "") : r.po }}
                            search={{ initiator: r.initiator === "Self" ? "self" : "am" }}
                            className="mt-1 block truncate text-sm font-bold text-brand underline underline-offset-2"
                          >
                            {r.po}
                          </Link>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-xs text-muted-foreground">Total</div>
                          <div className="mt-1 text-sm font-bold">{r.total}</div>
                        </div>
                      </div>
                      <div className="mt-4 flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs text-muted-foreground">Supplier Name</div>
                          <div className="mt-1 truncate text-sm">{r.supplier}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-muted-foreground">Payment Mode</div>
                          <div className="mt-1 text-sm">{r.mode}</div>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                        <InitiatorChip initiator={r.initiator} />
                        {r.initiator === "Account Manager" ? (
                          <AmStagePill label={AM_STAGE[r.status]} />
                        ) : (
                          <StatusPill status={r.status} />
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div ref={tableWrapRef} className="hidden mt-0 overflow-x-auto rounded-xl border border-border bg-card md:block">
              <div ref={headerRowRef} className="grid min-w-[960px] grid-cols-[minmax(120px,1.1fr)_minmax(150px,1.4fr)_120px_130px_145px_190px] items-center gap-x-2 bg-muted px-4 py-3 text-sm font-semibold text-foreground/80">
                <span>PO Number</span>
                <span>Supplier Name</span>
                <span>Total</span>
                <span>Payment Mode</span>
                <span>Initiated By</span>
                <span>PO Status</span>
              </div>

              <ul>
                {paginated.map((r) => (
                  <li
                    key={r.po}
                    className="grid min-w-[960px] grid-cols-[minmax(120px,1.1fr)_minmax(150px,1.4fr)_120px_130px_145px_190px] items-center gap-x-2 border-b border-border px-4 py-4 text-sm last:border-b-0"
                  >
                    <Link
                      to="/po/$id"
                      params={{ id: r.po.startsWith("PO-2025-") ? r.po.replace("PO-2025-", "") : r.po }}
                      search={{ initiator: r.initiator === "Self" ? "self" : "am" }}
                      className="min-w-0 truncate font-medium text-brand underline underline-offset-2"
                    >
                      {r.po}
                    </Link>
                    <span className="min-w-0 truncate" title={r.supplier}>{r.supplier}</span>
                    <span className="whitespace-nowrap">{r.total}</span>
                    <span>
                      <span className="rounded-md bg-muted px-3 py-1 text-xs font-medium text-foreground/80">
                        {r.mode}
                      </span>
                    </span>
                    <span>
                      <InitiatorChip initiator={r.initiator} />
                    </span>
                    <span className="flex justify-start">
                      {r.initiator === "Account Manager" ? (
                        <AmStagePill label={AM_STAGE[r.status]} />
                      ) : (
                        <StatusPill status={r.status} />
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              {paginated.length === 0 && (
                <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No purchase orders match your search.
                </div>
              )}
            </div>

            <div className="hidden md:block">
              <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
