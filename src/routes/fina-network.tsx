import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  Coffee,
  Factory,
  LayoutGrid,
  MapPin,
  PackageSearch,
  Pencil,
  Phone,
  Plus,
  Search,
  SearchX,
  Store,
} from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { FinaButton } from "@/components/FinaButton";
import { SupplierViewSwitcher } from "@/components/OrderViewSwitcher";
import { SupplierAvatar, VerifiedBadge, useShareRequirement } from "@/components/NetworkBits";
import { useUserMode } from "@/hooks/useUserMode";
import {
  NETWORK_CATEGORIES,
  categoryCount,
  categoryName,
  filterNetworkSuppliers,
  findNetworkSupplier,
  networkCities,
  type NetworkCategoryFilter,
} from "@/lib/fina-network";
import {
  itemSummary,
  readRequirements,
  requirementStatus,
  requirementType,
  type Requirement,
} from "@/lib/requirements";
import { formatDate, formatDateTime } from "@/lib/format-date";

type NetworkSearch = { tab?: "requests"; q?: string; city?: string; cat?: NetworkCategoryFilter };
const CATEGORY_IDS: NetworkCategoryFilter[] = ["food", "retail", "manufacturing", "all"];
const DESCRIPTION =
  "Find verified suppliers you can pay using your FINA credit, or share your purchasing requirements and let FINA source them.";

