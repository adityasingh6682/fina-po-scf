import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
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
import { PoUploadField } from "@/components/PoUploadField";
import { useIsMobile } from "@/hooks/use-mobile";

function money(n: number) {
  return `SAR ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const OTP_LENGTH = 6;
const RESEND_SECONDS = 14;

export function AuthorizePaymentFlow({
  open,
  onOpenChange,
  supplierName,
  totals,
  tenor = "30 Days",
  phoneMasked = "+96 ******1212",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplierName: string;
  totals: { orderAmount: number; credit: number; netPayable: number; disbursement: number };
  tenor?: string;
  phoneMasked?: string;
}) {
  const isMobile = useIsMobile();
  const [declared, setDeclared] = useState(false);
  const [invoice, setInvoice] = useState<File | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!open) {
      setDeclared(false);
      setInvoice(null);
      setOtpSent(false);
      setDigits(Array(OTP_LENGTH).fill(""));
      setSecondsLeft(RESEND_SECONDS);
    }
  }, [open]);

  useEffect(() => {
    if (!otpSent || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [otpSent, secondsLeft]);

  const setDigit = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }
    const next = [...digits];
    for (let i = 0; i < clean.length && index + i < OTP_LENGTH; i++) {
      next[index + i] = clean[i];
    }
    setDigits(next);
    const target = Math.min(index + clean.length, OTP_LENGTH - 1);
    inputsRef.current[target]?.focus();
  };

  const onOtpKeyDown = (index: number, key: string) => {
    if (key === "Backspace") {
      if (digits[index]) {
        const next = [...digits];
        next[index] = "";
        setDigits(next);
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = "";
        setDigits(next);
        inputsRef.current[index - 1]?.focus();
      }
    }
  };

  const filled = digits.every((d) => d !== "");
  const mm = Math.floor(secondsLeft / 60);
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const verify = () => {
    onOpenChange(false);
    toast.success(`Payment to ${supplierName} authorized. Disbursement will be processed.`);
  };

  const requestOtp = () => {
    setOtpSent(true);
    setSecondsLeft(RESEND_SECONDS);
    setDigits(Array(OTP_LENGTH).fill(""));
    setTimeout(() => inputsRef.current[0]?.focus(), 50);
  };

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
            <span className="text-muted-foreground">Extended Credit Cost (Incl. all taxes)</span>
            <span className="font-medium">{money(totals.credit)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Total Repayable by Customer</span>
            <span className="font-medium">{money(totals.netPayable)}</span>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border pt-2.5">
            <span className="font-semibold text-brand">Net Payout to Supplier</span>
            <span className="font-semibold text-brand">{money(totals.disbursement)}</span>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between rounded-full border border-border bg-card px-4 py-2.5 text-[13px]">
        <span className="text-muted-foreground">Repayment Tenor</span>
        <span className="font-semibold">{tenor}</span>
      </div>
    </div>
  );

  const declaration = (
    <div>
      <div className="mb-2 text-[14px] font-semibold">Authorization Declaration</div>
      <label className="flex cursor-pointer items-start gap-3">
        <Checkbox checked={declared} onCheckedChange={(v) => setDeclared(v === true)} className="mt-0.5" />
        <span className="text-[13px] leading-relaxed text-muted-foreground">
          I confirm that the goods, quantities, specifications and delivery arrangements described in the
          transaction documents are correct and correspond to my approved order. I acknowledge that FINA may pay
          the supplier before physical delivery, without prejudice to FINA’s obligations under the applicable
          sale agreement. I undertake to promptly notify FINA of any non-delivery or material discrepancy and to
          confirm receipt once delivery has taken place.
        </span>
      </label>
    </div>
  );

  const otpSection = !otpSent ? (
    <div>
      <div className="mb-2 text-[14px] font-semibold">Verify Authorization</div>
      <div className="text-[13px] text-muted-foreground">
        Enter the OTP sent to <span className="font-semibold text-foreground">{phoneMasked}</span> to
        authorize supplier payment.
      </div>
      <FinaButton
        variant="primary"
        size="lg"
        fullWidth
        className="mt-4"
        disabled={!declared}
        onClick={requestOtp}
      >
        Request OTP
      </FinaButton>
    </div>
  ) : (
    <div>
      <div className="mb-2 text-[14px] font-semibold">Verify Authorization</div>
      <div className="text-[13px] text-muted-foreground">
        Enter the OTP sent to <span className="font-semibold text-foreground">{phoneMasked}</span> to
        authorize supplier payment.
      </div>
      <div className="mt-3 flex gap-2">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              inputsRef.current[i] = el;
            }}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={OTP_LENGTH}
            value={d}
            onChange={(e) => setDigit(i, e.target.value)}
            onKeyDown={(e) => onOtpKeyDown(i, e.key)}
            className="h-12 w-full min-w-0 rounded-lg border border-input bg-card text-center text-[16px] font-semibold outline-none focus:border-brand focus:ring-1 focus:ring-brand"
          />
        ))}
      </div>
      <div className="mt-2.5 text-[12px] text-muted-foreground">
        {secondsLeft > 0 ? (
          <>Resend the verification code in {mm}:{ss}s</>
        ) : (
          <button type="button" className="font-medium text-brand hover:underline" onClick={requestOtp}>
            Resend code
          </button>
        )}
      </div>
      <FinaButton variant="primary" size="lg" fullWidth className="mt-4" disabled={!filled} onClick={verify}>
        Verify & Authorize Payment
      </FinaButton>
    </div>
  );

  const body = (
    <div className="space-y-5 px-4 pb-6 md:px-0 md:pb-0">
      {detailsCard}
      <div>
        <div className="mb-2 text-[14px] font-semibold">Invoice Details</div>
        <PoUploadField
          label="Upload Invoice"
          hint="Accept PDF File up to 10MB"
          accept=".pdf"
          file={invoice}
          onFile={setInvoice}
        />
      </div>
      {declaration}
      {otpSection}
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle>Authorize Supplier Payment</DrawerTitle>
            <DrawerDescription>
              You are about to authorize payment to the supplier before delivery.
            </DrawerDescription>
          </DrawerHeader>
          <div className="max-h-[70vh] overflow-y-auto">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border px-6 pb-5 pt-6">
          <DialogTitle className="text-[17px]">Authorize Supplier Payment</DialogTitle>
          <DialogDescription className="text-[13px]">
            You are about to authorize payment to the supplier before delivery.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 px-6 py-6">{body}</div>
      </DialogContent>
    </Dialog>
  );
}
