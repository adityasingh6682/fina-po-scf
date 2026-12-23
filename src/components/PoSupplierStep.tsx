import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  Pencil,
  Plus,
  RotateCw,
  Search,
  TriangleAlert,
} from "lucide-react";
import { FinaButton } from "@/components/FinaButton";
import { Field, INPUT_CLASS, INPUT_ERROR_CLASS } from "@/components/FormField";
import { RadioDot } from "@/components/RadioDot";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  NEW_CONTACT,
  SEED_SUPPLIERS,
  SCENARIO_GROUPS,
  SUPPLIER_SCENARIOS,
  draftFromReading,
  forgetPoContact,
  formatLocalMobile,
  formatMobile,
  isSaudiMobile,
  normalizeMobile,
  pickSupplier,
  resolveCompany,
  resolveRecipient,
  submitCr,
  supplierCrs,
  typeCr,
  updateContacts,
  type CompanyReview,
  type CompanyState,
  type ContactDraft,
  type SavedSupplier,
  type SupplierContact,
  type SupplierDraft,
} from "@/lib/po-supplier";
import { cn } from "@/lib/utils";

const TEXT_BUTTON =
  "inline-flex h-10 flex-none items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-brand outline-none transition-colors hover:bg-brand/10 focus-visible:bg-brand/10";

type StepProps = {
  draft: SupplierDraft;
  onDraftChange: (draft: SupplierDraft) => void;
  suppliers: SavedSupplier[];
  onSuppliersChange: (suppliers: SavedSupplier[]) => void;
  /** Set when the user tries to continue while something is missing. */
  revealErrors?: boolean;
};

/* ---------- Small shared pieces ---------- */

/** Slides up on phones, opens as a pop-up on larger screens. */
function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[88dvh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription className="leading-relaxed">{description}</DrawerDescription>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-1">
            {children}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="leading-relaxed">{description}</DialogDescription>
        </DialogHeader>
        <div className="flex max-h-[60vh] min-h-0 flex-col overflow-y-auto p-0.5">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warn";
  title?: string;
  children: ReactNode;
}) {
  const Icon = tone === "warn" ? TriangleAlert : Info;
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border p-3.5",
        tone === "warn" ? "border-amber-500/30 bg-amber-500/10" : "border-border bg-secondary/60",
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 h-[18px] w-[18px] flex-none",
          tone === "warn" ? "text-amber-500" : "text-muted-foreground",
        )}
      />
      <div className="min-w-0 flex-1 text-[13px] leading-relaxed text-muted-foreground">
        {title && <p className="text-[14px] font-semibold leading-snug text-foreground">{title}</p>}
        {children}
      </div>
    </div>
  );
}

function OrDivider({ children }: { children: string }) {
  return (
    <div className="my-5 flex items-center gap-3 text-[12px] text-muted-foreground">
      <span aria-hidden className="h-px flex-1 bg-border" />
      {children}
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  );
}

function PickerTrigger({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full items-center gap-3 rounded-xl border border-border bg-card px-3.5 text-left outline-none transition-colors hover:border-brand/50 focus-visible:ring-2 focus-visible:ring-brand/25"
    >
      <Search className="h-4 w-4 flex-none text-brand" />
      <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-foreground">
        Choose from your suppliers
      </span>
      <ChevronRight className="h-4 w-4 flex-none text-muted-foreground" />
    </button>
  );
}

/** One option in a radio list; `children` opens underneath it when selected. */
function OptionRow({
  checked,
  onSelect,
  title,
  tag,
  detail,
  action,
  children,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  tag?: string;
  detail?: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border transition-colors",
        checked ? "border-brand bg-brand/5" : "border-border bg-card hover:border-brand/50",
      )}
    >
      <div className="flex items-center">
        <button
          type="button"
          role="radio"
          aria-checked={checked}
          onClick={onSelect}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl px-3.5 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
        >
          <RadioDot checked={checked} />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <bdi className="min-w-0 break-words text-[15px] font-medium leading-snug text-foreground">
                {title}
              </bdi>
              {tag && (
                <span className="flex-none rounded-md bg-brand px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary-foreground">
                  {tag}
                </span>
              )}
            </span>
            {detail && (
              <span className="mt-0.5 block text-[13px] tabular-nums text-muted-foreground">
                {detail}
              </span>
            )}
          </span>
        </button>
        {action}
      </div>
      {checked && children && <div className="px-3.5 pb-4 pt-1.5">{children}</div>}
    </div>
  );
}