export const Route = createFileRoute("/fina-network")({
  head: () => ({
    meta: [
      { title: "FINA Network — Fina" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "FINA Network — Fina" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): NetworkSearch => {
    const out: NetworkSearch = {};
    if (search["tab"] === "requests") out.tab = "requests";
    const q = search["q"];
    if (typeof q === "string" && q) out.q = q;
    const city = search["city"];
    if (typeof city === "string" && city) out.city = city;
    const cat = CATEGORY_IDS.find((c) => c === search["cat"]);
    if (cat) out.cat = cat;
    return out;
  },
  component: FinaNetworkPage,
});

const CATEGORY_ICONS: Record<NetworkCategoryFilter, typeof Coffee> = {
  food: Coffee,
  retail: Store,
  manufacturing: Factory,
  all: LayoutGrid,
};

function FinaNetworkPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [isNewUser] = useUserMode();
  const share = useShareRequirement();

  const [requests, setRequests] = useState<Requirement[]>([]);
  useEffect(() => setRequests(readRequirements(!isNewUser)), [isNewUser]);

  const tab = search.tab === "requests" ? "requests" : "explore";
  const q = search.q ?? "";
  const city = search.city ?? "";
  const cat = search.cat ?? null;
  const listing = !!(q || city || cat);
  const results = filterNetworkSuppliers({ q, city, category: cat });

  const setFilter = (next: Partial<Pick<NetworkSearch, "q" | "city" | "cat">>) => {
    const merged = { q, city, cat: cat ?? undefined, ...next };
    const out: NetworkSearch = {};
    if (merged.q) out.q = merged.q;
    if (merged.city) out.city = merged.city;
    if (merged.cat) out.cat = merged.cat;
    navigate({ to: ".", search: out, replace: true });
  };

  return (
    <PageShell>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3 pb-2 md:mb-4 md:border-b md:border-border md:pb-4">
        <div className="min-w-0">
          <SupplierViewSwitcher active="network" title="FINA Network" />
          <p className="mt-1 hidden max-w-2xl text-sm text-muted-foreground md:block">
            Find verified suppliers you can pay using your FINA credit, or share your purchasing requirements.
          </p>
        </div>
        <div className="flex w-full items-center gap-3 md:w-auto">
          <CreditPill isNewUser={isNewUser} />
          <FinaButton size="md" className="min-w-0 flex-1 md:flex-none" onClick={() => share.start()}>
            <Plus className="h-4 w-4" /> Share Requirement
          </FinaButton>
        </div>
      </div>

      {/* In-page tabs */}
      <div className="mb-4 border-b border-border">
        <div className="-mx-4 flex overflow-x-auto px-4 md:mx-0 md:px-0" role="tablist" aria-label="FINA Network">
          {(
            [
              { key: "explore", label: "Explore Suppliers" },
              { key: "requests", label: "My Requests" },
            ] as const
          ).map((t) => {
            const active = tab === t.key;
            return (
              <Link
                key={t.key}
                to="/fina-network"
                search={t.key === "requests" ? { tab: "requests" } : {}}
                role="tab"
                aria-selected={active}
                className={`relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap px-3 pb-3 pt-2 text-sm transition md:flex-1 md:px-2 ${
                  active ? "font-bold text-foreground" : "font-medium text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
                {t.key === "requests" && (
                  <span
                    className={`rounded-full px-1.5 text-xs font-semibold tabular-nums ${
                      active ? "bg-brand text-primary-foreground" : "bg-foreground/10 text-foreground/70"
                    }`}
                  >
                    {requests.length}
                  </span>
                )}
                {active && <span className="absolute inset-x-3 -bottom-px h-0.5 bg-brand md:inset-x-0" />}
              </Link>
            );
          })}
        </div>
      </div>

      {tab === "explore" ? (
        <>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70" />
              <input
                value={q}
                onChange={(e) => setFilter({ q: e.target.value })}
                aria-label="Search suppliers"
                placeholder="Search suppliers by name, city, or category..."
                className="h-[42px] w-full rounded-lg border border-input bg-card pl-11 pr-4 text-sm outline-none placeholder:text-muted-foreground/70 focus:border-[#D4FA7C]"
              />
            </div>
            <select
              value={city}
              onChange={(e) => setFilter({ city: e.target.value })}
              aria-label="City"
              className="h-[42px] w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-[#D4FA7C]"
            >
              <option value="">All cities</option>
              {networkCities().map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {listing ? (
            <>
              <div className="mb-4 flex items-center gap-3">
                <div className="-mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
                  {(["all", "food", "retail", "manufacturing"] as const).map((id) => {
                    const active = (cat ?? "all") === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFilter({ cat: id })}
                        className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {categoryName(id)}
                        <span
                          className={`rounded-full px-1.5 text-xs font-semibold ${
                            active ? "bg-primary-foreground/20" : "bg-muted text-foreground/70"
                          }`}
                        >
                          {categoryCount(id)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <Link to="/fina-network" className="shrink-0 text-sm font-semibold text-brand hover:underline">
                  Reset
                </Link>
              </div>

              {results.length > 0 ? (
                <>
                  <p className="mb-3 text-sm font-semibold">
                    {results.length} verified supplier{results.length === 1 ? "" : "s"}
                  </p>
                  <ul className="space-y-3">
                    {results.map((s) => (
                      <li key={s.id}>
                        <Link
                          to="/network-supplier/$id"
                          params={{ id: s.id }}
                          className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 rounded-xl border border-border bg-card p-4 transition hover:border-brand/40 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"
                        >
                          <SupplierAvatar initials={s.initials} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[15px] font-semibold text-foreground">{s.name}</span>
                              <VerifiedBadge />
                              <span className="rounded-full bg-foreground/5 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                {categoryName(s.category)}
                              </span>
                            </div>
                            <p className="mt-2 flex items-start gap-2 text-[13px] text-muted-foreground">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {s.address}
                            </p>
                            <p className="mt-1 flex items-center gap-2 text-[13px] text-muted-foreground">
                              <Phone className="h-3.5 w-3.5 shrink-0" /> {s.displayPhone}
                            </p>
                          </div>
                          <span className="col-span-2 inline-flex items-center gap-1 text-sm font-semibold text-brand sm:col-span-1">
                            View supplier <ChevronRight className="h-4 w-4" />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-foreground/5 text-muted-foreground">
                    <SearchX className="h-6 w-6" />
                  </span>
                  <h2 className="mt-4 text-[18px] font-semibold">No suppliers match your search</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                    Tell us what you need to buy and the FINA team will find a verified supplier for you.
                  </p>
                  <FinaButton className="mt-5" onClick={() => share.start()}>
                    Share Requirement with FINA
                  </FinaButton>
                </div>
              )}
            </>
          ) : (
            <>
              <section className="grid grid-cols-1 items-center gap-4 rounded-2xl bg-linear-to-br from-[#1E3311] to-[#2F4D16] p-5 text-white sm:grid-cols-[minmax(0,1fr)_auto] sm:p-6 dark:border dark:border-white/10">
                <div className="flex min-w-0 items-start gap-4">
                  <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 sm:grid">
                    <PackageSearch className="h-5 w-5 text-[#D4FA7C]" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[18px] font-semibold leading-snug">
                      Looking for specific items? Let FINA find the supplier.
                    </h2>
                    <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-white/80">
                      Upload a quotation or enter your SKU list and desired price — our team will source verified
                      suppliers and contact you with options.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => share.start()}
                  className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-white px-5 text-sm font-semibold text-[#1E3311] transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Share Requirements <ArrowRight className="h-4 w-4" />
                </button>
              </section>

              <h2 className="mt-6 text-base font-semibold">Find Suppliers by Category</h2>
              <p className="mt-1 text-sm text-muted-foreground">Use your credit to pay approved suppliers.</p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {NETWORK_CATEGORIES.map((c) => {
                  const Icon = CATEGORY_ICONS[c.id];
                  return (
                    <Link
                      key={c.id}
                      to="/fina-network"
                      search={{ cat: c.id }}
                      className="group rounded-xl border border-border bg-card p-5 transition hover:border-brand/40"
                    >
                      <div className="flex items-start justify-between">
                        <span className="grid h-11 w-11 place-items-center rounded-lg bg-[#D4FA7C]/40 text-brand dark:bg-[#D4FA7C]/15">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground/70">
                          {categoryCount(c.id)}
                        </span>
                      </div>
                      <h3 className="mt-4 text-[16px] font-semibold">{c.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{c.sub}</p>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </>
      ) : (
        <RequestsList requests={requests} onShare={() => share.start()} />
      )}

      {share.dialog}
    </PageShell>
  );
}

function CreditPill({ isNewUser }: { isNewUser: boolean }) {
  return (
    <span className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-4 text-sm">
      <span className="h-2 w-2 rounded-full bg-success" />
      <span className="hidden text-muted-foreground sm:inline">Available:</span>
      <span className="font-semibold tabular-nums">{isNewUser ? "SAR 50,000" : "SAR 2,030,000"}</span>
    </span>
  );
}

function RequestsList({ requests, onShare }: { requests: Requirement[]; onShare: () => void }) {
  if (requests.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-foreground/5 text-muted-foreground">
          <PackageSearch className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-[18px] font-semibold">No requests yet</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Share what you need to buy and the FINA team will follow up with supplier options and pricing.
        </p>
        <FinaButton className="mt-5" onClick={onShare}>
          <Plus className="h-4 w-4" /> Share Requirement
        </FinaButton>
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {requests.map((r) => {
        const supplier = findNetworkSupplier(r.supplierId);
        const status = requirementStatus(r);
        return (
          <li
            key={r.id}
            className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-card p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
          >
            <Link to="/requirement/$id" params={{ id: r.id }} className="group flex min-w-0 items-start gap-4">
              {supplier ? (
                <SupplierAvatar initials={supplier.initials} />
              ) : (
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-foreground/5 text-muted-foreground">
                  <PackageSearch className="h-5 w-5" />
                </span>
              )}
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold text-foreground group-hover:underline">
                    {r.title || "Purchasing requirement"}
                  </span>
                  <span className="rounded-md bg-foreground/5 px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground/80">
                    {r.ref}
                  </span>
                </span>
                <span className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="w-fit rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">
                    {requirementType(r)}
                    {supplier ? ` · ${supplier.name}` : ""}
                  </span>
                  <span
                    className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      status === "Resubmitted"
                        ? "bg-tile-teal text-tile-teal-fg"
                        : "bg-tile-amber text-tile-amber-fg"
                    }`}
                  >
                    {status}
                  </span>
                </span>
                <span className="mt-2 block text-sm text-foreground/90">{itemSummary(r.items)}</span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  Submitted {formatDateTime(r.createdAt)}
                  {r.updatedAt ? ` · Updated ${formatDateTime(r.updatedAt)}` : ""}
                  {r.expectedDeliveryDate ? ` · Expected by ${formatDate(r.expectedDeliveryDate)}` : ""}
                </span>
              </span>
            </Link>
            <Link
              to="/share-requirement"
              search={{ edit: r.id }}
              className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-brand bg-card px-5 text-sm font-semibold text-foreground transition hover:bg-accent"
            >
              <Pencil className="h-4 w-4" /> Edit &amp; Resubmit
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
