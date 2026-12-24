import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy, MessageCircle, MessageSquareText, Share2 } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FINA_BILLING_TEXT, billingMessage, billingShareLinks } from "@/lib/fina-billing";
import { cn } from "@/lib/utils";

const ACTION =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-[13px] font-semibold text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-brand/40 md:h-9 [&_svg]:text-brand";

/** Copy FINA's billing details, or send them to the supplier on WhatsApp or SMS. */
export function BillingActions({
  supplierPhone,
  poReference,
  className,
}: {
  supplierPhone?: string;
  poReference?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(FINA_BILLING_TEXT);
      setCopied(true);
    } catch {
      toast.message("Couldn't copy automatically", {
        description: <span className="whitespace-pre-line">{FINA_BILLING_TEXT}</span>,
      });
    }
  };
  const links = billingShareLinks(billingMessage(poReference), supplierPhone);

  return (
    <>
      <span role="status" className="sr-only">
        {copied ? "Billing and VAT details copied" : ""}
      </span>
      <div className={cn("flex flex-wrap gap-2", className)}>
        <button type="button" className={`${ACTION} min-w-[184px]`} onClick={copy}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy billing details"}
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger className={ACTION}>
            <Share2 className="h-4 w-4" /> Share
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" collisionPadding={16} className="min-w-[180px]">
            <DropdownMenuItem asChild className="min-h-10 cursor-pointer gap-2.5">
              <a href={links.whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="min-h-10 cursor-pointer gap-2.5">
              <a href={links.sms}>
                <MessageSquareText className="h-4 w-4" /> SMS
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

/** One thing that happens after sending; the line leads the eye to the next one. */
function Step({
  number,
  title,
  last,
  children,
}: {
  number: number;
  title: string;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-3.5">
      <div aria-hidden className="flex flex-none flex-col items-center">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-brand/10 text-[13px] font-semibold text-brand">
          {number}
        </span>
        {!last && <span className="my-1.5 w-px flex-1 bg-border" />}
      </div>
      <div className={`min-w-0 flex-1 pt-0.5 ${last ? "" : "pb-6"}`}>
        <p className="break-words text-[15px] font-semibold leading-snug text-foreground">
          {title}
        </p>
        {children}
      </div>
    </li>
  );
}

const DETAIL = "mt-1 text-pretty break-words text-[14px] leading-relaxed text-muted-foreground";

/** What sending the order sets off: the supplier approves it, then invoices FINA. */
export function SendOrderSteps({
  supplierName,
  contactName,
  supplierPhone,
  poReference,
}: {
  supplierName: string;
  contactName?: string;
  supplierPhone?: string;
  poReference?: string;
}) {
  return (
    <ol className="text-left">
      <Step number={1} title={`${contactName || "Your contact"} approves the order`}>
        <p className={DETAIL}>
          We'll send an approval link
          {supplierPhone && (
            <>
              {" "}
              to <span className="whitespace-nowrap">{supplierPhone}</span>
            </>
          )}
          .
        </p>
      </Step>
      <Step number={2} title={`${supplierName} bills FINA`} last>
        <p className={DETAIL}>
          Ask your supplier to make the tax invoice out to FINA, not to your company.
        </p>
        <BillingActions supplierPhone={supplierPhone} poReference={poReference} className="mt-3" />
      </Step>
    </ol>
  );
}
