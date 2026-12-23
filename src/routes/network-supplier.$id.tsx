import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Phone } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { FinaButton } from "@/components/FinaButton";
import { SupplierAvatar, VerifiedBadge, useShareRequirement } from "@/components/NetworkBits";
import { categoryName, findNetworkSupplier } from "@/lib/fina-network";

export const Route = createFileRoute("/network-supplier/$id")({
  head: ({ params }) => {
    const supplier = findNetworkSupplier(params.id);
    const title = supplier ? `${supplier.name} — FINA Network` : "Supplier — FINA Network";
    const description = supplier
      ? `${supplier.name}, a FINA Verified ${categoryName(supplier.category)} supplier in ${supplier.city}. Request a quote or call them directly.`
      : "FINA Verified supplier profile.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: NetworkSupplierPage,
});

const SECONDARY_LINK =
  "inline-flex h-[40px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-brand bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-accent";

function NetworkSupplierPage() {
  const { id } = Route.useParams();
  const supplier = findNetworkSupplier(id);
  const share = useShareRequirement();

  if (!supplier) {
    return (
      <PageShell>
        <div className="mx-auto mt-16 max-w-md text-center">
          <h1 className="text-xl font-bold">Supplier not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">This supplier is no longer listed on the FINA Network.</p>
          <Link to="/fina-network" className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">
            Back to FINA Network
          </Link>
        </div>
      </PageShell>
    );
  }

  const actions = (
    <div className="grid grid-cols-2 gap-3">
      <a href={`tel:${supplier.phone}`} className={SECONDARY_LINK}>
        <Phone className="h-4 w-4" /> Contact Supplier
      </a>
      <FinaButton fullWidth onClick={() => share.start(supplier.id)}>
        Request Quote
      </FinaButton>
    </div>
  );

  return (
    <PageShell pinnedBottom actionBar={actions}>
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-sm">
        <Link to="/fina-network" aria-label="Back to FINA Network" className="-ml-1 p-1 text-foreground md:hidden">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <Link to="/fina-network" className="text-muted-foreground hover:text-foreground">
          FINA Network
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="truncate font-medium">{supplier.name}</span>
      </nav>

      <section className="glass-card mx-auto max-w-[1100px] rounded-2xl p-4 sm:p-6">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border-b border-border pb-5">
          <SupplierAvatar initials={supplier.initials} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="text-xl font-bold md:text-2xl">{supplier.name}</h1>
              <VerifiedBadge />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {categoryName(supplier.category)} · {supplier.city}, Saudi Arabia
            </p>
          </div>
        </div>

        <p className="mt-5 rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm text-foreground">
          <span className="font-semibold">Pre-verified on FINA</span> — request a quote through FINA or call the
          supplier directly.
        </p>

        <dl className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[2fr_1.2fr_1fr]">
          {[
            { label: "Location", value: supplier.address },
            { label: "Phone Number", value: supplier.displayPhone },
            { label: "Category", value: categoryName(supplier.category) },
          ].map((row) => (
            <div key={row.label} className="rounded-xl border border-border bg-secondary/60 px-4 py-3">
              <dt className="text-xs text-muted-foreground">{row.label}</dt>
              <dd className="mt-1 text-sm font-semibold text-foreground">{row.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 hidden grid-cols-[2fr_1fr] gap-3 border-t border-border pt-5 md:grid">
          <FinaButton size="lg" fullWidth onClick={() => share.start(supplier.id)}>
            Request Quote
          </FinaButton>
          <a href={`tel:${supplier.phone}`} className={`${SECONDARY_LINK} h-[50px]`}>
            <Phone className="h-4 w-4" /> Contact Supplier
          </a>
        </div>
      </section>

      {share.dialog}
    </PageShell>
  );
}
