import { useState } from "react";
import { XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { FinaButton } from "@/components/FinaButton";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatSar } from "./po-repayment-plan";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poNumber: string;
  supplierName: string;
  principal: number;
  /** "conflict" simulates the supplier approving at the same moment (prototype only). */
  onConfirm: (outcome: "cancelled" | "conflict") => void;
};

export function CancelOrderFlow({ open, onOpenChange, poNumber, supplierName, principal, onConfirm }: Props) {
  const mobile = useIsMobile();
  const [scenario, setScenario] = useState<"cancelled" | "conflict">("cancelled");
  const title = "Cancel this order?";
  const description = "The supplier hasn't approved this order yet. Cancelling withdraws it and releases your credit hold. This can't be undone.";
  const rows: [string, string][] = [
    ["PO reference", `#${poNumber}`],
    ["Supplier", supplierName],
    ["Order principal", formatSar(principal)],
    ["Credit hold released", formatSar(principal)],
  ];
  const body = (
    <div className="space-y-4 px-4 pb-2 md:px-0 md:pb-0">
      <div className="flex justify-end">
        <label className="flex items-center gap-2 text-[11px] text-muted-foreground">Demo scenario
          <select aria-label="Cancellation demo scenario" value={scenario} onChange={(e) => setScenario(e.target.value as "cancelled" | "conflict")} className="rounded border border-border bg-card p-1.5 text-foreground">
            <option value="cancelled">Normal</option>
            <option value="conflict">Supplier approved meanwhile</option>
          </select>
        </label>
      </div>
      <dl className="space-y-2.5 rounded-lg border border-border bg-secondary p-4 text-[13px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4">
            <dt className="min-w-0 text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words text-right font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[12px] text-muted-foreground">The supplier will be notified that you cancelled this order before approval.</p>
    </div>
  );
  const actions = (
    <div className="grid grid-cols-1 gap-3 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:grid-cols-2 md:p-0">
      <FinaButton variant="secondary" size={mobile ? "lg" : "md"} onClick={() => onOpenChange(false)}>Keep Order</FinaButton>
      <FinaButton size={mobile ? "lg" : "md"} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/80" onClick={() => onConfirm(scenario)}>
        <XCircle className="h-4 w-4" /> Cancel order
      </FinaButton>
    </div>
  );
  return mobile ? (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="text-left"><DrawerTitle>{title}</DrawerTitle><DrawerDescription>{description}</DrawerDescription></DrawerHeader>
        {body}
        {actions}
      </DrawerContent>
    </Drawer>
  ) : (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
        {body}
        {actions}
      </DialogContent>
    </Dialog>
  );
}
