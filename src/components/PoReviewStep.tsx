import type { ReactNode } from "react";
import { Pencil } from "lucide-react";
import type { DeliveryDetails } from "./PoDeliveryStep";
import { lineTotal, type PoOrderDetails } from "./po-order-details";
import { computeTenureSummary, formatSar, type RepaymentPlan } from "./po-repayment-plan";
import { PoTenureSummary } from "./PoTenureSummary";
import { formatDate } from "@/lib/format-date";
import type { SelectedSupplier } from "@/lib/po-supplier";

/** Which flow step owns each review section, for the section's Edit shortcut. */
export type PoReviewSection = "supplier" | "order" | "delivery" | "repayment";

type Props = {
  supplier: SelectedSupplier | null;
  delivery: DeliveryDetails;
  order: PoOrderDetails;
  repayment: RepaymentPlan;
  /** Jump back to the step that owns a section. */
  onEdit?: (section: PoReviewSection) => void;
};

/** Table cells drop the currency; their column header carries it. */
const amount = (n: number) => formatSar(n).replace("SAR ", "");

function Detail({
  label,
  value,
  className,
}: {
  label: string;
  value?: string;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className ?? ""}`}>
      <dt className="text-[12px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-[14px] leading-relaxed text-foreground">
        {value?.trim() || "—"}
      </dd>
    </div>
  );
}

function Section({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="py-5 first:pt-0 last:pb-0 @min-[580px]:grid @min-[580px]:grid-cols-[152px_minmax(0,1fr)] @min-[580px]:gap-x-6 @min-[580px]:py-6">
      <div className="flex min-h-9 items-center justify-between gap-3 @min-[580px]:block">
        <h3 className="text-[16px] font-semibold text-foreground @min-[580px]:text-[15px] @min-[580px]:leading-snug">
          {title}
        </h3>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${title.toLowerCase()}`}
            className="-mr-2.5 inline-flex h-9 flex-none items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-brand outline-none transition-colors hover:bg-brand/10 focus-visible:bg-brand/10 @min-[580px]:-ml-2.5 @min-[580px]:mr-0 @min-[580px]:mt-1"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit
          </button>
        )}
      </div>
      <div className="mt-3 min-w-0 @min-[580px]:mt-0">{children}</div>
    </section>
  );
}

