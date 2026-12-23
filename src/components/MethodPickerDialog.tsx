import type { ReactNode } from "react";
import { Check, Info } from "lucide-react";
import { FinaButton } from "@/components/FinaButton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export type MethodOption = {
  icon: typeof Check;
  title: string;
  desc: string;
  points: string[];
  cta: string;
  recommended?: boolean;
};

/**
 * Two-card "how do you want to start" popup shared by Create PO and Share
 * Requirement, so both flows keep one layout.
 */
export function MethodPickerDialog({
  open,
  onOpenChange,
  title,
  description,
  options,
  note,
  banner,
  onPick,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: string;
  options: MethodOption[];
  note: string;
  /** Optional context shown above the cards, e.g. a locked supplier. */
  banner?: ReactNode;
  onPick: (option: MethodOption, index: number) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-[860px] overflow-y-auto rounded-2xl border-border bg-card p-6 sm:p-8">
        <DialogHeader className="text-left">
          <DialogTitle className="text-[18px] font-semibold text-foreground">{title}</DialogTitle>
          <DialogDescription className="text-[14px] text-muted-foreground">{description}</DialogDescription>
        </DialogHeader>

        {banner}

        <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
          {options.map((o, index) => {
            const Icon = o.icon;
            return (
              <div
                key={o.title}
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
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-[16px] font-semibold text-foreground">{o.title}</h3>
                <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{o.desc}</p>
                <ul className="mt-4 space-y-2">
                  {o.points.map((p) => (
                    <li key={p} className="flex items-center gap-2 text-[13px] text-foreground">
                      <Check className="h-4 w-4 text-brand" /> {p}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-6">
                  <FinaButton
                    variant={o.recommended ? "primary" : "secondary"}
                    fullWidth
                    onClick={() => {
                      onOpenChange(false);
                      onPick(o, index);
                    }}
                  >
                    {o.cta}
                  </FinaButton>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2 flex items-start gap-3 rounded-xl bg-secondary px-4 py-3">
          <Info className="mt-0.5 h-4 w-4 flex-none text-brand" />
          <p className="text-[13px] leading-relaxed text-muted-foreground">{note}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
