import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, Check, ChevronLeft, FileText, Loader2, Paperclip, Sparkles, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { FinaButton } from "@/components/FinaButton";
import { Field } from "@/components/FormField";
import { FilePreview } from "@/components/FilePreview";
import { CameraCapture } from "@/components/CameraCapture";
import { LockedSupplierBanner, REQUIREMENT_METHODS } from "@/components/NetworkBits";
import { RequirementItems, sar } from "@/components/RequirementItems";
import { SavedAddressPicker } from "@/components/SavedAddressPicker";
import { useIsMobile } from "@/hooks/use-mobile";
import { findNetworkSupplier } from "@/lib/fina-network";
import {
  NOTES_MAX,
  emptyRequirementDraft,
  emptyRequirementItem,
  estimateTotal,
  findRequirement,
  isRequirementValid,
  sampleQuotationItems,
  saveNewRequirement,
  saveResubmission,
  validateRequirement,
  type RequirementDraft,
} from "@/lib/requirements";
import {
  lastUsedAddress,
  markLastUsed,
  readSavedAddresses,
  writeSavedAddresses,
  type SavedAddress,
} from "@/lib/saved-addresses";

type ShareSearch = { supplier?: string; edit?: string; method?: "upload" | "manual" };
const DESCRIPTION = "Share the items you need to buy with FINA, by uploading a quotation or entering them manually.";