export function PoReviewStep({ supplier, delivery, order, repayment, onEdit }: Props) {
  const summary = computeTenureSummary(order.items, repayment.tenor, order.pricesIncludeVat);
  const edit = (section: PoReviewSection) => (onEdit ? () => onEdit(section) : undefined);
  const itemCount = order.items.length;

  return (
    <div className="@container">
      {/*
        The order at a glance: who, on what terms, then what it costs. A card on phones; with
        more room it becomes the header of the review, on one line, instead of a card in a card.
      */}
      <div className="mb-5 rounded-xl border border-border bg-secondary/60 p-4 sm:-mx-6 sm:-mt-6 sm:mb-6 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:rounded-b-none sm:rounded-t-2xl sm:border-0 sm:border-b sm:px-6 sm:py-5">
        <div className="min-w-0">
          <p className="break-words text-[15px] font-semibold leading-snug text-foreground sm:text-[17px]">
            {supplier?.company?.trim() || "—"}
          </p>
          <p className="mt-1 hidden text-[13px] text-muted-foreground sm:block">
            {itemCount} {itemCount === 1 ? "item" : "items"} · {repayment.tenor}-day tenor ·{" "}
            {repayment.paymentMode === "before" ? "Pay before delivery" : "Pay after delivery"}
          </p>
          <dl className="mt-3.5 grid grid-cols-[2fr_3fr_4fr] gap-x-3 sm:hidden">
            {[
              { label: "Items", value: String(itemCount) },
              { label: "Tenor", value: `${repayment.tenor} Days` },
              {
                label: "Payment",
                value: repayment.paymentMode === "before" ? "Before Delivery" : "After Delivery",
              },
            ].map((fact) => (
              <div key={fact.label} className="min-w-0">
                <dt className="text-[12px] text-muted-foreground">{fact.label}</dt>
                <dd className="mt-0.5 text-[13px] font-medium text-foreground">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mt-4 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 border-t border-border pt-3.5 sm:mt-0 sm:block sm:flex-none sm:border-0 sm:pt-0 sm:text-right">
          <p className="text-[13px] text-muted-foreground sm:text-[12px]">Total Repayable</p>
          <p className="whitespace-nowrap text-[17px] font-semibold leading-tight tabular-nums text-brand sm:mt-1 sm:text-[20px]">
            {formatSar(summary.totalRepayable)}
          </p>
        </div>
      </div>

      <div className="divide-y divide-border">
        <Section title="Supplier Details" onEdit={edit("supplier")}>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-3">
            <Detail label="Company" value={supplier?.company} className="col-span-2" />
            <Detail label="CR Number" value={supplier?.cr} className="col-span-2 sm:col-span-1" />
            <Detail label="Order recipient" value={supplier?.contact || "Not named"} />
            <Detail label="Mobile Number" value={supplier?.phone} />
          </dl>
        </Section>

        <Section title="Order Details" onEdit={edit("order")}>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-3">
            <Detail label="PO Reference Number" value={order.reference} />
            <Detail label="PO Date" value={order.date ? formatDate(order.date) : ""} />
            <Detail label="Bill To" value="SILQ" className="col-span-2 sm:col-span-1" />
          </dl>

          <h4 className="mb-2 mt-5 text-[13px] font-medium text-muted-foreground">
            Order Items ({itemCount}) · Prices {order.pricesIncludeVat ? "include" : "exclude"} VAT
          </h4>
          <div className="hidden overflow-hidden rounded-lg border border-border sm:block">
            <table className="w-full table-fixed text-[13px]">
              <thead className="bg-secondary text-muted-foreground">
                <tr>
                  <th className="w-[16%] px-3 py-2.5 text-left font-medium">SKU</th>
                  <th className="w-[28%] px-3 py-2.5 text-left font-medium">Product</th>
                  <th className="w-[18%] px-3 py-2.5 text-right font-medium">Unit Price (SAR)</th>
                  <th className="w-[18%] px-3 py-2.5 text-right font-medium">Qty</th>
                  <th className="w-[20%] px-3 py-2.5 text-right font-medium">Line Total (SAR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="break-words px-3 py-3 text-muted-foreground">
                      {item.sku || "—"}
                    </td>
                    <td className="break-words px-3 py-3">{item.product || "—"}</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {amount(Number(item.unit) || 0)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {item.qty || "—"} <span className="text-muted-foreground">{item.uom}</span>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">
                      {amount(lineTotal(item))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-border border-t border-border sm:hidden">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 py-3 text-[13px]">
                <div className="min-w-0">
                  <p className="break-words text-[14px] font-medium text-foreground">
                    {item.product || "—"}
                  </p>
                  <p className="mt-0.5 break-words text-muted-foreground">
                    {item.sku || "—"} · {item.qty || "—"} {item.uom} ×{" "}
                    {formatSar(Number(item.unit) || 0)}
                  </p>
                </div>
                <p className="flex-none whitespace-nowrap font-semibold tabular-nums text-foreground">
                  {formatSar(lineTotal(item))}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Deliver To (Customer)" onEdit={edit("delivery")}>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-3">
            <Detail label="Address" value={delivery.address} className="col-span-2" />
            <Detail label="City" value={delivery.city} />
            <Detail label="Delivery date" value={delivery.date ? formatDate(delivery.date) : ""} />
            {delivery.lat != null && delivery.lng != null && (
              <Detail
                label="Pinned location"
                value={`${delivery.lat.toFixed(6)}, ${delivery.lng.toFixed(6)}`}
                className="col-span-2"
              />
            )}
          </dl>
        </Section>

        <Section title="Repayment Plan" onEdit={edit("repayment")}>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-3">
            <Detail label="Repayment Tenor" value={`${repayment.tenor} Days`} />
            <Detail
              label="Payment Mode"
              value={
                repayment.paymentMode === "before" ? "Pay Before Delivery" : "Pay After Delivery"
              }
            />
          </dl>
          <h4 className="mb-2.5 mt-5 text-[13px] font-medium text-muted-foreground">
            Tenure Summary
          </h4>
          <PoTenureSummary summary={summary} />
        </Section>
      </div>
    </div>
  );
}