function MobileField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-medium text-foreground">
        Mobile number
      </label>
      <div dir="ltr" className="relative mt-1.5">
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-base text-muted-foreground md:text-[15px]">
          +966
        </span>
        <input
          id={id}
          type="tel"
          inputMode="tel"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => onChange(formatLocalMobile(value))}
          placeholder="5X XXX XXXX"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-note` : undefined}
          className={cn(INPUT_CLASS, "pl-[4.25rem] tabular-nums", error && INPUT_ERROR_CLASS)}
        />
      </div>
      {error && (
        <p id={`${id}-note`} className="mt-1.5 text-[13px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

const NAME_REQUIRED = "Enter the contact's name";

function ContactFields({
  value,
  onChange,
  phoneError,
  nameError,
}: {
  value: ContactDraft;
  onChange: (value: ContactDraft) => void;
  phoneError?: string;
  nameError?: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <MobileField
        value={value.phone}
        onChange={(phone) => onChange({ ...value, phone })}
        error={phoneError}
      />
      <Field
        label="Contact name"
        value={value.name}
        onChange={(name) => onChange({ ...value, name })}
        error={nameError}
        placeholder="Full name"
      />
    </div>
  );
}

/** A detail that came from the PO: read it, and only open a field if it is wrong. */
function ReadRow({
  title,
  detail,
  editLabel,
  onEdit,
}: {
  title: string;
  detail: string;
  editLabel: string;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-center rounded-xl border border-border bg-card pl-3.5">
      <div className="min-w-0 flex-1 py-2.5">
        <bdi className="block break-words text-[15px] font-medium leading-snug text-foreground">
          {title}
        </bdi>
        <span className="mt-0.5 block break-words text-[13px] tabular-nums text-muted-foreground">
          {detail}
        </span>
      </div>
      <EditButton label={editLabel} onClick={onEdit} />
    </div>
  );
}

function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="mr-1.5 grid h-11 w-11 flex-none place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:bg-foreground/5"
    >
      <Pencil className="h-4 w-4" />
    </button>
  );
}

/* ---------- 1. Which company ---------- */

function crError(state: CompanyState, recordName?: string): string | undefined {
  switch (state.status) {
    case "invalid":
      return "Enter all 10 digits of the CR number.";
    case "own":
      return "This is your own CR number. Enter the supplier's.";
    case "not-found":
      return "No company is registered under this number. Check the digits.";
    case "conflict":
      return `This CR doesn't match the bank record for ${recordName}. Check the number, or contact Fina support.`;
    case "blocked":
      return `This CR number belongs to ${state.name}.`;
    default:
      return undefined;
  }
}

