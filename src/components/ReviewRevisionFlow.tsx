import { useState } from "react";
import { AlertTriangle, Check, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { FinaButton } from "@/components/FinaButton";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatSar, type RepaymentTenor } from "./po-repayment-plan";
import { acceptedRevision, previewRevisions, revisionTotals, type RevisionDecision, type RevisionItem } from "@/lib/po-revisions";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; items: RevisionItem[]; supplierName: string; paymentMode: string; tenor: RepaymentTenor; onDecision: (decision: RevisionDecision) => void; onRecreate: () => void };

export function ReviewRevisionFlow({ open, onOpenChange, items, supplierName, paymentMode, tenor, onDecision, onRecreate }: Props) {
  const mobile = useIsMobile();
  const [scenario, setScenario] = useState("items");
  const [declining, setDeclining] = useState(false);
  const rejected = scenario === "rejected";
  const revisions = previewRevisions(items);
  const original = revisionTotals(items, tenor);
  const accepted = acceptedRevision(revisions, paymentMode, tenor);
  const decide = (status: RevisionDecision["status"]) => {
    onDecision(status === accepted.status ? accepted : { status, items, totals: original, paymentMode });
    onOpenChange(false);
    setDeclining(false);
  };
  const title = declining ? "Decline changes?" : rejected ? "Supplier rejected purchase order" : "Review Supplier Revision";
  const description = declining ? "Request a new quote from the supplier, or close this purchase order." : `${supplierName} has ${rejected ? "declined this purchase order" : "updated the available items, quantities and prices"}.`;
  const content = <>
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4 md:px-6">
      {!declining && <div className="flex justify-end"><label className="flex items-center gap-2 text-[11px] text-muted-foreground">Demo scenario
        <select aria-label="Revision demo scenario" value={scenario} onChange={(e) => setScenario(e.target.value)} className="max-w-[180px] rounded border border-border bg-card p-1.5 text-foreground"><option value="items">Item revisions</option><option value="rejected">Entire order rejected</option></select>
      </label></div>}
      {!declining && <>
        <div className={`flex items-start gap-3 rounded-lg border border-border p-4 text-[13px] ${rejected ? "bg-badge-alert text-badge-alert-fg" : "bg-tile-amber text-tile-amber-fg"}`}>
          <AlertTriangle className="h-[18px] w-[18px] shrink-0" /><div><p className="font-semibold">Supplier note</p><p className="mt-2 leading-relaxed">{rejected ? "Unable to fulfil the requested delivery timeline due to stock shortages." : "Limited printer stock, updated scanner pricing, and receipt paper rolls are currently unavailable."}</p></div>
        </div>
        <section className="space-y-3">
          <h3 className="text-[14px] font-semibold">{rejected ? "Requested items" : "Item changes"}</h3>
          {revisions.map(({ original: item, confirmed, note }) => {
            const unavailable = confirmed.qty === 0;
            const changed = item.qty !== confirmed.qty || item.unit !== confirmed.unit;
            return <article key={item.sku} className={`rounded-lg border border-border p-4 ${rejected ? "text-muted-foreground" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h4 className={`break-words text-[14px] font-semibold ${!rejected && unavailable ? "line-through text-muted-foreground" : ""}`}>{item.product}</h4><p className="mt-1 text-[11px] text-muted-foreground">{item.sku}</p></div>
                {!rejected && <span className={`inline-flex w-fit items-center gap-1 whitespace-nowrap rounded px-2 py-1 text-[11px] font-medium ${unavailable ? "bg-badge-alert text-badge-alert-fg" : changed ? "bg-tile-amber text-tile-amber-fg" : "bg-success text-success-foreground"}`}>{unavailable ? "Unavailable" : item.qty !== confirmed.qty ? "Reduced quantity" : item.unit !== confirmed.unit ? "Price updated" : <><Check className="h-3 w-3" />Confirmed as ordered</>}</span>}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-4 border-t border-border pt-3 text-[12px]">
                <div><p className="text-muted-foreground">Requested</p><p className="mt-1">{item.qty} {item.uom} × {formatSar(item.unit)}</p><p className="mt-1 font-medium">{formatSar(item.qty * item.unit)}</p></div>
                {!rejected && <div className="text-right"><p className="text-muted-foreground">Supplier confirmed</p><p className="mt-1">{confirmed.qty} {item.uom} × {formatSar(confirmed.unit)}</p><p className="mt-1 font-semibold">{formatSar(confirmed.qty * confirmed.unit)}</p></div>}
              </div>
              {!rejected && <p className="mt-2 text-[12px] text-muted-foreground">{note}</p>}
            </article>;
          })}
        </section>
        {!rejected && <section className="border-t border-border pt-4"><h3 className="text-[15px] font-semibold">Impact Summary</h3><dl className="mt-3 space-y-2 text-[13px]">
          {[["Original PO value (incl. VAT)", original.subtotal], ["Revised PO value (incl. VAT)", accepted.totals.subtotal], ["Difference", accepted.totals.subtotal - original.subtotal], ["Revised VAT", accepted.totals.vat], ["Extended Credit Cost (Incl. all taxes)", accepted.totals.credit], ["Total Repayable by Customer", accepted.totals.netPayable], ["Net Payout to Supplier", accepted.totals.disbursement]].map(([label, amount]) => <div key={label} className="flex items-baseline justify-between gap-4"><dt className="text-muted-foreground">{label}</dt><dd className="shrink-0 text-right font-medium tabular-nums">{formatSar(Number(amount))}</dd></div>)}
        </dl><p className="mt-4 text-[12px] text-muted-foreground">{paymentMode} · Next: {accepted.status === "authorize-payment" ? "Authorize Payment" : "Confirm Delivery"}</p></section>}
      </>}
    </div>
    <div className="flex shrink-0 flex-col gap-2 border-t border-border bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:flex-row md:justify-end md:px-6">
      {declining ? <><FinaButton variant="tertiary" onClick={() => setDeclining(false)}>Back to revision</FinaButton><FinaButton variant="secondary" onClick={() => decide("rejected")}>Cancel Purchase Order</FinaButton><FinaButton onClick={() => decide("awaiting")}>Request new quote</FinaButton></> : rejected ? <><FinaButton variant="secondary" onClick={() => decide("rejected")}>Cancel Purchase Order</FinaButton><FinaButton onClick={onRecreate}>Find Another Supplier <ChevronRight className="h-4 w-4" /></FinaButton></> : <><FinaButton variant="secondary" onClick={() => setDeclining(true)}>Decline Changes</FinaButton><FinaButton disabled={!accepted.items.length} onClick={() => decide(accepted.status)}>Accept Changes & Continue <ChevronRight className="h-4 w-4" /></FinaButton></>}
    </div>
  </>;
  const changeOpen = (value: boolean) => { onOpenChange(value); if (!value) setDeclining(false); };
  return mobile ? <Drawer open={open} onOpenChange={changeOpen}><DrawerContent className="h-[94dvh] max-h-[94dvh] overflow-hidden"><DrawerHeader className="shrink-0 text-left"><DrawerTitle>{title}</DrawerTitle><DrawerDescription>{description}</DrawerDescription></DrawerHeader>{content}</DrawerContent></Drawer> : <Dialog open={open} onOpenChange={changeOpen}><DialogContent className="grid max-h-[85vh] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-3xl"><DialogHeader className="border-b border-border p-6"><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>{content}</DialogContent></Dialog>;
}