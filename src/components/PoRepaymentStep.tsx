import { cn } from "@/lib/utils";
import { RadioDot } from "@/components/RadioDot";
import { PoTenureSummary } from "@/components/PoTenureSummary";
import {
  TENOR_OPTIONS,
  computeTenureSummary,
  type RepaymentPlan,
  type RepaymentTenor,
} from "./po-repayment-plan";
import type { PoLineItem } from "./po-order-details";

const MODE_OPTIONS: { value: RepaymentPlan["paymentMode"]; label: string; desc: string }[] = [
  {
    value: "before",
    label: "Pay Before Delivery",
    desc: "The supplier is paid before delivery once the invoice is uploaded and payment is authorized.",
  },
  {
    value: "after",
    label: "Pay After Delivery",
    desc: "The supplier will be paid after proof of delivery is confirmed.",
  },
];

type Props = {
  items: PoLineItem[];
  pricesIncludeVat?: boolean;
  value: RepaymentPlan;
  onChange: (value: RepaymentPlan) => void;
};

const OPTION =
  "flex items-start gap-3 rounded-xl border p-3.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand/25";
const optionState = (selected: boolean) =>
  selected ? "border-brand bg-brand/5" : "border-border bg-card hover:border-brand/40";

export function PoRepaymentStep({ items, pricesIncludeVat, value, onChange }: Props) {
  const summary = computeTenureSummary(items, value.tenor, pricesIncludeVat);

  return (
    <div className="glass-card divide-y divide-border rounded-2xl px-4 sm:px-6">
      <section className="py-5 sm:py-6">
        <h3 className="text-[16px] font-semibold text-foreground">Repayment Tenor</h3>
        <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">
          Choose the duration over which the financed amount will be repaid.
        </p>
        <div
          className="mt-4 grid grid-cols-3 gap-2.5"
          role="radiogroup"
          aria-label="Repayment tenor"
        >
          {TENOR_OPTIONS.map((t: RepaymentTenor) => {
            const selected = t === value.tenor;
            return (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange({ ...value, tenor: t })}
                className={cn(
                  OPTION,
                  "flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3",
                  optionState(selected),
                )}
              >
                <RadioDot checked={selected} />
                <span className="whitespace-nowrap text-[15px] font-semibold text-foreground">
                  {t} Days
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="py-5 sm:py-6">
        <h3 className="text-[16px] font-semibold text-foreground">Payment Mode</h3>
        <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">
          Select the payment method based on your supplier's agreed preference.
        </p>
        <div
          className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          role="radiogroup"
          aria-label="Payment mode"
        >
          {MODE_OPTIONS.map((mode) => {
            const selected = mode.value === value.paymentMode;
            return (
              <button
                key={mode.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange({ ...value, paymentMode: mode.value })}
                className={cn(OPTION, optionState(selected))}
              >
                <RadioDot checked={selected} className="mt-0.5" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-foreground">
                    {mode.label}
                  </span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">
                    {mode.desc}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="py-5 sm:py-6" aria-live="polite">
        <h3 className="text-[16px] font-semibold text-foreground">Tenure Summary</h3>
        <PoTenureSummary summary={summary} className="mt-3" />
      </section>
    </div>
  );
}