export const Route = createFileRoute("/share-requirement")({
  head: () => ({
    meta: [
      { title: "Share Requirement — FINA Network" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Share Requirement — FINA Network" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): ShareSearch => {
    const out: ShareSearch = {};
    const supplier = search["supplier"];
    if (typeof supplier === "string" && supplier) out.supplier = supplier;
    const edit = search["edit"];
    if (typeof edit === "string" && edit) out.edit = edit;
    const method = search["method"];
    if (method === "upload" || method === "manual") out.method = method;
    return out;
  },
  component: ShareRequirementPage,
});

type Step = "pick" | "upload" | "form";
type Notice = { tone: "ok" | "warn"; text: string } | null;

function formatSize(b: number) {
  return b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;
}

function ShareRequirementPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const editId = search.edit ?? null;

  const [step, setStep] = useState<Step>(editId || search.method === "manual" ? "form" : search.method === "upload" ? "upload" : "pick");
  const [draft, setDraft] = useState<RequirementDraft>(() => emptyRequirementDraft(search.supplier ?? null, null, "first"));
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [editRef, setEditRef] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  /** Remounts the item list when its contents are replaced wholesale. */
  const [itemsKey, setItemsKey] = useState(0);

  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [reading, setReading] = useState(false);
  /** Prototype switch: what the quotation reader returns. */
  const [readable, setReadable] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  // Saved addresses and (when editing) the stored request are browser-only.
  useEffect(() => {
    const saved = readSavedAddresses();
    setAddresses(saved);
    if (editId) {
      const existing = findRequirement(editId);
      if (!existing) {
        setMissing(true);
        return;
      }
      setEditRef(existing.ref);
      setDraft({
        supplierId: existing.supplierId,
        title: existing.title,
        expectedDeliveryDate: existing.expectedDeliveryDate,
        addressId: saved.some((a) => a.id === existing.addressId) ? existing.addressId : (lastUsedAddress(saved)?.id ?? null),
        docName: existing.docName,
        notes: existing.notes,
        items: existing.items,
      });
      setItemsKey((k) => k + 1);
    } else {
      setDraft((d) => (d.addressId ? d : { ...d, addressId: lastUsedAddress(saved)?.id ?? null }));
    }
  }, [editId]);

  const supplier = findNetworkSupplier(draft.supplierId);
  const errors = validateRequirement(draft);
  const valid = isRequirementValid(draft);
  const total = estimateTotal(draft.items);
  const missingCount =
    (errors.items ? 1 : 0) + Object.values(errors.itemErrors).reduce((n, e) => n + Object.keys(e).length, 0) + (errors.notes ? 1 : 0);

  const exitTo = () =>
    editId
      ? navigate({ to: "/requirement/$id", params: { id: editId } })
      : supplier
        ? navigate({ to: "/network-supplier/$id", params: { id: supplier.id } })
        : navigate({ to: "/fina-network" });

  const updateAddresses = (list: SavedAddress[]) => {
    setAddresses(list);
    writeSavedAddresses(list);
  };

  const readQuotation = () => {
    if (!file || reading) return;
    setReading(true);
    timerRef.current = window.setTimeout(() => {
      setReading(false);
      if (readable) {
        const items = sampleQuotationItems();
        setDraft((d) => ({ ...d, docName: file.name, items }));
        setNotice({ tone: "ok", text: `We filled in ${items.length} items from your quotation. Review and edit them before submitting.` });
      } else {
        setDraft((d) => ({ ...d, docName: file.name }));
        setNotice({ tone: "warn", text: "We couldn't read this file. It stays attached to your request — please enter the items below." });
      }
      setItemsKey((k) => k + 1);
      setReveal(false);
      setStep("form");
    }, 1200);
  };

  const submit = () => {
    if (!valid) {
      setReveal(true);
      return;
    }
    if (draft.addressId) updateAddresses(markLastUsed(addresses, draft.addressId));
    if (editId) {
      const updated = saveResubmission(editId, draft);
      if (!updated) return;
      toast.success("Request updated and resubmitted");
      navigate({ to: "/requirement/$id", params: { id: updated.id } });
      return;
    }
    const created = saveNewRequirement(draft);
    toast.success("Requirement shared with FINA");
    navigate({ to: "/requirement/$id", params: { id: created.id } });
  };

  const submitLabel = editId ? "Update & Resubmit Request" : "Submit Requirement";
  const submitButton = (
    <FinaButton fullWidth={isMobile} muted={!valid} onClick={submit}>
      {submitLabel}
    </FinaButton>
  );

  if (missing) {
    return (
      <PageShell>
        <div className="mx-auto mt-16 max-w-md text-center">
          <h1 className="text-xl font-bold">Request not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">We couldn't find the request you wanted to edit.</p>
          <Link to="/fina-network" search={{ tab: "requests" }} className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">
            Back to My Requests
          </Link>
        </div>
      </PageShell>
    );
  }

  const heading =
    step === "form" ? "Requirement Details" : supplier ? "Request a Quote" : "Share Purchasing Requirement";
  const subheading =
    step === "pick"
      ? "Choose how you'd like to share your items."
      : step === "upload"
        ? "Upload a quotation or item list and we'll fill in the items for you."
        : "Enter your expected delivery date and the items you need.";

  return (
    <PageShell
      pinnedBottom
      actionBar={
        step === "form" ? (
          submitButton
        ) : step === "upload" ? (
          <FinaButton fullWidth muted={!file} disabled={reading} onClick={readQuotation}>
            {reading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {reading ? "Reading quotation…" : "Continue"}
          </FinaButton>
        ) : undefined
      }
    >
      <nav aria-label="Breadcrumb" className="mb-3 hidden items-center gap-2 text-sm md:flex">
        <Link to="/fina-network" className="text-muted-foreground hover:text-foreground">
          FINA Network
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium">{editRef ? `Edit ${editRef}` : supplier ? "Request Quote" : "Share Requirement"}</span>
      </nav>

      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <button type="button" aria-label="Back" onClick={exitTo} className="-ml-1 mt-0.5 flex-none p-1 text-foreground md:hidden">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold md:text-2xl">{heading}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{subheading}</p>
          </div>
        </div>
        {step === "form" && !editId && !draft.docName && (
          <FinaButton variant="tertiary" size="md" className="hidden md:inline-flex" onClick={() => setStep("upload")}>
            <Upload className="h-4 w-4" /> Upload Quotation Instead
          </FinaButton>
        )}
      </div>

      <div className="mx-auto max-w-[1100px]">
        {supplier && <LockedSupplierBanner supplier={supplier} className="mb-4" />}

        {step === "pick" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {REQUIREMENT_METHODS.map((o) => (
              <div
                key={o.method}
                className={`relative flex flex-col rounded-xl border p-5 ${
                  o.recommended ? "border-brand/50 bg-[#D4FA7C]/10" : "border-border bg-card"
                }`}
              >
                {o.recommended && (
                  <span className="absolute right-0 top-0 rounded-bl-lg rounded-tr-xl bg-[#4D7C0F] px-2.5 py-1 text-[11px] font-semibold text-white">
                    Recommended
                  </span>
                )}
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#D4FA7C]/40 text-brand dark:bg-[#D4FA7C]/15">
                  <o.icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-[16px] font-semibold">{o.title}</h2>
                <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{o.desc}</p>
                <ul className="mt-4 hidden space-y-2 md:block">
                  {o.points.map((p) => (
                    <li key={p} className="flex items-center gap-2 text-[13px]">
                      <Check className="h-4 w-4 text-brand" /> {p}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-5">
                  <FinaButton
                    variant={o.recommended ? "primary" : "secondary"}
                    fullWidth
                    onClick={() => setStep(o.method === "upload" ? "upload" : "form")}
                  >
                    {o.cta}
                  </FinaButton>
                </div>
              </div>
            ))}
          </div>
        )}

        {step === "upload" && (
          <section className="glass-card rounded-2xl p-4 sm:p-6">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div>
                <h2 className="text-[18px] font-semibold">Upload Quotation to Auto-fill</h2>
                <p className="mt-2 text-[14px] text-muted-foreground">
                  Automatically extract item names, quantities and prices. Supports PDF, PNG and JPG.
                </p>
              </div>
              <div
                role="group"
                aria-label="Prototype: quotation reading result"
                className="flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-card/70 p-0.5 text-[11px] opacity-70 hover:opacity-100"
              >
                {(
                  [
                    { value: true, label: "Read" },
                    { value: false, label: "Unread" },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    aria-pressed={readable === o.value}
                    onClick={() => setReadable(o.value)}
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      readable === o.value ? "bg-foreground/10 text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              aria-label="Quotation file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setFile(f);
                e.target.value = "";
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setFile(f);
                e.target.value = "";
              }}
            />

            {file ? (
              <div className="mt-6">
                <div className="overflow-hidden rounded-xl border border-border bg-secondary">
                  <FilePreview key={`${file.name}-${file.size}`} file={file} className="h-[150px] w-full sm:h-[190px]" />
                </div>
                <div className="mt-3 flex items-center gap-2 px-1">
                  <FileText className="h-4 w-4 flex-none text-brand" />
                  <p className="min-w-0 flex-1 truncate text-[14px] font-medium text-brand">{file.name}</p>
                  <span className="flex-none text-[12px] text-muted-foreground">{formatSize(file.size)}</span>
                  <button
                    type="button"
                    aria-label="Delete file"
                    disabled={reading}
                    onClick={() => setFile(null)}
                    className="flex h-8 w-8 flex-none items-center justify-center rounded-lg text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) setFile(f);
                }}
                className={`mt-6 flex min-h-[190px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-4 py-6 text-center transition-colors ${
                  drag ? "border-brand bg-[#D4FA7C]/15 dark:bg-[#D4FA7C]/10" : "border-border bg-card"
                }`}
              >
                <p className="hidden text-[14px] text-muted-foreground md:block">Drag and drop files here to upload</p>
                <div className="hidden items-center gap-6 md:flex">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="inline-flex items-center gap-2 text-[14px] font-semibold text-brand hover:underline"
                  >
                    <Upload className="h-4 w-4" /> Upload file
                  </button>
                  <span aria-hidden className="h-4 w-px bg-border" />
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    className="inline-flex items-center gap-2 text-[14px] font-semibold text-brand hover:underline"
                  >
                    <Camera className="h-4 w-4" /> Take a photo
                  </button>
                </div>
                <div className="grid w-full grid-cols-1 gap-3 md:hidden">
                  <FinaButton onClick={() => cameraInputRef.current?.click()}>
                    <Camera className="h-4 w-4" /> Take a photo
                  </FinaButton>
                  <FinaButton variant="secondary" onClick={() => inputRef.current?.click()}>
                    <Upload className="h-4 w-4" /> Upload Quotation
                  </FinaButton>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse items-stretch gap-3 border-t border-border pt-5 md:flex-row md:items-center md:justify-between">
              <button
                type="button"
                disabled={reading}
                onClick={() => setStep("form")}
                className="text-sm font-semibold text-brand hover:underline disabled:opacity-50"
              >
                Enter items manually instead
              </button>
              <div className="hidden gap-3 md:flex">
                <FinaButton variant="secondary" disabled={reading} onClick={exitTo}>
                  Cancel
                </FinaButton>
                <FinaButton muted={!file} disabled={reading} onClick={readQuotation}>
                  {reading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {reading ? "Reading quotation…" : "Continue"}
                </FinaButton>
              </div>
            </div>
          </section>
        )}

        {step === "form" && (
          <section className="glass-card rounded-2xl p-4 sm:p-6">
            {notice && (
              <div
                role="status"
                className={`mb-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
                  notice.tone === "ok" ? "border-brand/30 bg-brand/10" : "border-badge-alert-fg/30 bg-badge-alert text-badge-alert-fg"
                }`}
              >
                {notice.tone === "ok" ? (
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span className="min-w-0 flex-1">{notice.text}</span>
              </div>
            )}

            {draft.docName && (
              <div className="mb-5 flex items-center gap-2 rounded-xl border border-border bg-secondary/60 px-4 py-2.5 text-sm">
                <Paperclip className="h-4 w-4 shrink-0 text-brand" />
                <span className="min-w-0 flex-1 truncate">
                  <span className="text-muted-foreground">Attached quotation: </span>
                  <span className="font-medium">{draft.docName}</span>
                </span>
                <button
                  type="button"
                  aria-label="Remove attached quotation"
                  onClick={() => {
                    setDraft({ ...draft, docName: null });
                    setFile(null);
                    setNotice(null);
                  }}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Requirement Title"
                optional
                placeholder="e.g. Q1 Office Equipment Restock"
                value={draft.title}
                onChange={(title) => setDraft({ ...draft, title })}
              />
              <Field
                label="Expected Delivery Date"
                optional
                type="date"
                hint="One date for the whole request."
                value={draft.expectedDeliveryDate}
                onChange={(expectedDeliveryDate) => setDraft({ ...draft, expectedDeliveryDate })}
              />
            </div>

            <div className="mt-7">
              <RequirementItems
                key={itemsKey}
                items={draft.items}
                onChange={(items) => setDraft({ ...draft, items })}
                errors={errors}
                revealErrors={reveal}
              />
              {draft.items.length === 0 && (
                <div className="text-center">
                  <FinaButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setDraft({ ...draft, items: [emptyRequirementItem(crypto.randomUUID())] });
                      setItemsKey((k) => k + 1);
                    }}
                  >
                    Add first item
                  </FinaButton>
                </div>
              )}
            </div>

            <div className="mt-7">
              <SavedAddressPicker
                addresses={addresses}
                selectedId={draft.addressId}
                onSelect={(addressId) => setDraft((d) => ({ ...d, addressId }))}
                onAddressesChange={updateAddresses}
              />
            </div>

            <div className="mt-7">
              <label htmlFor="req-notes" className="block text-[14px] font-semibold">
                Additional Notes <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <textarea
                id="req-notes"
                rows={3}
                maxLength={NOTES_MAX}
                placeholder="Preferred brands, quality specs, or delivery notes..."
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                className="mt-2 w-full rounded-xl border border-border bg-card px-4 py-3 text-[15px] outline-none placeholder:text-muted-foreground/70 focus:border-brand/60 focus-visible:ring-2 focus-visible:ring-brand/25"
              />
              <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
                {draft.notes.length} / {NOTES_MAX}
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-4 border-t border-border pt-5 md:flex-row md:items-end md:justify-between">
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">Estimated requirement total</p>
                <p className="mt-1 text-lg font-semibold tabular-nums" data-testid="estimate-total">
                  {total.min === null || total.max === null
                    ? "Open to supplier pricing"
                    : total.min === total.max
                      ? sar(total.min)
                      : `${sar(total.min)} – ${sar(total.max)}`}
                </p>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  {missingCount > 0
                    ? `Complete all required fields to continue (${missingCount} remaining).`
                    : total.min !== null && total.unpriced > 0
                      ? `Excludes ${total.unpriced} item${total.unpriced === 1 ? "" : "s"} open to supplier pricing.`
                      : "Ready to submit."}
                </p>
              </div>
              <div className="hidden shrink-0 gap-3 md:flex">
                <FinaButton variant="secondary" onClick={exitTo}>
                  Cancel
                </FinaButton>
                {submitButton}
              </div>
            </div>
          </section>
        )}
      </div>

      <CameraCapture
        open={cameraOpen}
        onOpenChange={setCameraOpen}
        onCapture={(f) => {
          setFile(f);
          setCameraOpen(false);
        }}
      />
    </PageShell>
  );
}
