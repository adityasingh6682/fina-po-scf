import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  CircleCheck,
  CreditCard,
  FileText,
  Globe,
  MapPin,
  Share2,
  SquarePen,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Sidebar } from "@/components/Sidebar";
import { BillingActions, SendOrderSteps } from "@/components/SendOrderSteps";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { FinaButton } from "@/components/FinaButton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { CameraCapture } from "@/components/CameraCapture";
import { useIsMobile } from "@/hooks/use-mobile";
import { PoStepBar, PoStepRail } from "@/components/PoStepProgress";
import { PoUploadStep } from "@/components/PoUploadStep";
import {
  PoDocumentPanel,
  PoDocumentSheet,
  useCanDockDocument,
} from "@/components/PoDocumentViewer";
import { buildDocTerms, regionsForStep } from "@/components/po-doc-highlights";
import { PoSupplierStep } from "@/components/PoSupplierStep";
import {
  EMPTY_SUPPLIER_DRAFT,
  SEED_SUPPLIERS,
  confirmCompany,
  draftFromReading,
  hasUnsavedSupplier,
  isAddingRecipient,
  readSuppliers,
  resolveCompany,
  resolveRecipient,
  sampleReading,
  saveSupplier,
  selectSupplier,
  writeSuppliers,
  type SavedSupplier,
  type SupplierDraft,
} from "@/lib/po-supplier";
import { readPoFile } from "@/lib/pdf-text";
import type { PoDocument } from "@/lib/po-document";
import { PoDeliveryStep, EMPTY_DELIVERY, type DeliveryDetails } from "@/components/PoDeliveryStep";
import { PoOrderStep } from "@/components/PoOrderStep";
import {
  EMPTY_ORDER_DETAILS,
  VAT_RATE,
  isOrderDetailsValid,
  sampleFetchedOrderDetails,
  type PoOrderDetails,
} from "@/components/po-order-details";
import { PoRepaymentStep } from "@/components/PoRepaymentStep";
import {
  EMPTY_REPAYMENT_PLAN,
  computeTenureSummary,
  type RepaymentPlan,
} from "@/components/po-repayment-plan";
import { saveSubmittedPo } from "@/lib/submitted-pos";
import {
  isDeliveryDetailsValid,
  sampleFetchedDeliveryDetails,
} from "@/components/po-delivery-details";
import { PoReviewStep, type PoReviewSection } from "@/components/PoReviewStep";

