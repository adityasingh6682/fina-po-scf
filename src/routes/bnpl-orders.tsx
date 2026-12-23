import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { useState, useMemo, useRef, useLayoutEffect, useEffect } from "react";
import {
  Globe,
  Search,
  Clock,
  CheckCircle2,
  Truck,
  RefreshCw,
  Sparkles,
  FilePlus,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { MobileChrome } from "@/components/MobileChrome";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";
import { OrderViewSwitcher } from "@/components/OrderViewSwitcher";
import { useUserMode } from "@/hooks/useUserMode";
import { Pagination } from "@/components/Pagination";

export const Route = createFileRoute("/bnpl-orders")({
  head: () => ({
    meta: [
      { title: "BNPL Orders — Fina" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "Track your Buy Now Pay Later orders — pending approvals, due orders and approved orders in one place.",
      },
      { property: "og:title", content: "BNPL Orders — Fina" },
      {
        property: "og:description",
        content:
          "Track your Buy Now Pay Later orders — pending approvals, due orders and approved orders in one place.",
      },
    ],
  }),
  component: BnplOrdersPage,
});

type BnplStatus = "Pending Approval" | "Order Placed" | "Delivered" | "Paid" | "Expired";

type BnplRow = {
  id: string;
  merchant: string;
  amount: string;
  date: string;
  status: BnplStatus;
};

const IMAGE_ROWS: BnplRow[] = [
  { id: "F260406079VDQA2VK", merchant: "Cola_Drinks", amount: "SAR 20,700.00", date: "Apr 06, 2026", status: "Pending Approval" },
  { id: "F260406080VDQA3VL", merchant: "Fashion_Outlet", amount: "SAR 1,250.50", date: "Mar 14, 2026", status: "Pending Approval" },
  { id: "F260406081VDQA4WM", merchant: "Book_Store", amount: "SAR 4,750.20", date: "Mar 15, 2026", status: "Order Placed" },
  { id: "F260406082VDQA5XN", merchant: "Garden_Supply", amount: "SAR 2,300.00", date: "Mar 16, 2026", status: "Delivered" },
  { id: "F260406083VDQA6ZP", merchant: "Electronics_World", amount: "SAR 7,150.00", date: "Mar 17, 2026", status: "Paid" },
  { id: "F260406084VDQA7YT", merchant: "Sports_Store", amount: "SAR 1,500.00", date: "Mar 18, 2026", status: "Pending Approval" },
  { id: "F260406085VDQA8ZQ", merchant: "Health_Nutrition", amount: "SAR 3,800.90", date: "Mar 19, 2026", status: "Expired" },
];

const EXTRA_MERCHANTS = [
  "Auto_Parts", "Home_Essentials", "Pet_Supplies", "Toy_Land", "Coffee_Traders",
  "Fresh_Farms", "Mobile_Hub", "Furniture_Co", "Beauty_Bar", "Outdoor_Gear",
  "Stationery_Plus", "Bakery_House", "Phone_Fix", "Light_Shop", "Baby_Care",
  "Tool_Master", "Watch_World", "Shoe_Street", "Tea_Leaf", "Candy_Corner",
  "Art_Supply",
];

const EXTRA_STATUSES: BnplStatus[] = [
  "Order Placed", "Delivered", "Pending Approval", "Paid", "Pending Approval",
  "Delivered", "Expired", "Order Placed", "Paid", "Pending Approval",
  "Delivered", "Order Placed", "Paid", "Pending Approval", "Delivered",
  "Expired", "Paid", "Order Placed", "Delivered", "Pending Approval", "Paid",
];

const ROWS: BnplRow[] = [
  ...IMAGE_ROWS,
  ...EXTRA_MERCHANTS.map((merchant, i) => {
    const d = new Date(2026, 2, 20 + i); // Mar 20, 2026 onwards
    const date = `${d.toLocaleString("en-US", { month: "short" })} ${String(d.getDate()).padStart(2, "0")}, ${d.getFullYear()}`;
    const amount = (500 + ((i * 817) % 18000) + 0.5).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return {
      id: `F2604060${86 + i}VDQA${(i % 9) + 1}${"XQWMZP"[i % 6]}${"KNLVPT"[i % 6]}`,
      merchant,
      amount: `SAR ${amount}`,
      date,
      status: EXTRA_STATUSES[i],
    } satisfies BnplRow;
  }),
];

const TABS = ["All Orders", "Due Orders", "Approved Orders"] as const;
type Tab = (typeof TABS)[number];

const DUE_STATUSES: BnplStatus[] = ["Pending Approval", "Order Placed"];
const APPROVED_STATUSES: BnplStatus[] = ["Delivered", "Paid"];

function BnplStatusPill({ status }: { status: BnplStatus }) {
  const map: Record<BnplStatus, { bg: string; text: string; icon: React.ReactNode }> = {
    "Pending Approval": {
      bg: "bg-[#FFF6D6] dark:bg-[#3a2b00]",
      text: "text-[#8a5a00] dark:text-[#ffce4f]",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
    "Order Placed": {
      bg: "bg-[#FFE9D6] dark:bg-[#3a2200]",
      text: "text-[#c2601a] dark:text-[#ffa45c]",
      icon: <span className="h-2 w-2 rounded-full bg-[#f97316] dark:bg-[#fb923c]" />,
    },
    Delivered: {
      bg: "bg-[#DFF0FD] dark:bg-[#0b3247]",
      text: "text-[#0B6BB5] dark:text-[#7cd4fd]",
      icon: <Truck className="h-3.5 w-3.5" />,
    },
    Paid: {
      bg: "bg-[#E3F7E9] dark:bg-[#0d3b27]",
      text: "text-[#127a4a] dark:text-[#4ade80]",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    Expired: {
      bg: "bg-[#EEF0F3] dark:bg-[#27272a]",
      text: "text-[#55606E] dark:text-[#a1a1aa]",
      icon: <RefreshCw className="h-3.5 w-3.5" />,
    },
  };
  const s = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${s.bg} ${s.text}`}
    >
      {s.icon}
      {status}
    </span>
  );
}

const BNPL_STATUSES: BnplStatus[] = [
  "Pending Approval",
  "Order Placed",
  "Delivered",
  "Paid",
  "Expired",
];

type BnplStatusFilter = "All" | BnplStatus;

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

function BnplFilterDropdown({
  statusFilter,
  onStatusChange,
}: {
  statusFilter: BnplStatusFilter;
  onStatusChange: (s: BnplStatusFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const activeCount = statusFilter !== "All" ? 1 : 0;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Filter orders"
        className={`relative flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border transition ${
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
              Order Status
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <FilterPill
                label="All"
                active={statusFilter === "All"}
                onClick={() => onStatusChange("All")}
              />
              {BNPL_STATUSES.map((s) => (
                <FilterPill key={s} label={s} active={statusFilter === s} onClick={() => onStatusChange(s)} />
              ))}
            </div>

            {activeCount > 0 && (
              <button
                onClick={() => onStatusChange("All")}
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
            Create your first order
          </h2>
          <p className="mt-2 text-[15px] text-muted-foreground">
            Shop now and pay later in easy instalments with Fina BNPL.
          </p>
          <div className="mt-4">
            <FinaButton size="md" onClick={onCreate}>
              <Plus className="h-4 w-4" /> Create Order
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
              First Order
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

function BnplOrdersPage() {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [isNewUser, setIsNewUser] = useUserMode();
  const [activeTab, setActiveTab] = useState<Tab>("All Orders");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<BnplStatusFilter>("All");
  const [page, setPage] = useState(1);

  // The demo switch in the corner can change the mode from anywhere, so the
  // list always returns to its first page when it does.
  useEffect(() => {
    setPage(1);
  }, [isNewUser]);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const tableWrapRef = useRef<HTMLDivElement>(null);
  const headerRowRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (isNewUser) return [];
    return ROWS.filter((r) => {
      if (activeTab === "Due Orders") return DUE_STATUSES.includes(r.status);
      if (activeTab === "Approved Orders") return APPROVED_STATUSES.includes(r.status);
      return true;
    }).filter(
      (r) =>
        !query ||
        r.id.toLowerCase().includes(query.toLowerCase()) ||
        r.merchant.toLowerCase().includes(query.toLowerCase()),
    ).filter((r) => statusFilter === "All" || r.status === statusFilter);
  }, [activeTab, query, statusFilter, isNewUser]);

  useLayoutEffect(() => {
    const compute = () => {
      if (!window.matchMedia("(min-width: 768px)").matches) return; // mobile uses the card list, no pagination
      const wrap = tableWrapRef.current;
      const header = headerRowRef.current;
      if (!wrap || !header) return;
      const wrapTop = wrap.getBoundingClientRect().top;
      const paginationH = 40 + 16;
      const available = window.innerHeight - wrapTop - header.getBoundingClientRect().height - paginationH - 16;
      const rowH = 57;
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
          <OrderViewSwitcher active="bnpl" title="BNPL Orders" />
          <div className="flex items-center gap-3">
            <CreatePoButton />
            <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex">
              <Globe className="h-4 w-4" /> عربي
            </FinaButton>
          </div>
        </div>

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
              placeholder="Search by Order Number or Company Name"
              className="h-[42px] w-full rounded-lg border border-input bg-card pl-11 pr-4 text-sm outline-none placeholder:text-muted-foreground/70 focus:border-[#D4FA7C] disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground/50"
            />
          </div>
          {!isNewUser && (
            <BnplFilterDropdown
              statusFilter={statusFilter}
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
              const disabled = isNewUser && t !== "All Orders";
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
                  {t}
                  {active && (
                    <span className="absolute inset-x-3 -bottom-px h-0.5 bg-brand md:inset-x-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {isNewUser ? (
          <EmptyStateBanner onCreate={() => setIsNewUser(false)} />
        ) : (
          <>
            {/* Mobile: stacked order cards */}
            <div className="md:hidden">
              {filtered.length === 0 ? (
                <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No orders match your search.
                </div>
              ) : (
                <ul className="space-y-3">
                  {filtered.map((r) => (
                    <li key={r.id} className="rounded-xl border border-border bg-card p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-xs text-muted-foreground">Order ID</div>
                          <div className="mt-1 truncate text-sm font-bold">{r.id}</div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-xs text-muted-foreground">Order Amount</div>
                          <div className="mt-1 text-sm font-bold">{r.amount}</div>
                        </div>
                      </div>
                      <div className="mt-4 flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs text-muted-foreground">Order Date</div>
                          <div className="mt-1 text-sm">{r.date}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-muted-foreground">Merchant</div>
                          <div className="mt-1 text-sm">{r.merchant}</div>
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end">
                        <BnplStatusPill status={r.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-8 text-center">
                <p className="text-sm text-muted-foreground">Need help?</p>
                <a
                  href="#"
                  className="mt-1 inline-block text-sm font-semibold text-[#0B6BB5] underline-offset-2 hover:underline"
                >
                  Contact Support
                </a>
              </div>
            </div>

            {/* Desktop: table + pagination */}
            <div ref={tableWrapRef} className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
              <div ref={headerRowRef} className="grid min-w-[760px] grid-cols-[1.4fr_1.2fr_1.1fr_1.1fr_1.2fr] items-center bg-muted px-4 py-3 text-sm font-semibold text-foreground/80">
                <span>Order ID</span>
                <span>Merchant</span>
                <span>Order Amount</span>
                <span>Order Date</span>
                <span>Order Status</span>
              </div>

              <ul>
                {paginated.map((r) => (
                  <li
                    key={r.id}
                    className="grid min-w-[760px] grid-cols-[1.4fr_1.2fr_1.1fr_1.1fr_1.2fr] items-center border-b border-border px-4 py-4 text-sm last:border-b-0"
                  >
                    <span className="font-medium underline underline-offset-2">{r.id}</span>
                    <span>{r.merchant}</span>
                    <span>{r.amount}</span>
                    <span>{r.date}</span>
                    <span className="flex justify-start">
                      <BnplStatusPill status={r.status} />
                    </span>
                  </li>
                ))}
              </ul>
              {paginated.length === 0 && (
                <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No orders match your search.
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
