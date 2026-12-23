import { useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { FinaButton } from "@/components/FinaButton";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import {
  emptyRequirementItem,
  itemRange,
  type RequirementErrors,
  type RequirementItem,
} from "@/lib/requirements";

const ITEM_INPUT =
  "mt-2 h-10 w-full min-w-0 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/70 focus:border-brand focus-visible:ring-2 focus-visible:ring-brand/25";

export const sar = (amount: number) =>
  `SAR ${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function priceLabel(item: RequirementItem): string {
  const lo = item.priceMin.trim();
  const hi = item.priceMax.trim();
  if (lo && hi) return `Desired SAR ${lo} – ${hi} / unit`;
  if (lo) return `Desired SAR ${lo} / unit`;
  if (hi) return `Up to SAR ${hi} / unit`;
  return "Open to supplier pricing";
}

type FieldKey = "sku" | "qty" | "uom" | "priceMin" | "priceMax";
const FIELDS: { key: FieldKey; label: string; required?: boolean; optional?: boolean; wide?: boolean; number?: boolean; placeholder?: string }[] = [
  { key: "sku", label: "SKU / Product Name", required: true, wide: true, placeholder: "e.g. Dell Latitude 5540 Laptop" },
  { key: "qty", label: "Quantity", required: true, number: true },
  { key: "uom", label: "UOM", placeholder: "e.g. pcs" },
  { key: "priceMin", label: "Desired Unit Price / Min (SAR)", optional: true, number: true },
  { key: "priceMax", label: "Max Unit Price (SAR)", optional: true, number: true },
];

/**
 * Editable requirement line items, in the same expandable layout as the
 * Create PO Order Details step.
 */
export function RequirementItems({
  items,
  onChange,
  errors,
  revealErrors,
}: {
  items: RequirementItem[];
  onChange: (items: RequirementItem[]) => void;
  errors: RequirementErrors;
  revealErrors: boolean;
}) {
  const [expanded, setExpanded] = useState<string[]>(() => items.filter((i) => !i.sku.trim()).map((i) => i.id));
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const touch = (k: string) => setTouched((t) => (t.has(k) ? t : new Set(t).add(k)));
  const shown = (k: string) => revealErrors || touched.has(k);

  const update = (id: string, key: FieldKey, text: string) =>
    onChange(items.map((item) => (item.id === id ? { ...item, [key]: text } : item)));
  const remove = (id: string) => {
    onChange(items.filter((row) => row.id !== id));
    setExpanded((current) => current.filter((row) => row !== id));
  };
  const toggle = (id: string) =>
    setExpanded((current) => (current.includes(id) ? current.filter((row) => row !== id) : [...current, id]));
  const add = () => {
    const item = emptyRequirementItem(crypto.randomUUID());
    onChange([...items, item]);
    setExpanded((current) => [...current, item.id]);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-foreground">
          Line items <span className="ml-1 text-sm font-normal text-muted-foreground">({items.length})</span>
        </h3>
        <FinaButton variant="secondary" size="sm" onClick={add}>
          <Plus className="h-4 w-4" /> Add item
        </FinaButton>
      </div>

      <Accordion type="multiple" value={expanded} onValueChange={setExpanded} className="mt-4 border-t border-border">
        {items.map((item, index) => {
          const itemErrors = errors.itemErrors[item.id];
          const open = expanded.includes(item.id);
          const range = itemRange(item);
          return (
            <AccordionItem key={item.id} value={item.id} className="border-border">
              <div className="relative flex items-start">
                <AccordionTrigger
                  aria-label={`Item ${index + 1}: ${item.sku || "New item"}`}
                  className="min-h-[92px] items-start gap-3 py-4 pr-10 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 [&>svg]:hidden"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-[15px] font-semibold text-foreground">
                      {item.sku || `New item ${index + 1}`}
                    </span>
                    {itemErrors && !open && (
                      <span className="mt-1.5 block text-xs font-medium text-destructive">
                        Missing details — expand to complete
                      </span>
                    )}
                    <span className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <span className="text-xs font-normal text-muted-foreground">
                        {item.qty || "0"} {item.uom} · {priceLabel(item)}
                      </span>
                      {range && (
                        <span className="text-sm font-semibold tabular-nums text-foreground">
                          {range.min === range.max ? sar(range.min) : `${sar(range.min)} – ${sar(range.max)}`}
                        </span>
                      )}
                    </span>
                  </span>
                </AccordionTrigger>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  title={`${open ? "Hide" : "Show"} details for item ${index + 1}`}
                  className="ml-1 mt-[13px] inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none"
                  onClick={() => toggle(item.id)}
                >
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
                </button>
                <button
                  type="button"
                  aria-label={`Delete item ${index + 1}`}
                  title={`Delete item ${index + 1}`}
                  className="absolute bottom-4 right-0 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  onClick={() => remove(item.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <AccordionContent className="pb-5">
                <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
                  {FIELDS.map((f) => {
                    const error = f.key === "uom" ? undefined : itemErrors?.[f.key];
                    const showError = !!error && shown(`${item.id}.${f.key}`);
                    return (
                      <label
                        key={f.key}
                        className={`block min-w-0 text-sm font-medium text-foreground ${f.wide ? "col-span-2" : "col-span-2 sm:col-span-1"}`}
                      >
                        {f.label}
                        {f.required && <span className="text-destructive"> *</span>}
                        {f.optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
                        <input
                          aria-label={`${f.label} ${index + 1}`}
                          type={f.number ? "number" : "text"}
                          min={f.number ? "0" : undefined}
                          step={f.number ? "any" : undefined}
                          placeholder={f.placeholder}
                          value={item[f.key]}
                          onChange={(event) => update(item.id, f.key, event.target.value)}
                          onBlur={() => touch(`${item.id}.${f.key}`)}
                          aria-invalid={showError}
                          className={`${ITEM_INPUT} ${showError ? "border-destructive focus:border-destructive" : ""}`}
                        />
                        {showError && <span className="mt-1 block text-xs font-normal text-destructive">{error}</span>}
                      </label>
                    );
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
      {items.length === 0 && (
        <p className="py-8 text-center text-sm text-destructive">Add at least one item to continue.</p>
      )}
    </div>
  );
}
