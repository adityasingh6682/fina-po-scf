import type { ReactNode } from "react";

/**
 * Two-or-three way switch for the scope of a list (who created the order,
 * who added the supplier). Sits above the list's own search and status tabs.
 */
export function SegmentedTabs({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="mb-4 grid w-full auto-cols-fr grid-flow-col gap-1 rounded-xl border border-border bg-foreground/5 p-1 md:inline-grid md:w-auto"
    >
      {children}
    </div>
  );
}

/** Class names for one segment; apply to a Link or button with role="tab". */
export function segmentClass(active: boolean) {
  return `inline-flex min-w-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm transition md:min-w-[190px] ${
    active
      ? "bg-card font-semibold text-foreground shadow-xs"
      : "font-medium text-muted-foreground hover:text-foreground"
  }`;
}

export function SegmentCount({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <span
      className={`rounded-full px-1.5 text-xs font-semibold tabular-nums ${
        active ? "bg-brand text-primary-foreground" : "bg-foreground/10 text-foreground/70"
      }`}
    >
      {children}
    </span>
  );
}
