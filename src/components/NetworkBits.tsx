import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BadgeCheck, FileUp, Lock, PencilLine } from "lucide-react";
import { MethodPickerDialog, type MethodOption } from "@/components/MethodPickerDialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { categoryName, findNetworkSupplier, type NetworkSupplier } from "@/lib/fina-network";

export function VerifiedBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-brand/30 bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">
      <BadgeCheck className="h-3.5 w-3.5" /> FINA Verified
    </span>
  );
}

export function SupplierAvatar({ initials, size = "md" }: { initials: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-xl bg-brand/15 font-bold text-brand ${
        size === "lg" ? "h-14 w-14 text-lg" : "h-11 w-11 text-sm"
      }`}
    >
      {initials}
    </span>
  );
}

/** Compact reminder that the request goes to one chosen supplier. */
export function LockedSupplierBanner({ supplier, className = "" }: { supplier: NetworkSupplier; className?: string }) {
  return (
    <div className={`flex items-center gap-3 rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 ${className}`}>
      <SupplierAvatar initials={supplier.initials} />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">Requesting a quote from</p>
        <p className="truncate text-sm font-semibold text-foreground">
          {supplier.name}
          <span className="font-normal text-muted-foreground"> · {categoryName(supplier.category)} · {supplier.city}</span>
        </p>
      </div>
      <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Supplier locked" />
    </div>
  );
}

export const REQUIREMENT_METHODS: (MethodOption & { method: "upload" | "manual" })[] = [
  {
    method: "upload",
    icon: FileUp,
    title: "Via Quotation Upload",
    desc: "Upload an existing quotation or item list and let AI extract SKU details automatically.",
    points: ["10x faster than manual entry", "Reduces data entry errors", "Supports PDF, PNG, JPG"],
    cta: "Upload Quotation",
    recommended: true,
  },
  {
    method: "manual",
    icon: PencilLine,
    title: "Via Manual Entry",
    desc: "Enter your SKU names, quantities and desired prices manually using a form.",
    points: ["Full control over item details", "Good for small requests", "No document required"],
    cta: "Enter Manually",
  },
];

/**
 * One entry point for "+ Share Requirement" and "Request Quote": a method
 * popup on tablet/desktop, and straight to the first step screen on phones.
 */
export function useShareRequirement() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const supplier = findNetworkSupplier(supplierId);

  const start = (forSupplierId: string | null = null) => {
    if (isMobile) {
      navigate({ to: "/share-requirement", search: forSupplierId ? { supplier: forSupplierId } : {} });
      return;
    }
    setSupplierId(forSupplierId);
    setOpen(true);
  };

  const dialog = (
    <MethodPickerDialog
      open={open}
      onOpenChange={setOpen}
      title={supplier ? "Request a Quote" : "Share Purchasing Requirement"}
      description="Choose how you'd like to share your items"
      options={REQUIREMENT_METHODS}
      note="Quotation upload is recommended for faster submission. You can always review and edit the extracted items before submitting."
      banner={supplier ? <LockedSupplierBanner supplier={supplier} /> : undefined}
      onPick={(_, index) => {
        const method = REQUIREMENT_METHODS[index]?.method ?? "manual";
        navigate({
          to: "/share-requirement",
          search: supplierId ? { supplier: supplierId, method } : { method },
        });
      }}
    />
  );

  return { start, dialog };
}