function CompanyFinder({
  draft,
  onDraftChange,
  suppliers,
  state,
  onOpenPicker,
  revealErrors,
  correcting = false,
}: Omit<StepProps, "onSuppliersChange"> & {
  state: CompanyState;
  onOpenPicker: () => void;
  /** The field holds a CR that was just looked up, waiting for the user to fix a digit. */
  correcting?: boolean;
}) {
  const id = useId();
  const { reading, crInput } = draft;
  const record = suppliers.find((s) => s.id === draft.recordId);
  const candidates = reading ? supplierCrs(reading) : [];
  /** What the PO shows when it isn't a whole CR; the note stays put while it is corrected. */
  const misread = candidates.length === 1 && candidates[0].length !== 10 ? candidates[0] : null;
  const checking = crInput.length === 10 && !draft.cr && !correcting;
  const error =
    crError(state, record?.name) ??
    (revealErrors && state.status === "empty" && !checking
      ? correcting
        ? "Change the CR number, or undo to keep it"
        : "Enter the supplier's 10-digit CR number"
      : undefined);

  /** Manual entry leads with the saved list: it is faster than typing a number. */
  const pickerFirst = !reading && !record;
  const picker = <PickerTrigger onClick={onOpenPicker} />;

  return (
    <div>
      {pickerFirst && (
        <>
          {picker}
          <OrDivider>or add a new supplier</OrDivider>
        </>
      )}

      {/* Say what the PO did give us, so the missing number is a small gap and not a dead end. */}
      {record ? (
        <div className="mb-5">
          <Notice title={`${record.name} has no CR number yet`}>
            Add it once and we'll keep it with their saved details.
          </Notice>
        </div>
      ) : reading && candidates.length === 0 ? (
        <div className="mb-5">
          <Notice
            title={
              !reading.company
                ? "We couldn't read the supplier from your PO"
                : "We couldn't find the supplier's CR number on your PO"
            }
          >
            Enter {reading.company ? <bdi>{reading.company}</bdi> : "the supplier"}'s CR number, or
            choose them from your suppliers.
          </Notice>
        </div>
      ) : null}

      {misread && !record && (
        <div className="mb-5">
          <Notice title="The CR number wasn't read correctly">
            We read “{misread}”, but a CR number has 10 digits. Check your PO and correct it below.
          </Notice>
        </div>
      )}

      {candidates.length > 1 && (
        <div className="mb-5">
          <p id={`${id}-choices`} className="text-[14px] font-medium text-foreground">
            Your PO shows {candidates.length} companies. Which one is the supplier?
          </p>
          <div role="radiogroup" aria-labelledby={`${id}-choices`} className="mt-2.5 space-y-2.5">
            {candidates.map((cr) => {
              const option = resolveCompany(submitCr(draft, cr), suppliers);
              return (
                <OptionRow
                  key={cr}
                  checked={draft.cr === cr}
                  onSelect={() => onDraftChange(submitCr(draft, cr))}
                  title={"name" in option ? option.name : `CR ${cr}`}
                  detail={"name" in option ? `CR ${cr}` : undefined}
                />
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label htmlFor={id} className="block text-[14px] font-medium text-foreground">
          {candidates.length > 1 ? "Or enter another CR number" : "Supplier CR number"}
        </label>
        <div className="relative mt-1.5">
          <input
            id={id}
            autoFocus={correcting}
            dir="ltr"
            inputMode="numeric"
            autoComplete="off"
            value={crInput}
            onChange={(e) => onDraftChange(typeCr(draft, e.target.value))}
            placeholder="10-digit number"
            aria-invalid={!!error}
            aria-describedby={`${id}-note`}
            className={cn(INPUT_CLASS, "pr-16 tabular-nums", error && INPUT_ERROR_CLASS)}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[13px] tabular-nums text-muted-foreground"
          >
            {checking ? (
              <Loader2 className="h-4 w-4 animate-spin text-brand" />
            ) : crInput && crInput.length < 10 ? (
              `${crInput.length}/10`
            ) : null}
          </span>
        </div>
        <p
          id={`${id}-note`}
          aria-live="polite"
          className={cn(
            "mt-1.5 text-[13px] leading-relaxed",
            error ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {error ??
            (checking
              ? "Checking the commercial registry…"
              : correcting
                ? "Compare each digit with your PO and correct it here."
                : "We'll look up the registered company.")}
        </p>
      </div>

      {state.status === "unavailable" && (
        <div className="mt-4" data-invalid={revealErrors || undefined} tabIndex={-1}>
          <Notice tone="warn" title="The commercial registry isn't responding">
            Your details are kept. Try again, or choose a supplier you've already saved.
            <button
              type="button"
              onClick={() =>
                onDraftChange({ ...submitCr(draft, ""), crInput, registryDown: false })
              }
              className={cn(TEXT_BUTTON, "-ml-2.5 mt-1 flex")}
            >
              <RotateCw className="h-3.5 w-3.5" /> Try Again
            </button>
          </Notice>
        </div>
      )}

      {state.status === "blocked" && (
        <div className="mt-4">
          <Notice tone="warn" title={`${state.name} is blocked`}>
            They can't receive orders through Fina right now. Choose another supplier to continue.
          </Notice>
        </div>
      )}

      {!pickerFirst && (
        <>
          <OrDivider>or</OrDivider>
          {picker}
        </>
      )}
    </div>
  );
}

const REVIEW_COPY: Record<
  CompanyReview["kind"],
  { title: string; other: string; body: (other: string) => string }
> = {
  mismatch: {
    title: "Check the CR number",
    other: "Name on your PO",
    body: () =>
      "It's registered to a company with a different name from the one on your PO. Make sure every digit matches your PO.",
  },
  rename: {
    title: "Update this supplier's name?",
    other: "In your list",
    body: () => "We'll save the registered name and CR number. Contacts and past orders stay.",
  },
  duplicate: {
    title: "You already have this supplier",
    other: "Selected",
    body: (other) => `This CR belongs to a supplier in your list. ${other} won't be changed.`,
  },
};

/** The two names side by side, so the decision is a comparison and not a paragraph. */
function CompanyCompare({
  name,
  cr,
  review,
  onChange,
  onEditCr,
}: {
  name: string;
  cr: string;
  review: CompanyReview;
  onChange: () => void;
  onEditCr: () => void;
}) {
  const copy = REVIEW_COPY[review.kind];
  /** A different name usually means a wrong digit, so the number leads and can be fixed here. */
  const checkCr = review.kind === "mismatch";
  return (
    <div className="animate-in fade-in-0 duration-200">
      <div className="flex items-start gap-3">
        <TriangleAlert className="mt-0.5 h-5 w-5 flex-none text-amber-500" />
        <div className="min-w-0">
          <h3 className="text-[16px] font-semibold leading-snug text-foreground">{copy.title}</h3>
          <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">
            {copy.body(review.otherName)}
          </p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-1 overflow-hidden rounded-xl border border-border sm:grid-cols-2">
        {checkCr && (
          <div className="flex items-center justify-between gap-2 border-b border-amber-500/40 bg-amber-500/10 py-3 pl-3.5 pr-1.5 sm:col-span-2">
            <div className="min-w-0">
              <dt className="text-[13px] font-medium text-foreground">CR number</dt>
              <dd
                dir="ltr"
                className="mt-0.5 text-[22px] font-bold leading-tight tracking-wide tabular-nums text-foreground"
              >
                {cr}
              </dd>
            </div>
            <dd className="flex-none">
              <button type="button" onClick={onEditCr} className={TEXT_BUTTON}>
                <Pencil className="h-3.5 w-3.5" /> Edit CR
              </button>
            </dd>
          </div>
        )}
        <div className="min-w-0 border-b border-border p-3.5 sm:border-b-0 sm:border-r">
          <dt className="text-[12px] text-muted-foreground">{copy.other}</dt>
          <dd className="mt-0.5 break-words text-[15px] text-foreground">
            <bdi>{review.otherName}</bdi>
          </dd>
        </div>
        <div className="min-w-0 bg-brand/5 p-3.5">
          <dt className="text-[12px] text-muted-foreground">
            {checkCr ? "Registered to this CR" : `Registered to CR ${cr}`}
          </dt>
          <dd className="mt-0.5 break-words text-[15px] font-semibold text-foreground">
            <bdi>{name}</bdi>
          </dd>
        </div>
      </dl>
      <button type="button" onClick={onChange} className={cn(TEXT_BUTTON, "-ml-2.5 mt-2")}>
        Choose a different company
      </button>
    </div>
  );
}

function CompanyCard({
  company,
  onChange,
  focusRef,
}: {
  company: Extract<CompanyState, { status: "found" }>;
  onChange: () => void;
  focusRef: (el: HTMLHeadingElement | null) => void;
}) {
  const isNew = !company.supplier;
  return (
    <div className="animate-in fade-in-0 duration-300">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-brand/10 text-brand">
          <Building2 className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3
            ref={focusRef}
            tabIndex={-1}
            className="break-words text-[16px] font-semibold leading-snug text-foreground outline-none"
          >
            <bdi>{company.name}</bdi>
          </h3>
          <p className="mt-1 text-[13px] tabular-nums text-muted-foreground">CR {company.cr}</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-foreground">
            <span className="grid h-4 w-4 flex-none place-items-center rounded-full bg-success text-success-foreground">
              <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
            </span>
            {isNew ? "Registry match" : "Saved supplier"}
          </p>
        </div>
        <button
          type="button"
          onClick={onChange}
          aria-label="Change supplier"
          className={cn(TEXT_BUTTON, "-mr-2.5 -mt-1.5")}
        >
          Change
        </button>
      </div>
    </div>
  );
}

const savedContactsLabel = (count: number) =>
  count === 0 ? "No saved contact" : `${count} saved contact${count === 1 ? "" : "s"}`;

function SupplierPicker({
  open,
  onOpenChange,
  suppliers,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suppliers: SavedSupplier[];
  onPick: (supplier: SavedSupplier) => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = suppliers.filter((s) =>
    [s.name, s.cr, ...s.contacts.map((c) => c.name)].some((v) => v.toLowerCase().includes(q)),
  );
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setQuery("");
      }}
      title="Choose a supplier"
      description="Pick from the suppliers already in your list."
    >
      <div className="relative flex-none">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search suppliers"
          placeholder="Search by name, CR or contact"
          className={cn(INPUT_CLASS, "pl-10")}
        />
      </div>
      <div className="mt-3 min-h-0 flex-1 divide-y divide-border overflow-y-auto">
        {rows.length === 0 && (
          <p className="py-6 text-center text-[13px] leading-relaxed text-muted-foreground">
            No suppliers match. Close this and enter their CR number to add them.
          </p>
        )}
        {rows.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={s.blocked}
            onClick={() => {
              onPick(s);
              setQuery("");
            }}
            className="flex min-h-14 w-full items-center gap-3 px-2 py-3 text-left outline-none transition-colors hover:bg-accent focus-visible:bg-accent disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent"
          >
            <span className="min-w-0 flex-1">
              <bdi className="block truncate text-[14px] font-semibold text-foreground">
                {s.name}
              </bdi>
              <span className="mt-0.5 block text-[12px] tabular-nums text-muted-foreground">
                {s.cr ? (
                  `CR ${s.cr}`
                ) : (
                  <span className="font-medium text-destructive">CR required</span>
                )}
                {" · "}
                {savedContactsLabel(s.contacts.length)}
              </span>
            </span>
            {s.blocked ? (
              <span className="flex-none rounded-md bg-foreground/5 px-2 py-0.5 text-[12px] text-muted-foreground">
                Unavailable
              </span>
            ) : (
              <ChevronRight className="h-4 w-4 flex-none text-muted-foreground" />
            )}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/* ---------- 2. Who receives the order ---------- */

/** Editing a saved contact changes who can see orders, so the sheet spells that out. */
function ContactEditor({
  contact,
  others,
  onSave,
  onRemove,
}: {
  contact: SupplierContact;
  others: SupplierContact[];
  onSave: (contact: SupplierContact) => void;
  onRemove: () => void;
}) {
  const [value, setValue] = useState<ContactDraft>({
    ...contact,
    phone: formatLocalMobile(contact.phone),
  });
  const [tried, setTried] = useState(false);
  const [removing, setRemoving] = useState(false);
  const phone = normalizeMobile(value.phone);
  const taken = others.find((c) => c.phone === phone);
  const error = !isSaudiMobile(phone)
    ? "Enter a Saudi mobile number starting with 5"
    : taken
      ? `This number is already saved for ${taken.name || "another contact"}`
      : undefined;

  const nameError = value.name.trim() ? undefined : NAME_REQUIRED;

  if (removing) {
    return (
      <div>
        <p className="text-[14px] leading-relaxed text-foreground">
          Remove {contact.name || formatMobile(contact.phone)}? They'll lose access to your orders
          with this supplier.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row-reverse">
          <FinaButton
            variant="primary"
            size="md"
            className="h-[50px] w-full md:h-10 md:w-auto"
            onClick={onRemove}
          >
            Remove Contact
          </FinaButton>
          <FinaButton
            variant="tertiary"
            size="md"
            className="h-[50px] w-full md:h-10 md:w-auto"
            onClick={() => setRemoving(false)}
          >
            Keep Contact
          </FinaButton>
        </div>
      </div>
    );
  }

  return (
    <div>
      <ContactFields
        value={value}
        onChange={setValue}
        phoneError={tried ? error : undefined}
        nameError={tried ? nameError : undefined}
      />
      {phone !== contact.phone && !error && (
        <div className="mt-4">
          <Notice tone="warn">
            {formatMobile(contact.phone)} will lose access to your orders. The new number sees only
            orders you place from now on.
          </Notice>
        </div>
      )}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row-reverse sm:justify-between">
        <FinaButton
          variant="primary"
          size="md"
          className="h-[50px] w-full md:h-10 md:w-auto"
          onClick={() => {
            setTried(true);
            if (!error && !nameError)
              onSave({
                id: contact.id,
                name: value.name.trim(),
                phone,
              });
          }}
        >
          Save Changes
        </FinaButton>
        <button
          type="button"
          onClick={() => setRemoving(true)}
          className="h-11 rounded-lg px-3 text-[14px] font-semibold text-destructive outline-none transition-colors hover:bg-destructive/10 focus-visible:bg-destructive/10 md:h-10"
        >
          Remove Contact
        </button>
      </div>
    </div>
  );
}

function RecipientSection({
  draft,
  onDraftChange,
  suppliers,
  onSuppliersChange,
  supplier,
  revealErrors,
}: StepProps & { supplier: SavedSupplier | null }) {
  const id = useId();
  const [editingId, setEditingId] = useState<string | null>(null);
  const {
    contacts,
    selected,
    newContact,
    asRead,
    editing: adding,
    fromPo,
    problem,
  } = resolveRecipient(draft, supplier);
  const editing = contacts.find((c) => c.id === editingId);
  const taken = contacts.find((c) => c.phone === normalizeMobile(newContact.phone));
  const phoneError =
    problem === "saved"
      ? `This number is already saved for ${taken?.name || "a contact"}. Select them above.`
      : problem === "phone" && fromPo
        ? "The number on your PO isn't a Saudi mobile. Enter one starting with 5."
        : problem === "phone" && revealErrors
          ? "Enter a Saudi mobile number starting with 5"
          : undefined;
  const nameError = revealErrors && !newContact.name.trim() ? NAME_REQUIRED : undefined;
  const readTitle = newContact.name || formatMobile(newContact.phone);
  const readDetail = formatMobile(newContact.phone);
  /** The way back to the PO's contact after switching to someone else. */
  const poContact =
    draft.newContact &&
    !fromPo &&
    draft.reading?.contacts.length === 1 &&
    isSaudiMobile(draft.reading.contacts[0].phone)
      ? draft.reading.contacts[0]
      : null;
  const setNew = (contact: ContactDraft) =>
    onDraftChange({ ...draft, recipientId: NEW_CONTACT, newContact: contact });

  const correctPoContact = () =>
    setNew({ ...newContact, replaces: normalizeMobile(newContact.phone) });

  const newContactForm = (
    <>
      <ContactFields
        value={newContact}
        // Editing the PO's own number corrects it, so the old one must not be offered again.
        onChange={(next) =>
          setNew(
            fromPo && !newContact.replaces
              ? { ...next, replaces: normalizeMobile(newContact.phone) }
              : next,
          )
        }
        phoneError={phoneError}
        nameError={nameError}
      />
      {poContact && (
        <button
          type="button"
          onClick={() => onDraftChange({ ...draft, recipientId: null, newContact: null })}
          className={cn(TEXT_BUTTON, "-ml-2.5 mt-2")}
        >
          Use {poContact.name || "the number"} from your PO
        </button>
      )}
    </>
  );

  return (
    <section className="mt-6 border-t border-border pt-5 animate-in fade-in-0 duration-300">
      <h3 id={`${id}-title`} className="text-[16px] font-semibold leading-snug text-foreground">
        Order recipient
      </h3>
      <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">
        {contacts.length === 0 && fromPo && adding
          ? "Add a name for the contact on your PO. They'll get a link to approve this order."
          : contacts.length === 0 && adding
            ? "Add the person who'll get a link to approve this order."
            : selected === null
              ? "Choose who gets a link to approve this order."
              : "They'll get a link to approve this order."}
      </p>

      <div className="mt-4">
        {contacts.length === 0 ? (
          asRead ? (
            <ReadRow
              title={readTitle}
              detail={readDetail}
              editLabel="Edit contact"
              onEdit={correctPoContact}
            />
          ) : (
            newContactForm
          )
        ) : (
          <div
            role="radiogroup"
            aria-labelledby={`${id}-title`}
            data-invalid={(revealErrors && problem === "choose") || undefined}
            tabIndex={-1}
            className="space-y-2.5 outline-none"
          >
            {contacts.map((c) => (
              <OptionRow
                key={c.id}
                checked={selected === c.id}
                onSelect={() => onDraftChange({ ...draft, recipientId: c.id })}
                title={c.name || formatMobile(c.phone)}
                detail={c.name ? formatMobile(c.phone) : undefined}
                action={
                  <EditButton
                    label={`Edit ${c.name || "contact"}`}
                    onClick={() => setEditingId(c.id)}
                  />
                }
              />
            ))}
            <OptionRow
              checked={selected === NEW_CONTACT}
              onSelect={() => onDraftChange({ ...draft, recipientId: NEW_CONTACT })}
              title={!fromPo ? "Someone else" : adding ? "New contact from your PO" : readTitle}
              tag={fromPo ? "New" : undefined}
              detail={
                asRead
                  ? readDetail
                  : selected === NEW_CONTACT
                    ? undefined
                    : fromPo
                      ? "From your PO. Add a name to use this contact."
                      : "Add a new contact"
              }
              action={
                asRead ? (
                  <EditButton label="Edit contact" onClick={correctPoContact} />
                ) : (
                  selected !== NEW_CONTACT && (
                    <Plus aria-hidden className="mr-5 h-4 w-4 flex-none text-muted-foreground" />
                  )
                )
              }
            >
              {!asRead && newContactForm}
            </OptionRow>
            {fromPo && (
              <button
                type="button"
                onClick={() => setNew({ name: "", phone: "" })}
                className={cn(TEXT_BUTTON, "-ml-1")}
              >
                <Plus className="h-4 w-4" /> Add someone else
              </button>
            )}
            {revealErrors && problem === "choose" && (
              <p role="alert" className="text-[13px] text-destructive">
                Choose who should receive this order
              </p>
            )}
          </div>
        )}
      </div>

      {selected !== null && !adding && (
        <p className="mt-4 flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground">
          <Info className="mt-[3px] h-3.5 w-3.5 flex-none" />
          This person will also see future orders you send to this supplier. They won't see past
          orders.
        </p>
      )}

      <Sheet
        open={!!editing}
        onOpenChange={(open) => !open && setEditingId(null)}
        title="Edit contact"
        description="This changes the contact for your company only."
      >
        {editing && supplier && (
          <ContactEditor
            key={editing.id}
            contact={editing}
            others={contacts.filter((c) => c.id !== editing.id)}
            onSave={(next) => {
              onSuppliersChange(
                updateContacts(suppliers, supplier.id, (list) =>
                  list.map((c) => (c.id === next.id ? next : c)),
                ),
              );
              const kept = selected === next.id ? { ...draft, recipientId: next.id } : draft;
              onDraftChange(
                next.phone === editing.phone ? kept : forgetPoContact(kept, editing.phone),
              );
              setEditingId(null);
            }}
            onRemove={() => {
              onSuppliersChange(
                updateContacts(suppliers, supplier.id, (list) =>
                  list.filter((c) => c.id !== editing.id),
                ),
              );
              onDraftChange(
                forgetPoContact(
                  selected === editing.id
                    ? { ...draft, recipientId: null, newContact: null }
                    : draft,
                  editing.phone,
                ),
              );
              setEditingId(null);
            }}
          />
        )}
      </Sheet>
    </section>
  );
}

/* ---------- The step ---------- */

export function PoSupplierStep(props: StepProps) {
  const { draft, onDraftChange, suppliers, onSuppliersChange } = props;
  const [pickerOpen, setPickerOpen] = useState(false);
  /** The company being replaced, so "Change" can always be undone. */
  const [previous, setPrevious] = useState<{ name: string; draft: SupplierDraft } | null>(null);
  const company = resolveCompany(draft, suppliers);
  const found = company.status === "found";

  // Ten digits is a complete CR, so it is looked up without a button.
  const latest = useRef({ draft, onDraftChange });
  latest.current = { draft, onDraftChange };
  /** Set by "Edit CR": the number stays in the field, unchecked, until a digit changes. */
  const [heldCr, setHeldCr] = useState<string | null>(null);
  const correcting = !draft.cr && !!heldCr && draft.crInput === heldCr;
  const pendingCr = !draft.cr && !correcting && draft.crInput.length === 10 ? draft.crInput : null;
  useEffect(() => {
    if (!pendingCr) return;
    const timer = window.setTimeout(
      () => latest.current.onDraftChange(submitCr(latest.current.draft)),
      500,
    );
    return () => window.clearTimeout(timer);
  }, [pendingCr]);

  /** The CR field goes away once the company is found; focus moves to the result. */
  const focusResult = (el: HTMLHeadingElement | null) => {
    if (el && document.activeElement === document.body) el.focus({ preventScroll: true });
  };

  const change = () => {
    if (found) setPrevious({ name: company.name, draft });
    onDraftChange({ ...typeCr(draft, ""), recordId: null });
  };

  const editCr = () => {
    if (company.status !== "found") return;
    setPrevious({ name: company.name, draft });
    setHeldCr(company.cr);
    onDraftChange(typeCr(draft, company.cr));
  };

  return (
    <div>
      {company.status !== "found" ? (
        <>
          {previous && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-secondary/60 py-1.5 pl-3.5 pr-1.5 text-[13px] text-muted-foreground">
              <span className="min-w-0 truncate">
                Changing from <bdi className="text-foreground">{previous.name}</bdi>
              </span>
              <button
                type="button"
                onClick={() => {
                  onDraftChange(previous.draft);
                  setPrevious(null);
                }}
                className={TEXT_BUTTON}
              >
                Undo
              </button>
            </div>
          )}
          <CompanyFinder
            {...props}
            state={company}
            correcting={correcting}
            onDraftChange={(next) => {
              setHeldCr(null);
              onDraftChange(next);
            }}
            onOpenPicker={() => setPickerOpen(true)}
          />
        </>
      ) : company.review ? (
        <CompanyCompare
          name={company.name}
          cr={company.cr}
          review={company.review}
          onChange={change}
          onEditCr={editCr}
        />
      ) : (
        <>
          <CompanyCard company={company} onChange={change} focusRef={focusResult} />
          <RecipientSection {...props} supplier={company.supplier} />
        </>
      )}

      <SupplierPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        suppliers={suppliers}
        onPick={(supplier) => {
          onDraftChange(pickSupplier(draft, supplier));
          setPrevious(null);
          setPickerOpen(false);
        }}
      />

      <PrototypePreview
        withDocument={!!draft.reading}
        needsCr={!found}
        onScenario={(index) => {
          const { reading, registryDown } = SUPPLIER_SCENARIOS[index];
          onSuppliersChange(SEED_SUPPLIERS);
          setPrevious(null);
          onDraftChange(draftFromReading(reading, SEED_SUPPLIERS, registryDown));
        }}
        onSampleCr={(cr) => onDraftChange(typeCr(draft, cr))}
      />
    </div>
  );
}

/** Prototype-only: step through what a PO can contain, or use a CR the sample registry knows. */
function PrototypePreview({
  withDocument,
  needsCr,
  onScenario,
  onSampleCr,
}: {
  withDocument: boolean;
  needsCr: boolean;
  onScenario: (index: number) => void;
  onSampleCr: (cr: string) => void;
}) {
  const [value, setValue] = useState<number | null>(null);
  const pill =
    "h-9 rounded-full border border-border bg-muted/40 px-3 text-[12px] font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-brand/25";
  const show = (index: number) => {
    setValue(index);
    onScenario(index);
  };
  const last = SUPPLIER_SCENARIOS.length - 1;
  const tryCr = value === null ? "1010223344" : SUPPLIER_SCENARIOS[value].tryCr;
  return (
    <div className="mt-8 border-t border-dashed border-border pt-4">
      <p className="text-[12px] text-muted-foreground">Prototype preview</p>
      <div className="mt-2 flex flex-col items-start gap-2 sm:flex-row sm:items-center">
        {(withDocument || value !== null) && (
          <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto sm:flex-1">
            <button
              type="button"
              aria-label="Previous use case"
              disabled={!value}
              onClick={() => show((value ?? 0) - 1)}
              className={cn(pill, "grid w-9 flex-none place-items-center px-0 disabled:opacity-40")}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <select
              aria-label="Prototype preview use case"
              value={value ?? ""}
              onChange={(e) => show(Number(e.target.value))}
              className={cn(pill, "min-w-0 flex-1 sm:max-w-[340px]")}
            >
              <option value="" disabled>
                Choose a use case
              </option>
              {SCENARIO_GROUPS.map(({ title }, group) => (
                <optgroup key={title} label={`${group + 1}. ${title}`}>
                  {SUPPLIER_SCENARIOS.map((s, i) =>
                    s.id.startsWith(`${group + 1}.`) ? (
                      <option key={s.id} value={i}>
                        {s.id} {s.label}
                      </option>
                    ) : null,
                  )}
                </optgroup>
              ))}
            </select>
            <button
              type="button"
              aria-label="Next use case"
              disabled={value === last}
              onClick={() => show(value === null ? 0 : value + 1)}
              className={cn(pill, "grid w-9 flex-none place-items-center px-0 disabled:opacity-40")}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
        {needsCr && tryCr && (
          <button
            type="button"
            onClick={() => onSampleCr(tryCr)}
            className={cn(pill, "flex-none tabular-nums")}
          >
            Try CR {tryCr}
          </button>
        )}
      </div>
    </div>
  );
}
