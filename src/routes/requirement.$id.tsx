import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, Paperclip, Pencil } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { priceLabel } from "@/components/RequirementItems";
import { findNetworkSupplier } from "@/lib/fina-network";
import { findRequirement, requirementStatus, requirementType, type Requirement } from "@/lib/requirements";
import { findAddress, readSavedAddresses, type SavedAddress } from "@/lib/saved-addresses";
import { formatDate, formatDateTime } from "@/lib/format-date";

export const Route = createFileRoute("/requirement/$id")({
  head: () => ({
    meta: [
      { title: "Request status — FINA Network" },
      { name: "description", content: "Track a purchasing requirement shared with the FINA team and see what happens next." },
      { property: "og:title", content: "Request status — FINA Network" },
      { property: "og:description", content: "Track a purchasing requirement shared with the FINA team and see what happens next." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RequirementPage,
});

const LINK_BTN =
  "inline-flex h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 text-sm font-semibold transition-colors";

function RequirementPage() {
  const { id } = Route.useParams();
  const [state, setState] = useState<{ request: Requirement | null; addresses: SavedAddress[] } | null>(null);
  useEffect(() => {
    setState({ request: findRequirement(id) ?? null, addresses: readSavedAddresses() });
  }, [id]);

  const request = state?.request;

  if (state && !request) {
    return (
      <PageShell>
        <div className="mx-auto mt-16 max-w-md text-center">
          <h1 className="text-xl font-bold">Request not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">We couldn't find this request in your list.</p>
          <Link to="/fina-network" search={{ tab: "requests" }} className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">
            Back to My Requests
          </Link>
        </div>
      </PageShell>
    );
  }

  const supplier = findNetworkSupplier(request?.supplierId);
  const address = request ? findAddress(state?.addresses ?? [], request.addressId) : undefined;
  const resubmitted = request ? requirementStatus(request) === "Resubmitted" : false;

  const steps = [
    {
      state: "done" as const,
      title: resubmitted ? "Request resubmitted" : "Request submitted",
      body: request ? formatDateTime(request.updatedAt ?? request.createdAt) : "",
    },
    {
      state: "current" as const,
      title: "FINA team sourcing & review",
      body: supplier
        ? `Our team is reviewing your items with ${supplier.name} and confirming availability.`
        : "Our team is matching your items with verified suppliers and confirming availability.",
    },
    {
      state: "todo" as const,
      title: "Direct follow-up with pricing",
      body: "We'll reach out directly with the best options. Once you agree on pricing, you can create an order in FINA.",
    },
  ];

  return (
    <PageShell>
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-sm">
        <Link to="/fina-network" search={{ tab: "requests" }} aria-label="Back to My Requests" className="-ml-1 p-1 text-foreground md:hidden">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <Link to="/fina-network" search={{ tab: "requests" }} className="text-muted-foreground hover:text-foreground">
          My Requests
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium">{request?.ref ?? "…"}</span>
      </nav>

      {request && (
        <section className="glass-card mx-auto max-w-[1100px] rounded-2xl p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-brand/30 bg-brand/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
              {requirementType(request)}
              {supplier ? ` · ${supplier.name}` : ""}
            </span>
            <span className="rounded-md bg-foreground/5 px-2 py-0.5 font-mono text-xs font-semibold" data-testid="request-ref">
              {request.ref}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                resubmitted ? "bg-tile-teal text-tile-teal-fg" : "bg-tile-amber text-tile-amber-fg"
              }`}
            >
              {requirementStatus(request)}
            </span>
          </div>
          <h1 className="mt-3 text-xl font-bold md:text-2xl">
            {resubmitted ? "Request resubmitted" : "Request submitted"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Our team has received your requirements and will contact you directly with supplier options and pricing.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 border-t border-border pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div>
              <h2 className="text-base font-semibold">What happens next</h2>
              <ol className="mt-4">
                {steps.map((s, i) => (
                  <li key={s.title} className="grid grid-cols-[24px_minmax(0,1fr)] gap-x-4">
                    <div className="flex flex-col items-center">
                      {s.state === "done" ? (
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-success text-success-foreground">
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </span>
                      ) : s.state === "current" ? (
                        <span className="grid h-6 w-6 place-items-center rounded-full border-2 border-tile-amber">
                          <span className="h-2 w-2 rounded-full bg-tile-amber" />
                        </span>
                      ) : (
                        <span className="grid h-6 w-6 place-items-center rounded-full border border-border text-xs font-semibold text-muted-foreground">
                          {i + 1}
                        </span>
                      )}
                      {i < steps.length - 1 && (
                        <span className={`w-px flex-1 ${s.state === "done" ? "bg-success" : "bg-border"}`} />
                      )}
                    </div>
                    <div className={i < steps.length - 1 ? "pb-6" : ""}>
                      <p className={`text-[15px] font-semibold ${s.state === "todo" ? "text-muted-foreground" : ""}`}>
                        {s.title}
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl border border-border bg-secondary/60 p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Request summary</h2>
              <dl className="mt-2 divide-y divide-border text-sm">
                <SummaryRow label="Title" value={request.title || "—"} />
                <SummaryRow
                  label="Requested Supplier"
                  value={supplier ? `${supplier.name} (${supplier.city})` : "Open — FINA will source"}
                />
                <SummaryRow
                  label="Expected Delivery"
                  value={request.expectedDeliveryDate ? formatDate(request.expectedDeliveryDate) : "Flexible"}
                />
                {request.items.map((item, i) => (
                  <SummaryRow
                    key={item.id}
                    label={`Item ${i + 1}`}
                    value={`${item.sku} (${item.qty} ${item.uom})`}
                    sub={priceLabel(item)}
                  />
                ))}
                <SummaryRow
                  label="Delivery"
                  value={address?.label ?? "Not provided"}
                  {...(address ? { sub: `${address.street}, ${address.city}` } : {})}
                />
                {request.docName && (
                  <SummaryRow
                    label="Quotation"
                    value={
                      <span className="inline-flex items-center gap-1.5">
                        <Paperclip className="h-3.5 w-3.5 shrink-0" /> {request.docName}
                      </span>
                    }
                  />
                )}
                {request.notes && <SummaryRow label="Notes" value={request.notes} />}
              </dl>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-border pt-5 md:flex-row md:items-center md:justify-between">
            <Link
              to="/share-requirement"
              search={{ edit: request.id }}
              className={`${LINK_BTN} border border-brand bg-card text-foreground hover:bg-accent`}
            >
              <Pencil className="h-4 w-4" /> Edit &amp; Resubmit
            </Link>
            <div className="flex flex-col gap-3 md:flex-row">
              <Link to="/fina-network" className={`${LINK_BTN} border border-border bg-secondary text-foreground hover:bg-accent`}>
                Explore Suppliers
              </Link>
              <Link
                to="/fina-network"
                search={{ tab: "requests" }}
                className={`${LINK_BTN} bg-primary text-primary-foreground hover:bg-primary/90`}
              >
                View My Requests
              </Link>
            </div>
          </div>
        </section>
      )}
    </PageShell>
  );
}

function SummaryRow({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">
        <span className="block break-words font-semibold text-foreground">{value}</span>
        {sub && <span className="mt-0.5 block text-xs text-muted-foreground">{sub}</span>}
      </dd>
    </div>
  );
}