export const Route = createFileRoute("/create-po")({
  head: () => ({
    meta: [
      { title: "Create Purchase Order — Fina" },
      {
        name: "description",
        content:
          "Upload your purchase order to auto-fill supplier, product and transaction details.",
      },
      { property: "og:title", content: "Create Purchase Order — Fina" },
      {
        property: "og:description",
        content:
          "Upload your purchase order to auto-fill supplier, product and transaction details.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { entry?: "manual" } =>
    s.entry === "manual" ? { entry: "manual" } : {},
  component: CreatePoPage,
});

/** `label` names the step in the progress rail; `cta` is the button that leads into it. */
const STEPS = [
  { label: "Upload PO", icon: Upload, cta: "" },
  { label: "Supplier Details", icon: FileText, cta: "Continue to Supplier" },
  { label: "Order Details", icon: SquarePen, cta: "Continue to Order" },
  { label: "Delivery Details", icon: MapPin, cta: "Continue to Delivery" },
  { label: "Repayment Plan", icon: CreditCard, cta: "Continue to Repayment" },
  { label: "Review & Submit", icon: CircleCheck, cta: "Review Purchase Order" },
];
const REVIEW_STEP = STEPS.length - 1;
const SECTION_STEP: Record<PoReviewSection, number> = {
  supplier: 1,
  order: 2,
  delivery: 3,
  repayment: 4,
};

/** A confirmation that slides up as a sheet on phones and opens as a dialog on larger screens. */
function ConfirmSheet({
  open,
  onOpenChange,
  title,
  description,
  body,
  confirm,
  cancel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  /** Anything that needs more than a sentence, shown under the description. */
  body?: ReactNode;
  /** The recommended action — listed first on phones, last on desktop. */
  confirm: ReactNode;
  cancel: ReactNode;
}) {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription className="leading-relaxed">{description}</DrawerDescription>
          </DrawerHeader>
          {body && <div className="px-4 pb-3 pt-2">{body}</div>}
          <DrawerFooter className="flex-col gap-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {confirm}
            {cancel}
          </DrawerFooter>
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
        {body && <div className="py-2">{body}</div>}
        <DialogFooter className="gap-3 sm:justify-end">
          {cancel}
          {confirm}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** One readable column for the header, steps, form and actions, however wide the window is. */
const FLOW_WIDTH = "mx-auto w-full max-w-[760px]";

function CreatePoPage() {
  const router = useRouter();
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [file, setFile] = useState<File | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  /** The uploaded document stays one tap away on every step after the upload. */
  const [docOpen, setDocOpen] = useState(false);
  const canDockDoc = useCanDockDocument();
  const isMobile = useIsMobile();
  const scrollRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { entry } = Route.useSearch();
  const [mode, setMode] = useState<"po" | "manual">(entry === "manual" ? "manual" : "po");
  const [step, setStep] = useState(entry === "manual" ? 1 : 0);
  /** A step's validation errors stay hidden until the user tries to continue. */
  const [reveal, setReveal] = useState(false);
  /** Set when a step was opened from the review, so its button leads straight back there. */
  const [returnToReview, setReturnToReview] = useState(false);
  /** Manual entry skips the Upload PO step, so the progress rail drops it. */
  const manualFlow = mode === "manual" && step > 0;
  const firstStep = entry === "manual" ? 1 : 0;
  const railSteps = manualFlow ? STEPS.slice(1) : STEPS;
  const railActive = manualFlow ? step - 1 : step;
  const [delivery, setDelivery] = useState<DeliveryDetails>(EMPTY_DELIVERY);
  const [orderDetails, setOrderDetails] = useState<PoOrderDetails>(EMPTY_ORDER_DETAILS);
  const [repayment, setRepayment] = useState<RepaymentPlan>(EMPTY_REPAYMENT_PLAN);
  useEffect(() => {
    const raw = window.sessionStorage.getItem("fina.recreatePo");
    if (!raw || entry !== "manual") return;
    window.sessionStorage.removeItem("fina.recreatePo");
    try {
      const draft = JSON.parse(raw) as {
        items: { sku: string; product: string; unit: number; qty: number; uom: string }[];
        tenor: string;
        paymentMode: string;
      };
      setOrderDetails({
        reference: "",
        date: "",
        items: draft.items.map((i, index) => ({
          ...i,
          id: `recreated-${index}`,
          unit: String(Math.round(i.unit * 100) / 100),
          qty: String(i.qty),
        })),
      });
      setRepayment({
        tenor: draft.tenor.startsWith("90") ? 90 : draft.tenor.startsWith("60") ? 60 : 30,
        paymentMode: draft.paymentMode === "Pay Before Delivery" ? "before" : "after",
      });
    } catch {
      /* A malformed preview draft leaves the manual form blank. */
    }
  }, [entry]);
  const orderSourceRef = useRef<File | null>(null);
  /** Saved suppliers and contacts, kept for the session so the next PO can reuse them. */
  const [suppliers, setSuppliers] = useState<SavedSupplier[]>(SEED_SUPPLIERS);
  useEffect(() => setSuppliers(readSuppliers()), []);
  const updateSuppliers = (list: SavedSupplier[]) => {
    setSuppliers(list);
    writeSuppliers(list);
  };
  const [supplierDraft, setSupplierDraft] = useState<SupplierDraft>(EMPTY_SUPPLIER_DRAFT);
  const supplierCompany = resolveCompany(supplierDraft, suppliers);
  const supplier = selectSupplier(supplierDraft, suppliers);
  /** A new recipient is saved first, and becomes a card like the others, before moving on. */
  const addingRecipient = step === 1 && isAddingRecipient(supplierDraft, suppliers);
  /** Set while the PO and the registry disagree and the user has to settle it. */
  const companyReview = supplierCompany.status === "found" ? supplierCompany.review : null;
  /** What was read from the uploaded PDF; null for photos, scans and unfamiliar layouts. */
  const [poDocument, setPoDocument] = useState<PoDocument | null>(null);
  const [readingPo, setReadingPo] = useState(false);
  const step0Ready = !!file && !readingPo;
  const isLast = step === REVIEW_STEP;
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [quitOpen, setQuitOpen] = useState(false);
  const [sentOpen, setSentOpen] = useState(false);
  const quitPo = () => {
    setQuitOpen(false);
    router.history.back();
  };
  const sendPo = () => {
    setConfirmSendOpen(false);
    const t = computeTenureSummary(
      orderDetails.items,
      repayment.tenor,
      orderDetails.pricesIncludeVat,
    );
    saveSubmittedPo({
      poNumber: orderDetails.reference.trim() || `PO-${Date.now()}`,
      submittedAt: new Date().toISOString(),
      orderDate: orderDetails.date,
      supplierName,
      tenorDays: repayment.tenor,
      paymentMode:
        repayment.paymentMode === "before" ? "Pay Before Delivery" : "Pay After Delivery",
      items: orderDetails.items.map((i) => ({
        sku: i.sku,
        product: i.product,
        // Submitted POs always carry prices before VAT, whichever way they were entered.
        unit: (Number(i.unit) || 0) / (orderDetails.pricesIncludeVat ? 1 + VAT_RATE : 1),
        qty: Number(i.qty) || 0,
        uom: i.uom,
      })),
      totals: {
        orderAmount: t.orderAmount,
        vat: t.vat,
        subtotal: t.subtotal,
        credit: t.creditCost,
        disbursement: t.netPayout,
        netPayable: t.totalRepayable,
      },
    });
    setSentOpen(true);
  };
  const viewPo = () => {
    setSentOpen(false);
    const ref = orderDetails.reference.trim() || `PO-${Date.now()}`;
    router.navigate({ to: "/po/$id", params: { id: ref }, search: { initiator: "self" } });
  };
  /** Share the submitted PO with the supplier: native share sheet where available, otherwise copy the link. */
  const sharePoLink = async () => {
    const ref = orderDetails.reference.trim() || "purchase-order";
    const link = `${window.location.origin}/po/${encodeURIComponent(ref)}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `Purchase order ${ref}`,
          text: `${supplierName}, please review and respond to purchase order ${ref}.`,
          url: link,
        });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      toast.success(`Share link copied — send it to ${supplierName}`);
    } catch {
      toast.message("Share link", { description: link });
    }
  };
  const supplierName = supplier?.company ?? "your supplier";
  /** The one thing left for the buyer to do once the order is sent. */
  const billingReminder = (
    <div className="min-w-0 border-t border-border pt-5 text-center">
      <p className="text-[15px] font-semibold text-foreground">
        Next, share FINA's billing details
      </p>
      <p className="mt-1 text-balance break-words text-[14px] leading-relaxed text-muted-foreground">
        {supplierName} must make the tax invoice out to FINA, not to your company.
      </p>
      <BillingActions
        supplierPhone={supplier?.phone}
        poReference={orderDetails.reference}
        className="mt-3 justify-center"
      />
    </div>
  );

  const canNext =
    step === 0
      ? step0Ready
      : step === 1
        ? !!supplier || !!companyReview
        : step === 2
          ? isOrderDetailsValid(orderDetails)
          : step === 3
            ? isDeliveryDetailsValid(delivery)
            : true;
  /** The bottom action names where it leads; the supplier step first settles which company it is. */
  const nextLabel = readingPo
    ? "Reading your PO…"
    : isLast
      ? "Send to Supplier"
      : step === 1 && companyReview
        ? companyReview.kind === "duplicate"
          ? "Use This Supplier"
          : "Confirm Company"
        : addingRecipient
          ? "Save Recipient"
          : step === 1 && supplier && hasUnsavedSupplier(supplierDraft, suppliers)
            ? "Save and Continue"
            : returnToReview
              ? "Back to Review"
              : STEPS[step + 1].cta;

  const stepCopy: { title: string; description: string } = [
    {
      title: "Upload your purchase order",
      description: "We'll fill in the supplier, order and delivery details from it.",
    },
    {
      title: "Supplier details",
      description: manualFlow
        ? "Choose the company and who gets the order."
        : "Confirm the company and who gets the order.",
    },
    {
      title: "Order details",
      description: manualFlow
        ? "Enter the purchase order reference, date and the items you're ordering."
        : "Check the details from your PO.",
    },
    {
      title: "Delivery details",
      description: manualFlow
        ? "Enter where this purchase order should be delivered."
        : "Check where and when this order should arrive.",
    },
    {
      title: "Repayment plan",
      description: "Choose how long you need to repay and when your supplier is paid.",
    },
    {
      title: "Review purchase order",
      description: "Check everything before you send it to your supplier.",
    },
  ][step];

  const goBack = () => {
    setReveal(false);
    setReturnToReview(false);
    setStep((s) => Math.max(s - 1, firstStep));
  };
  /** Open an earlier step directly — from the progress rail or a review section's Edit. */
  const jumpTo = (target: number) => {
    setReveal(false);
    setReturnToReview(step === REVIEW_STEP && target < REVIEW_STEP);
    setStep(target);
  };
  const startManual = () => {
    setFile(null);
    setMode("manual");
    setReveal(false);
    setReturnToReview(false);
    setStep(1);
  };
  const addFile = (f: File | null) => {
    setFile(f);
    if (f) {
      setMode("po");
      setReveal(false);
    }
  };
  /** A blocked action scrolls to, and focuses, the first thing that still needs fixing. */
  const focusFirstInvalid = () => {
    window.setTimeout(() => {
      const invalid = scrollRef.current?.querySelectorAll<HTMLElement>(
        '[aria-invalid="true"], [data-invalid="true"]',
      );
      // Line items exist as a table and as cards; only the visible one can take focus.
      const el = Array.from(invalid ?? []).find((node) => node.offsetParent !== null);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.focus({ preventScroll: true });
    }, 80);
  };
  const goNext = () => {
    if (readingPo) return;
    if (!canNext) {
      setReveal(true);
      focusFirstInvalid();
      return;
    }
    setReveal(false);
    if (step === 1) {
      if (companyReview) {
        setSupplierDraft(confirmCompany(supplierDraft, companyReview));
        return;
      }
      const saved = saveSupplier(supplierDraft, suppliers);
      setSupplierDraft(saved.draft);
      updateSuppliers(saved.suppliers);
      if (addingRecipient) return;
    }
    if (isLast) {
      setConfirmSendOpen(true);
      return;
    }
    if (returnToReview) {
      setReturnToReview(false);
      setStep(REVIEW_STEP);
      return;
    }
    setStep((s) => Math.min(s + 1, REVIEW_STEP));
  };

  // Every step starts at its top, with focus on its heading for keyboard and screen-reader users.
  const firstRender = useRef(true);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  // Fill every step once per uploaded file; step navigation must not overwrite edits.
  // A readable PO supplies its own values, blanks included. Only a file that can't be
  // read falls back to the prototype's sample details.
  useEffect(() => {
    const source = mode === "po" ? file : null;
    if (source === orderSourceRef.current) return;
    orderSourceRef.current = source;
    setPoDocument(null);
    setSupplierDraft(EMPTY_SUPPLIER_DRAFT);
    setOrderDetails(EMPTY_ORDER_DETAILS);
    setDelivery(EMPTY_DELIVERY);
    setReadingPo(!!source);
    if (!source) return;
    void readPoFile(source).then((doc) => {
      if (orderSourceRef.current !== source) return;
      const saved = readSuppliers();
      setPoDocument(doc);
      setSupplierDraft(
        draftFromReading(doc ? doc.supplier : sampleReading(source.name, saved), saved),
      );
      setOrderDetails(
        !doc
          ? sampleFetchedOrderDetails()
          : {
              reference: doc.reference,
              date: doc.date,
              items: doc.items.length
                ? doc.items.map((item, i) => ({ ...item, id: `po-${i + 1}` }))
                : EMPTY_ORDER_DETAILS.items,
            },
      );
      setDelivery(doc ? doc.delivery : sampleFetchedDeliveryDetails());
      setReadingPo(false);
    });
  }, [file, mode]);

  /** The document the details came from; the upload step already shows it inline. */
  const sourceDoc = mode === "po" && step > 0 ? file : null;
  /** What this step asks the user to check, to be pointed out in the document. */
  const docTerms = useMemo(() => {
    const company = resolveCompany(supplierDraft, suppliers);
    const saved = company.status === "found" ? company.supplier : null;
    const recipient = resolveRecipient(supplierDraft, saved);
    const contact =
      recipient.contacts.find((c) => c.id === recipient.selected) ?? recipient.newContact;
    return buildDocTerms(step, {
      supplier: {
        // The PO may print a different name from the registry, so look for its own wording.
        company: supplierDraft.reading?.company || (company.status === "found" ? company.name : ""),
        cr: supplierDraft.crInput,
        contact: contact.name,
        phone: contact.phone,
      },
      order: orderDetails,
      delivery,
    });
  }, [step, supplierDraft, suppliers, orderDetails, delivery]);
  const docRegions = useMemo(
    () => (poDocument ? regionsForStep(step, poDocument.regions) : null),
    [step, poDocument],
  );
  const stepCount = `Step ${railActive + 1} of ${railSteps.length}`;
  const canGoBack = step > firstStep;

  return (
    <div className="flex h-dvh overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        {/* Phones: a focused flow header replaces the app chrome — back, where you are, and a way out. */}
        <header className="flex-none border-b border-border bg-glass-tint pt-[env(safe-area-inset-top)] backdrop-blur-xl md:hidden">
          <div className="flex h-14 items-center gap-1 px-1.5">
            <button
              type="button"
              aria-label={canGoBack ? "Back to previous step" : "Close"}
              onClick={() => (canGoBack ? goBack() : setQuitOpen(true))}
              className="grid h-11 w-11 flex-none place-items-center rounded-full text-foreground outline-none transition-colors hover:bg-foreground/5 focus-visible:bg-foreground/5"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[15px] font-semibold leading-tight">
                New Purchase Order
              </h1>
              <p className="mt-0.5 truncate text-[12px] leading-tight text-muted-foreground">
                {stepCount} · {railSteps[railActive].label}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close and discard"
              onClick={() => setQuitOpen(true)}
              className="grid h-11 w-11 flex-none place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:bg-foreground/5"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="px-4 pb-3">
            <PoStepBar steps={railSteps} active={railActive} />
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <div className="flex min-w-0 flex-1 flex-col">
            <div
              ref={scrollRef}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 md:px-8 md:py-6"
            >
              <div className={FLOW_WIDTH}>
                <div className="mb-7 hidden items-center justify-between gap-3 border-b border-border pb-4 md:flex">
                  <h1 className="text-2xl font-bold">Create New Purchase Order (PO)</h1>
                  <div className="flex flex-none items-center gap-2">
                    <FinaButton variant="tertiary" size="md">
                      <Globe className="h-4 w-4" /> عربي
                    </FinaButton>
                    <FinaButton variant="tertiary" size="md" onClick={() => setQuitOpen(true)}>
                      <X className="h-4 w-4" /> Cancel
                    </FinaButton>
                  </div>
                </div>

                <div className="mb-8 hidden md:block">
                  <PoStepRail
                    steps={railSteps}
                    active={railActive}
                    onSelect={(i) => jumpTo(manualFlow ? i + 1 : i)}
                  />
                </div>

                <div
                  key={step}
                  className="min-w-0 animate-in fade-in-0 slide-in-from-bottom-1 duration-200"
                >
                  <div className="mb-4 md:mb-5">
                    <div className="flex items-center justify-between gap-3">
                      <h2
                        ref={headingRef}
                        tabIndex={-1}
                        className="min-w-0 text-[20px] font-semibold leading-tight outline-none md:text-[22px]"
                      >
                        {stepCopy.title}
                      </h2>
                      {sourceDoc && (
                        <button
                          type="button"
                          aria-pressed={docOpen}
                          onClick={() => setDocOpen((open) => !open)}
                          className="inline-flex h-9 flex-none items-center gap-1.5 rounded-full border border-brand/50 bg-card px-3 text-[13px] font-semibold text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-brand/25"
                        >
                          <FileText className="h-4 w-4 text-brand" />
                          {docOpen && canDockDoc ? "Hide Uploaded File" : "View Uploaded File"}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">
                      {stepCopy.description}
                    </p>
                  </div>

                  {step === 4 ? (
                    <PoRepaymentStep
                      items={orderDetails.items}
                      pricesIncludeVat={orderDetails.pricesIncludeVat}
                      value={repayment}
                      onChange={setRepayment}
                    />
                  ) : (
                    <section className="glass-card rounded-2xl p-4 sm:p-6">
                      {step === 0 && (
                        <PoUploadStep
                          file={file}
                          onFile={addFile}
                          onManual={startManual}
                          onOpenCamera={() => setCameraOpen(true)}
                          revealErrors={reveal && !step0Ready}
                        />
                      )}
                      {step === 1 && (
                        <PoSupplierStep
                          draft={supplierDraft}
                          onDraftChange={(next) => {
                            // A different company is a fresh start, so old errors go with the old one.
                            if (
                              next.cr !== supplierDraft.cr ||
                              next.reading !== supplierDraft.reading
                            )
                              setReveal(false);
                            setSupplierDraft(next);
                          }}
                          suppliers={suppliers}
                          onSuppliersChange={updateSuppliers}
                          revealErrors={reveal}
                        />
                      )}
                      {step === 2 && (
                        <PoOrderStep
                          value={orderDetails}
                          onChange={setOrderDetails}
                          revealErrors={reveal}
                        />
                      )}
                      {step === 3 && (
                        <PoDeliveryStep
                          value={delivery}
                          onChange={setDelivery}
                          manualEntry={manualFlow}
                          fetched={poDocument?.delivery}
                          revealErrors={reveal}
                        />
                      )}
                      {step === 5 && (
                        <PoReviewStep
                          supplier={supplier}
                          delivery={delivery}
                          order={orderDetails}
                          repayment={repayment}
                          onEdit={(section) => jumpTo(SECTION_STEP[section])}
                        />
                      )}
                    </section>
                  )}
                </div>
              </div>
            </div>
            {/* One primary action per step, always within reach and lined up with the form. */}
            <footer className="flex-none border-t border-border bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-8 md:py-3">
              <div className={FLOW_WIDTH}>
                <div className="flex min-w-0 items-center gap-3 md:justify-end">
                  {canGoBack && (
                    <FinaButton
                      variant="tertiary"
                      size="md"
                      aria-label="Back to previous step"
                      onClick={goBack}
                      className="h-[50px] w-[50px] flex-none px-0 md:h-11 md:w-auto md:px-5"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span className="hidden md:inline">Back</span>
                    </FinaButton>
                  )}
                  <FinaButton
                    variant="primary"
                    size="md"
                    muted={!canNext}
                    onClick={goNext}
                    className="h-[50px] min-w-0 flex-1 px-4 md:h-11 md:min-w-[200px] md:flex-none md:px-6"
                  >
                    <span className="truncate">{nextLabel}</span>
                    {!readingPo && !addingRecipient && <ChevronRight className="h-4 w-4" />}
                  </FinaButton>
                </div>
              </div>
            </footer>
          </div>
          {sourceDoc && docOpen && canDockDoc && (
            <PoDocumentPanel
              file={sourceDoc}
              onClose={() => setDocOpen(false)}
              regions={docRegions}
              terms={docTerms}
              focusKey={step}
            />
          )}
        </div>

        {sourceDoc && !canDockDoc && (
          <PoDocumentSheet
            file={sourceDoc}
            open={docOpen}
            onOpenChange={setDocOpen}
            regions={docRegions}
            terms={docTerms}
            focusKey={step}
          />
        )}

        <ConfirmSheet
          open={confirmSendOpen}
          onOpenChange={setConfirmSendOpen}
          title={`Send to ${supplierName}?`}
          description="Here's what happens next."
          body={
            <SendOrderSteps
              supplierName={supplierName}
              contactName={supplier?.contact}
              supplierPhone={supplier?.phone}
              poReference={orderDetails.reference}
            />
          }
          confirm={
            <FinaButton
              variant="primary"
              size="md"
              className="h-[50px] w-full md:h-10 md:w-auto"
              onClick={sendPo}
            >
              Send to Supplier
            </FinaButton>
          }
          cancel={
            <FinaButton
              variant="tertiary"
              size="md"
              className="h-[50px] w-full border-transparent bg-transparent md:h-10 md:w-auto"
              onClick={() => setConfirmSendOpen(false)}
            >
              Keep Reviewing
            </FinaButton>
          }
        />

        <ConfirmSheet
          open={quitOpen}
          onOpenChange={setQuitOpen}
          title="Discard this purchase order?"
          description={`You're on step ${railActive + 1} of ${railSteps.length}. If you leave now, the details you've entered won't be saved.`}
          confirm={
            <FinaButton
              variant="primary"
              size="md"
              className="h-[50px] w-full md:h-10 md:w-auto"
              onClick={() => setQuitOpen(false)}
            >
              Continue Creating PO
            </FinaButton>
          }
          cancel={
            <FinaButton
              variant="tertiary"
              size="md"
              className="h-[50px] w-full text-destructive md:h-10 md:w-auto"
              onClick={quitPo}
            >
              Discard and Leave
            </FinaButton>
          }
        />

        {isMobile ? (
          <Drawer open={sentOpen} onOpenChange={setSentOpen}>
            <DrawerContent>
              <DrawerHeader className="text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success text-success-foreground">
                  <Check className="h-8 w-8" strokeWidth={2.5} />
                </span>
                <DrawerTitle className="mt-5 text-[18px] font-bold text-foreground">
                  Order submitted successfully
                </DrawerTitle>
                <DrawerDescription className="mt-2 min-w-0 break-words text-[14px] leading-relaxed">
                  Your purchase order has been sent to {supplierName} for review. You'll be notified
                  once they take action.
                </DrawerDescription>
              </DrawerHeader>
              <div className="px-4 pb-3 pt-1">{billingReminder}</div>
              <DrawerFooter className="gap-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
                <FinaButton
                  variant="primary"
                  size="md"
                  className="h-auto min-h-10 w-full min-w-0 whitespace-normal py-2"
                  onClick={sharePoLink}
                >
                  <Share2 className="h-4 w-4" /> Share Order Link
                </FinaButton>
                <FinaButton
                  variant="secondary"
                  size="md"
                  className="h-auto min-h-10 w-full min-w-0 whitespace-normal py-2"
                  onClick={viewPo}
                >
                  View Purchase Order
                </FinaButton>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        ) : (
          <Dialog open={sentOpen} onOpenChange={setSentOpen}>
            <DialogContent className="w-[calc(100%-2rem)] max-w-[600px] grid-cols-[minmax(0,1fr)]">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success text-success-foreground">
                <Check className="h-8 w-8" strokeWidth={2.5} />
              </span>
              <DialogHeader className="min-w-0 items-center text-center sm:text-center">
                <DialogTitle className="text-[18px] font-bold text-foreground">
                  Order submitted successfully
                </DialogTitle>
                <DialogDescription className="mt-1 w-full min-w-0 break-words text-[14px] leading-relaxed">
                  Your purchase order has been sent to {supplierName} for review. You'll be notified
                  once they take action.
                </DialogDescription>
              </DialogHeader>
              <div className="py-2">{billingReminder}</div>
              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                <FinaButton
                  variant="primary"
                  size="md"
                  className="h-auto min-h-10 w-full min-w-0 whitespace-normal py-2"
                  onClick={sharePoLink}
                >
                  <Share2 className="h-4 w-4" /> Share Order Link
                </FinaButton>
                <FinaButton
                  variant="secondary"
                  size="md"
                  className="h-auto min-h-10 w-full min-w-0 whitespace-normal py-2"
                  onClick={viewPo}
                >
                  View Purchase Order
                </FinaButton>
              </div>
            </DialogContent>
          </Dialog>
        )}

        <CameraCapture
          open={cameraOpen}
          onOpenChange={setCameraOpen}
          onCapture={(f) => {
            addFile(f);
            setCameraOpen(false);
          }}
        />
      </main>
    </div>
  );
}
