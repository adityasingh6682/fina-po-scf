import { cn } from "@/lib/utils";

/** Shared radio indicator used by the Create PO option cards. */
export function RadioDot({ checked, className }: { checked: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid h-5 w-5 flex-none place-items-center rounded-full border-2",
        checked ? "border-brand bg-brand" : "border-border bg-card",
        className,
      )}
    >
      {checked && <span className="h-2 w-2 rounded-full bg-white dark:bg-background" />}
    </span>
  );
}
