import { useState, type HTMLAttributes } from "react";
import { ChevronDown, Plus, Trash2, TriangleAlert } from "lucide-react";
import { Field, INPUT_CLASS, INPUT_ERROR_CLASS } from "@/components/FormField";
import { cn } from "@/lib/utils";
import {
  emptyLineItem,
  lineTotal,
  orderTotals,
  validateOrderDetails,
  type PoLineItem,
  type PoOrderDetails,
} from "@/components/po-order-details";

type ItemKey = keyof Omit<PoLineItem, "id">;

const amountText = (amount: number) =>
  amount.toLocaleString("en-SA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (amount: number) => `SAR ${amountText(amount)}`;

const ITEM_FIELDS: {
  key: ItemKey;
  label: string;
  span: string;
  numeric?: boolean;
  placeholder?: string;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
}[] = [
  { key: "product", label: "Product", span: "col-span-2 sm:col-span-4" },
  { key: "sku", label: "SKU", span: "col-span-2 sm:col-span-2" },
  {
    key: "unit",
    label: "Unit price (SAR)",
    span: "sm:col-span-2",
    numeric: true,
    placeholder: "0.00",
    inputMode: "decimal",
  },
  {
    key: "qty",
    label: "Quantity",
    span: "sm:col-span-2",
    numeric: true,
    placeholder: "0",
    inputMode: "decimal",
  },
  { key: "uom", label: "UOM", span: "col-span-2 sm:col-span-2", placeholder: "e.g. pcs" },
];

const VAT_MODES = [
  { includes: false, label: "Prices exclude VAT" },
  { includes: true, label: "Prices include VAT" },
];

/** Table cells are the inputs themselves, so a row reads and edits like a spreadsheet. */
const CELL_INPUT =
  "block h-12 w-full min-w-0 bg-transparent px-3 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 hover:bg-foreground/[0.03] focus:bg-brand/5 focus:shadow-[inset_0_0_0_2px_var(--brand)] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

const CELL_ERROR = "bg-destructive/5 shadow-[inset_0_0_0_1.5px_var(--destructive)]";

const TABLE_COLUMNS: { key: ItemKey; label: string; width: string; placeholder: string }[] = [
  { key: "product", label: "Product", width: "", placeholder: "Product name" },
  { key: "sku", label: "SKU", width: "w-[96px]", placeholder: "SKU" },
  { key: "unit", label: "Unit price", width: "w-[104px]", placeholder: "0.00" },
  { key: "qty", label: "Qty", width: "w-[64px]", placeholder: "0" },
  { key: "uom", label: "UOM", width: "w-[76px]", placeholder: "pcs" },
];

export function PoOrderStep({
  value,
  onChange,
  currency = "",
  revealErrors = false,
}: {
  value: PoOrderDetails;
  onChange: (details: PoOrderDetails) => void;
  /** The currency printed on the PO; orders are financed in SAR. */
  currency?: string;
  /** Set when the user tries to continue while the step is incomplete. */
  revealErrors?: boolean;
}) {
  const errors = validateOrderDetails(value);
  /** Blank items open ready to fill in; filled ones stay collapsed so the list is scannable. */
  const [expanded, setExpanded] = useState<string[]>(() =>
    value.items.filter((item) => !item.product.trim() || !item.sku.trim()).map((item) => item.id),
  );
  /** Errors appear once a field has been visited, so a fresh form isn't covered in red. */
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const touch = (k: string) => setTouched((t) => (t.has(k) ? t : new Set(t).add(k)));
  /** A field's error shows once it has been visited, or as soon as a blocked Next reveals them all. */
  const shown = (k: string) => revealErrors || touched.has(k);

  // A blocked Next opens every item that still needs attention, so no error stays hidden.
  const [wasRevealed, setWasRevealed] = useState(revealErrors);
  if (revealErrors !== wasRevealed) {
    setWasRevealed(revealErrors);
    if (revealErrors) {
      setExpanded((current) =>
        Array.from(new Set([...current, ...Object.keys(errors.itemErrors)])),
      );
    }
  }

  const missingCount =
    (errors.reference ? 1 : 0) +
    (errors.date ? 1 : 0) +
    (errors.items ? 1 : 0) +
    Object.values(errors.itemErrors).reduce((n, e) => n + Object.keys(e).length, 0);
  const updateItem = (id: string, field: ItemKey, text: string) => {
    onChange({
      ...value,
      items: value.items.map((item) => (item.id === id ? { ...item, [field]: text } : item)),
    });
  };
  const removeItem = (id: string) => {
    onChange({ ...value, items: value.items.filter((row) => row.id !== id) });
    setExpanded((current) => current.filter((row) => row !== id));
  };
  const toggleItem = (id: string) => {
    setExpanded((current) =>
      current.includes(id) ? current.filter((row) => row !== id) : [...current, id],
    );
  };
  /** A row added in the table is ready to type into. */
  const [addedId, setAddedId] = useState<string | null>(null);
  const addItem = () => {
    const item = emptyLineItem(crypto.randomUUID());
    onChange({ ...value, items: [...value.items, item] });
    setExpanded((current) => [...current, item.id]);
    setAddedId(item.id);
  };
  const includesVat = !!value.pricesIncludeVat;
  const totals = orderTotals(value.items, includesVat);

  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="PO reference number"
          value={value.reference}
          onChange={(reference) => onChange({ ...value, reference })}
          onBlur={() => touch("reference")}
          error={shown("reference") ? errors.reference : undefined}
          placeholder="e.g. PO-2026-045"
        />
        <Field
          label="PO date"
          type="date"
          value={value.date}
          onChange={(date) => onChange({ ...value, date })}
          onBlur={() => touch("date")}
          error={shown("date") ? errors.date : undefined}
        />
      </div>

      <div className="mt-7 @min-[600px]:flex @min-[600px]:items-center @min-[600px]:justify-between @min-[600px]:gap-6">
        <div className="min-w-0">
          <h3 id="po-vat-mode" className="text-[16px] font-semibold text-foreground">
            Price input mode
          </h3>
          <p
            id="po-vat-mode-note"
            aria-live="polite"
            className="mt-1 text-[13px] leading-relaxed text-muted-foreground"
          >
            {includesVat
              ? "The prices you enter already include 15% VAT."
              : "15% VAT is added on top of the prices you enter."}
          </p>
        </div>
        <div
          role="radiogroup"
          aria-labelledby="po-vat-mode"
          aria-describedby="po-vat-mode-note"
          className="mt-3 grid flex-none grid-cols-2 gap-1 rounded-xl border border-border bg-secondary/70 p-1 @min-[600px]:mt-0 @min-[600px]:w-[330px]"
        >
          {VAT_MODES.map(({ includes, label }) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={includes === includesVat}
              onClick={() => onChange({ ...value, pricesIncludeVat: includes })}
              className={cn(
                "h-11 rounded-lg px-2 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand/40 @min-[600px]:h-9",
                includes === includesVat
                  ? "bg-brand text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-7 flex items-baseline justify-between gap-3">
        <h3 className="text-[16px] font-semibold text-foreground">
          Line items{" "}
          <span className="ml-1 text-[14px] font-normal text-muted-foreground">
            ({value.items.length})
          </span>
        </h3>
        {value.items.length > 1 && (
          <p className="text-[12px] text-muted-foreground @min-[600px]:hidden">
            Tap an item to edit it
          </p>
        )}
      </div>

      {currency && currency !== "SAR" && (
        <p className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-[13px] leading-relaxed text-foreground">
          <TriangleAlert className="mt-0.5 h-4 w-4 flex-none text-amber-500" />
          Your PO is in {currency}. Prices weren't converted, so enter them in SAR.
        </p>
      )}

      {value.items.length === 0 ? (
        <p
          role={revealErrors ? "alert" : undefined}
          data-invalid={revealErrors ? "true" : undefined}
          className={cn(
            "mt-3 rounded-xl border border-dashed px-4 py-6 text-center text-[14px]",
            revealErrors
              ? "border-destructive/50 text-destructive"
              : "border-border text-muted-foreground",
          )}
        >
          Add at least one line item to continue.
        </p>
      ) : (
        <>
          {/* With room, every item is a row that can be read, compared and edited in place. */}
          <div className="mt-3 hidden overflow-hidden rounded-xl border border-border @min-[600px]:block">
            <table className="w-full table-fixed border-collapse text-[14px]">
              <thead className="bg-secondary/70 text-[12px] text-muted-foreground">
                <tr className="divide-x divide-border">
                  {TABLE_COLUMNS.map(({ key, label, width }) => (
                    <th
                      key={key}
                      scope="col"
                      className={cn(
                        "px-3 py-2.5 align-bottom font-medium",
                        width,
                        key === "unit" || key === "qty" ? "text-right" : "text-left",
                      )}
                    >
                      {label}
                      {key === "unit" && (
                        <span className="block text-[11px] font-normal">
                          SAR, {includesVat ? "incl." : "excl."} VAT
                        </span>
                      )}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="w-[116px] px-3 py-2.5 text-right align-bottom font-medium"
                  >
                    Line total
                    <span className="block text-[11px] font-normal">SAR</span>
                  </th>
                  <th scope="col" className="w-10">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border border-t border-border">
                {value.items.map((item, index) => (
                  <tr key={item.id} className="divide-x divide-border">
                    {TABLE_COLUMNS.map(({ key, label, placeholder }) => {
                      const numeric = key === "unit" || key === "qty";
                      const error = shown(`${item.id}.${key}`)
                        ? errors.itemErrors[item.id]?.[key]
                        : undefined;
                      return (
                        <td key={key} className="p-0 align-top">
                          {key === "product" ? (
                            <textarea
                              rows={1}
                              aria-label={`${label}, item ${index + 1}`}
                              aria-invalid={!!error}
                              autoFocus={item.id === addedId}
                              placeholder={placeholder}
                              value={item.product}
                              // Long names wrap so they can be read in full, but a name is still one line of text.
                              onChange={(event) =>
                                updateItem(item.id, key, event.target.value.replace(/\n/g, " "))
                              }
                              onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
                              onBlur={() => touch(`${item.id}.${key}`)}
                              className={cn(
                                CELL_INPUT,
                                "h-auto min-h-12 resize-none py-3.5 font-medium leading-5 [field-sizing:content]",
                                error && CELL_ERROR,
                              )}
                            />
                          ) : (
                            <input
                              aria-label={`${label}, item ${index + 1}`}
                              aria-invalid={!!error}
                              title={error ?? (item[key] || undefined)}
                              type={numeric ? "number" : "text"}
                              inputMode={numeric ? "decimal" : undefined}
                              min={numeric ? "0" : undefined}
                              step={numeric ? "any" : undefined}
                              placeholder={placeholder}
                              value={item[key]}
                              onChange={(event) => updateItem(item.id, key, event.target.value)}
                              onBlur={() => touch(`${item.id}.${key}`)}
                              className={cn(
                                CELL_INPUT,
                                numeric && "text-right tabular-nums",
                                error && CELL_ERROR,
                              )}
                            />
                          )}
                          {error && (
                            <span className="block px-3 py-1.5 text-[12px] leading-snug text-destructive">
                              {error}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="whitespace-nowrap px-3 pt-3.5 text-right align-top text-[14px] font-semibold tabular-nums text-foreground">
                      {amountText(lineTotal(item))}
                    </td>
                    <td className="p-0 text-center align-top">
                      <button
                        type="button"
                        aria-label={`Delete item ${index + 1}`}
                        onClick={() => removeItem(item.id)}
                        className="grid h-12 w-full place-items-center text-muted-foreground outline-none transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:bg-destructive/10 focus-visible:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-3 divide-y divide-border border-y border-border @min-[600px]:hidden">
            {value.items.map((item, index) => {
              const open = expanded.includes(item.id);
              const itemErrors = errors.itemErrors[item.id];
              const panelId = `po-item-${item.id}`;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    aria-label={`Item ${index + 1}: ${item.product || "New item"}`}
                    data-invalid={revealErrors && itemErrors && !open ? "true" : undefined}
                    onClick={() => toggleItem(item.id)}
                    className="flex w-full items-start gap-3 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                  >
                    <span className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-foreground/5 text-[12px] font-semibold text-muted-foreground">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-[15px] font-semibold leading-snug text-foreground">
                        {item.product || `New item ${index + 1}`}
                      </span>
                      <span className="mt-1 block break-words text-[13px] leading-snug text-muted-foreground">
                        {item.sku || "No SKU"}
                      </span>
                      <span className="mt-0.5 flex items-baseline justify-between gap-4">
                        <span className="min-w-0 flex-1 break-words text-[13px] leading-snug text-muted-foreground">
                          {item.qty || "0"} {item.uom} × {money(Number(item.unit) || 0)}
                        </span>
                        <span className="flex-none whitespace-nowrap text-right text-[14px] font-semibold leading-snug tabular-nums text-foreground">
                          {money(lineTotal(item))}
                        </span>
                      </span>
                      {itemErrors && !open && (
                        <span className="mt-1.5 block text-[12px] font-medium text-destructive">
                          Missing details — open to complete
                        </span>
                      )}
                    </span>
                    <ChevronDown
                      className={cn(
                        "mt-0.5 h-4 w-4 flex-none text-muted-foreground transition-transform duration-200",
                        open && "rotate-180",
                      )}
                    />
                  </button>

                  {open && (
                    <div id={panelId} className="pb-4 animate-in fade-in-0 duration-200 sm:pl-9">
                      <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-6">
                        {ITEM_FIELDS.map(
                          ({ key, label, span, numeric, placeholder, inputMode }) => {
                            const error = shown(`${item.id}.${key}`)
                              ? itemErrors?.[key]
                              : undefined;
                            return (
                              <label
                                key={key}
                                className={cn(
                                  "block min-w-0 text-[13px] font-medium text-foreground",
                                  span,
                                )}
                              >
                                {label}
                                <input
                                  aria-label={`${label} ${index + 1}`}
                                  type={numeric ? "number" : "text"}
                                  inputMode={inputMode}
                                  min={numeric ? "0" : undefined}
                                  step={numeric ? "any" : undefined}
                                  placeholder={placeholder}
                                  value={item[key]}
                                  onChange={(event) => updateItem(item.id, key, event.target.value)}
                                  onBlur={() => touch(`${item.id}.${key}`)}
                                  aria-invalid={!!error}
                                  className={cn(
                                    "mt-1.5 font-normal",
                                    INPUT_CLASS,
                                    error && INPUT_ERROR_CLASS,
                                  )}
                                />
                                {error && (
                                  <span className="mt-1 block text-[12px] font-normal text-destructive">
                                    {error}
                                  </span>
                                )}
                              </label>
                            );
                          },
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          aria-label={`Delete item ${index + 1}`}
                          onClick={() => removeItem(item.id)}
                          className="-ml-2.5 inline-flex h-10 items-center gap-2 rounded-lg px-2.5 text-[13px] font-semibold text-destructive outline-none transition-colors hover:bg-destructive/10 focus-visible:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" /> Remove item
                        </button>
                        <p className="text-[13px] text-muted-foreground">
                          Line total{" "}
                          <span className="ml-1.5 font-semibold tabular-nums text-foreground">
                            {money(lineTotal(item))}
                          </span>
                        </p>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      <button
        type="button"
        onClick={addItem}
        className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand/50 text-[14px] font-semibold text-brand outline-none transition-colors hover:bg-brand/5 focus-visible:ring-2 focus-visible:ring-brand/25 @min-[600px]:h-10 @min-[600px]:w-auto @min-[600px]:px-4"
      >
        <Plus className="h-4 w-4" /> Add item
      </button>

      <dl
        aria-live="polite"
        className="mt-5 space-y-2 rounded-xl bg-secondary/70 px-4 py-3.5 text-[14px] @min-[600px]:ml-auto @min-[600px]:w-[360px]"
      >
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted-foreground">Base amount (excl. VAT)</dt>
          <dd className="whitespace-nowrap tabular-nums text-foreground">{money(totals.base)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted-foreground">VAT (15%)</dt>
          <dd className="whitespace-nowrap tabular-nums text-foreground">{money(totals.vat)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-border pt-2.5">
          <dt className="font-medium text-foreground">Order total (incl. VAT)</dt>
          <dd className="whitespace-nowrap text-[18px] font-semibold tabular-nums text-foreground">
            {money(totals.total)}
          </dd>
        </div>
      </dl>

      {revealErrors && missingCount > 0 && (
        <p role="alert" className="mt-3 text-[13px] text-destructive">
          Complete all required fields to continue ({missingCount} remaining).
        </p>
      )}
    </div>
  );
}
