import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Globe, Search, Plus, Sparkles, Users, User, CheckCircle2 } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { MobileChrome } from "@/components/MobileChrome";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";
import { useUserMode } from "@/hooks/useUserMode";
import { SupplierViewSwitcher } from "@/components/OrderViewSwitcher";
import { SegmentedTabs, SegmentCount, segmentClass } from "@/components/SegmentedTabs";

export const Route = createFileRoute("/suppliers")({
  head: () => ({
    meta: [
      { title: "My Suppliers — Fina" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "Browse and search your supply chain finance suppliers with contact person, email and city details.",
      },
      { property: "og:title", content: "My Suppliers — Fina" },
      {
        property: "og:description",
        content:
          "Browse and search your supply chain finance suppliers with contact person, email and city details.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { tab?: "assisted" } =>
    search["tab"] === "assisted" ? { tab: "assisted" } : {},
  component: SuppliersPage,
});

type Supplier = {
  id: string;
  name: string;
  contact: string;
  email: string;
  city: string;
  addedBy: "self" | "account-manager";
};

const SUPPLIERS: Supplier[] = [
  { id: "SUP-001", name: "Al Rajhi Trading Co.", contact: "Mohammed Al Rajhi", email: "m.rajhi@alrajhitrade.com", city: "Riyadh", addedBy: "self" },
  { id: "SUP-002", name: "Jeddah Electronics LLC", contact: "Ahmed Hassan", email: "ahmed@jeddahelectro.com", city: "Jeddah", addedBy: "account-manager" },
  { id: "SUP-003", name: "Gulf Industrial Supplies", contact: "Khalid Al Dosari", email: "khalid@gulfindustrial.sa", city: "Dammam", addedBy: "self" },
  { id: "SUP-004", name: "Noor Tech Solutions", contact: "Sara Al Mutairi", email: "sara@noortech.sa", city: "Riyadh", addedBy: "self" },
  { id: "SUP-005", name: "Eastern Logistics Group", contact: "Omar Farouk", email: "omar@easternlog.com", city: "Khobar", addedBy: "account-manager" },
  { id: "SUP-006", name: "Madinah Paper & Print", contact: "Yusuf Ibrahim", email: "yusuf@madinahprint.com", city: "Madinah", addedBy: "self" },
  { id: "SUP-007", name: "TechParts Inc.", contact: "Yousef Nassar", email: "yousef@techparts.sa", city: "Riyadh", addedBy: "account-manager" },
];

const COLS = "grid min-w-[860px] grid-cols-[0.8fr_1.4fr_1.2fr_1.6fr_0.7fr_0.9fr]";

function AddedByTag({ addedBy }: { addedBy: Supplier["addedBy"] }) {
  const self = addedBy === "self";
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded border border-border bg-secondary px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
      {self ? (
        <User className="h-3 w-3 text-muted-foreground" />
      ) : (
        <Users className="h-3 w-3 text-muted-foreground" />
      )}
      {self ? "Self" : "Assisted"}
    </span>
  );
}

function OnboardBanner() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-warm-border bg-gradient-to-r from-[#F7FAF0] via-[#f5f7ff] to-[#F0F7E4] p-6 dark:from-[#1a2318] dark:via-[#1a202e] dark:to-[#182215]">
      <div className="relative z-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#D4FA7C]/30 px-3 py-1 text-xs font-semibold text-brand">
            <Sparkles className="h-3.5 w-3.5" />
            No suppliers yet
          </div>
          <h2 className="mt-3 text-[22px] font-bold leading-tight text-foreground">
            Start onboarding your supplier
          </h2>
          <p className="mt-2 text-[15px] text-muted-foreground">
            Add supplier details once, then use them across every purchase order you create.
          </p>
          <div className="mt-4">
            <FinaButton size="md">
              <Plus className="h-4 w-4" /> Add Supplier
            </FinaButton>
          </div>
        </div>

        <div className="relative flex h-36 w-full flex-none items-center justify-center sm:w-48">
          <div className="absolute inset-0 rounded-2xl bg-[#D4FA7C]/15" />
          <div className="relative flex flex-col items-center justify-center rounded-2xl bg-card px-4 py-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D4FA7C]/30">
              <Users className="h-5 w-5 text-brand" />
            </span>
            <span className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              First Supplier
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

function SuppliersPage() {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [query, setQuery] = useState("");
  const [isNewUser] = useUserMode();

  const { tab } = Route.useSearch();
  const addedBy: Supplier["addedBy"] = tab === "assisted" ? "account-manager" : "self";
  const inTab = SUPPLIERS.filter((s) => s.addedBy === addedBy);
  const counts = {
    self: SUPPLIERS.filter((s) => s.addedBy === "self").length,
    assisted: SUPPLIERS.filter((s) => s.addedBy === "account-manager").length,
  };

  const q = query.trim().toLowerCase();
  const rows = isNewUser
    ? []
    : q
      ? inTab.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q) ||
            s.contact.toLowerCase().includes(q),
        )
      : inTab;

  return (
    <div className="flex h-screen overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <MobileChrome />
      <main className="h-screen flex-1 overflow-y-auto px-4 py-4 pt-[72px] pb-24 md:pt-4 md:pb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3 pb-2 md:mb-4 md:pb-4 md:border-b md:border-border">
          <SupplierViewSwitcher active="mine" title="My Suppliers" />
          <div className="flex items-center gap-3">
            <CreatePoButton />
            <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex">
              <Globe className="h-4 w-4" /> عربي
            </FinaButton>
          </div>
        </div>

        {!isNewUser && (
          <SegmentedTabs label="Suppliers by who added them">
            {(
              [
                { key: "self", label: "Self", count: counts.self },
                { key: "assisted", label: "Assisted", count: counts.assisted },
              ] as const
            ).map((t) => {
              const active = (tab === "assisted" ? "assisted" : "self") === t.key;
              return (
                <Link
                  key={t.key}
                  to="/suppliers"
                  search={t.key === "assisted" ? { tab: "assisted" } : {}}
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
        )}

        <div className="mb-4 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={isNewUser}
              placeholder="Search by Supplier Name, ID, or Contact Person"
              className="h-[42px] w-full rounded-lg border border-input bg-card pl-11 pr-4 text-sm outline-none placeholder:text-muted-foreground/70 focus:border-[#D4FA7C] disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground/50"
            />
          </div>
          {!isNewUser && (
            <FinaButton size="md">
              <Plus className="h-4 w-4" /> Add Supplier
            </FinaButton>
          )}
        </div>

        {isNewUser && <OnboardBanner />}

        {!isNewUser && (
          <>
            {/* Mobile: stacked supplier cards */}
            <div className="md:hidden">
              {rows.length === 0 ? (
                <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                  No suppliers found.
                </div>
              ) : (
                <ul className="space-y-3">
                  {rows.map((s) => (
                    <li key={s.id} className="rounded-xl border border-border bg-card p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-xs text-muted-foreground">Supplier ID</div>
                          <Link
                            to="/supplier/$id"
                            params={{ id: s.id }}
                            className="mt-1 block truncate text-sm font-bold text-brand underline underline-offset-2"
                          >
                            {s.id}
                          </Link>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-xs text-muted-foreground">City</div>
                          <div className="mt-1 text-sm font-bold">{s.city}</div>
                        </div>
                      </div>
                      <div className="mt-4 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-xs text-muted-foreground">Supplier Name</div>
                          <div className="mt-1 truncate text-sm">{s.name}</div>
                        </div>
                        <div className="min-w-0 text-right">
                          <div className="text-xs text-muted-foreground">Contact Person</div>
                          <div className="mt-1 truncate text-sm">{s.contact}</div>
                        </div>
                      </div>
                      <div className="mt-4">
                        <div className="text-xs text-muted-foreground">Email</div>
                        <div className="mt-1 truncate text-sm">{s.email}</div>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-4">
                        <AddedByTag addedBy={s.addedBy} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
            <div
              className={`${COLS} items-center bg-muted px-4 py-3 text-sm font-semibold text-foreground/80`}
            >
              <span>ID</span>
              <span>Supplier Name</span>
              <span>Contact Person</span>
              <span>Email</span>
              <span>City</span>
              <span>Added by</span>
            </div>

            <ul>
              {rows.map((s) => (
                <li
                  key={s.id}
                  className={`${COLS} items-center border-b border-border px-4 py-4 text-sm`}
                >
                  <Link
                    to="/supplier/$id"
                    params={{ id: s.id }}
                    className="font-medium text-brand underline underline-offset-2"
                  >
                    {s.id}
                  </Link>
                  <span>{s.name}</span>
                  <span>{s.contact}</span>
                  <span className="truncate pr-4">{s.email}</span>
                  <span>{s.city}</span>
                  <AddedByTag addedBy={s.addedBy} />
                </li>
              ))}
            </ul>

            {rows.length === 0 && (
              <div className="px-4 py-12 text-center text-sm text-muted-foreground">
                No suppliers found.
              </div>
            )}
          </div>
          </>
        )}
      </main>
    </div>
  );
}
