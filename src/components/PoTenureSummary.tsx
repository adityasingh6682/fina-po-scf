import { cn } from "@/lib/utils";
import { formatSar, type TenureSummary } from "./po-repayment-plan";

/** The cost breakdown shared by the Repayment Plan step and the final review. */
export function PoTenureSummary({
  summary,
  className,
}: {
  summary: TenureSummary;
  className?: string;
}) {
  const rows: { label: string; amount: number; tone?: "strong" | "brand"; rule?: boolean }[] = [
    { label: "Order Amount", amount: summary.orderAmount },
    { label: "VAT (15%)", amount: summary.vat },
    { label: "Subtotal", amount: summary.subtotal, tone: "strong" },
    { label: "Total Repayable by Customer", amount: summary.totalRepayable, rule: true },
    { label: "Extended Credit Cost (Incl. all taxes)", amount: summary.creditCost },
    { label: "Net Payout to Supplier", amount: summary.netPayout, tone: "brand", rule: true },
  ];
  return (
    <dl className={cn("space-y-2.5 text-[14px]", className)}>
      {rows.map((row) => (
        <div
          key={row.label}
          className={cn(
            "flex items-baseline justify-between gap-4",
            row.rule && "border-t border-border pt-2.5",
            row.tone && "font-semibold",
            row.tone === "brand" && "text-brand",
          )}
        >
          <dt className={cn("min-w-0", !row.tone && "text-muted-foreground")}>{row.label}</dt>
          <dd className="shrink-0 whitespace-nowrap text-right tabular-nums">
            {formatSar(row.amount)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
