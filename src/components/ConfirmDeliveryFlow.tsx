import { useState } from "react";
import { ChevronRight, Check, Zap } from "lucide-react";
import { PoUploadField as UploadField } from "@/components/PoUploadField";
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
import { Checkbox } from "@/components/ui/checkbox";
import { FinaButton } from "@/components/FinaButton";
import { useIsMobile } from "@/hooks/use-mobile";

function money(n: number) {
  return `SAR ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function ConfirmDeliveryFlow({
  open,
  onOpenChange,
  poNumber,
  supplierName,
  totals,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poNumber: string;
  supplierName: string;
  totals: { orderAmount: number; credit: number; netPayable: number; disbursement: number };
}) {
  const isMobile = useIsMobile();
  const [pod, setPod] = useState<File | null>(null);
  const [invoice, setInvoice] = useState<File | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const ready = !!pod && !!invoice && confirmed;

  const reset = () => {
    setPod(null);
    setInvoice(null);
    setConfirmed(false);
  };

  const nextSteps = [
    "Payment will be processed to the supplier.",
    "The supplier will receive a notification confirming the payment initiation.",
    "Your repayment schedule will commence once payment is completed.",
  ];

  const successOverlay = isMobile ? (
    <Drawer open={successOpen} onOpenChange={setSuccessOpen}>
      <DrawerContent>
        <DrawerHeader className="items-center text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success text-success-foreground">
            <Check className="h-8 w-8" strokeWidth={2.5} />
          </span>
          <DrawerTitle className="mt-5 text-[18px] font-bold text-foreground">
            Delivery Confirmed
          </DrawerTitle>
          <DrawerDescription className="mt-2 text-[14px] leading-relaxed">
            Your confirmation has been successfully recorded. Payment to the
            supplier will now be processed.
          </DrawerDescription>
        </DrawerHeader>
        <div className="px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <div className="rounded-xl border border-brand/25 bg-brand/5 p-4 text-left">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
              <Zap className="h-4 w-4 text-brand" /> Next Steps –
            </div>
            <ul className="mt-3 space-y-2">
              {nextSteps.map((step) => (
                <li key={step} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-muted-foreground">
                  <span className="mt-[7px] h-1 w-1 flex-none rounded-full bg-brand" />
                  {step}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  ) : (
    <Dialog open={successOpen} onOpenChange={setSuccessOpen}>
      <DialogContent className="sm:max-w-md">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success text-success-foreground">
          <Check className="h-8 w-8" strokeWidth={2.5} />
        </span>
        <DialogHeader className="items-center text-center">
          <DialogTitle className="text-[18px] font-bold text-foreground">
            Delivery Confirmed
          </DialogTitle>
          <DialogDescription className="mt-1 text-[14px] leading-relaxed">
            Your confirmation has been successfully recorded. Payment to the
            supplier will now be processed.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-xl border border-brand/25 bg-brand/5 p-4 text-left">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
            <Zap className="h-4 w-4 text-brand" /> Next Steps –
          </div>
          <ul className="mt-3 space-y-2">
            {nextSteps.map((step) => (
              <li key={step} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-muted-foreground">
                <span className="mt-[7px] h-1 w-1 flex-none rounded-full bg-brand" />
                {step}
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );


  const detailsCard = (
    <div>
      <div className="mb-2 text-[14px] font-semibold">Order Details</div>
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 text-[14px] font-semibold">{supplierName}</div>
        <div className="space-y-2.5 text-[13px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Order Amount (with VAT)</span>
            <span className="font-medium">{money(totals.orderAmount)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">
              Extended Credit Cost (Incl. all taxes)
            </span>
            <span className="font-medium">{money(totals.credit)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Total Repayable by Customer</span>
            <span className="font-medium">{money(totals.netPayable)}</span>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border pt-2.5">
            <span className="font-semibold text-brand">Net Payout to Supplier</span>
            <span className="font-semibold text-brand">
              {money(totals.disbursement)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  const uploadsSection = (
    <>
      <div>
        <div className="mb-2 text-[14px] font-semibold">Proof of Delivery (POD)</div>
        <UploadField
          label="Upload POD"
          hint="Accept PDF, JPG, PNG and Excel File up to 10MB"
          accept=".pdf,.jpg,.jpeg,.png,.xls,.xlsx"
          file={pod}
          onFile={setPod}
        />
      </div>

      <div>
        <div className="mb-2 text-[14px] font-semibold">Invoice Details</div>
        <UploadField
          label="Upload Invoice"
          hint="Accept PDF File up to 10MB"
          accept=".pdf"
          file={invoice}
          onFile={setInvoice}
        />
      </div>
    </>
  );

  const confirmCheckbox = (
    <label className="flex cursor-pointer items-start gap-3">
      <Checkbox
        checked={confirmed}
        onCheckedChange={(v) => setConfirmed(v === true)}
        className="mt-0.5"
      />
      <span className="text-[12px] text-muted-foreground">
        I confirm that the goods/services have been received in satisfactory
        condition.
      </span>
    </label>
  );

  const confirmButton = (
    <FinaButton
      variant="primary"
      size="lg"
      fullWidth
      disabled={!ready}
      onClick={() => {
        reset();
        onOpenChange(false);
        setSuccessOpen(true);
      }}
    >
      Confirm & Release Payment <ChevronRight className="h-4 w-4" />
    </FinaButton>
  );

  const body = (
    <div className="space-y-5 px-4 pb-6 md:px-0 md:pb-0">
      {detailsCard}
      {uploadsSection}
      {confirmCheckbox}
      {confirmButton}
    </div>
  );

  if (isMobile) {
    return (
      <>
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent>
            <DrawerHeader className="text-left">
              <DrawerTitle>Confirm Delivery</DrawerTitle>
              <DrawerDescription>
                Confirm that the goods or services have been received from the
                supplier.
              </DrawerDescription>
            </DrawerHeader>
            <div className="max-h-[70vh] overflow-y-auto">{body}</div>
          </DrawerContent>
        </Drawer>
        {successOverlay}
      </>
    );
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="grid max-h-[85vh] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="border-b border-border px-6 pb-5 pt-6">
            <DialogTitle className="text-[17px]">Confirm Delivery</DialogTitle>
            <DialogDescription className="text-[13px]">
              Confirm that the goods or services have been received from the
              supplier.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 items-start gap-8 overflow-y-auto px-6 py-6">
            <div className="space-y-5">
              {detailsCard}
            </div>
            <div className="space-y-5">
              {uploadsSection}
              {confirmCheckbox}
            </div>
          </div>
          <div className="border-t border-border bg-card px-6 py-4">
            {confirmButton}
          </div>
        </DialogContent>
      </Dialog>
      {successOverlay}
    </>
  );
}
