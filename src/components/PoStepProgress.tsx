import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type PoStep = { label: string; icon: LucideIcon };

/** Phones: one thin segment per step, so progress costs a few pixels of height. */
export function PoStepBar({ steps, active }: { steps: PoStep[]; active: number }) {
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={steps.length}
      aria-valuenow={active + 1}
      aria-valuetext={`Step ${active + 1} of ${steps.length}: ${steps[active].label}`}
      className="flex gap-1"
    >
      {steps.map((s, i) => (
        <span
          key={s.label}
          className={cn(
            "h-1 min-w-0 flex-1 rounded-full transition-colors duration-300",
            i <= active ? "bg-brand" : "bg-foreground/10",
          )}
        />
      ))}
    </div>
  );
}

/**
 * Tablet and desktop: icon rail. Finished steps show a tick and are buttons, so the user
 * can jump straight back to one instead of pressing Back repeatedly.
 */
export function PoStepRail({
  steps,
  active,
  onSelect,
}: {
  steps: PoStep[];
  active: number;
  onSelect?: (index: number) => void;
}) {
  return (
    <nav aria-label="Purchase order progress">
      <ol className="flex items-start">
        {steps.map((s, i) => {
          const done = i < active;
          const current = i === active;
          const Icon = done ? Check : s.icon;
          const body = (
            <>
              <span
                className={cn(
                  "grid h-11 w-11 place-items-center rounded-full transition-colors",
                  done || current
                    ? "bg-brand text-primary-foreground"
                    : "bg-secondary text-muted-foreground",
                  current && "ring-4 ring-brand/20",
                )}
              >
                <Icon aria-hidden className="h-[18px] w-[18px]" strokeWidth={done ? 2.75 : 2} />
              </span>
              <span
                className={cn(
                  "mt-2 block text-center text-[12px] leading-tight lg:text-[13px]",
                  current
                    ? "font-semibold text-foreground"
                    : done
                      ? "text-foreground"
                      : "text-muted-foreground",
                )}
              >
                {s.label}
              </span>
            </>
          );
          return (
            <li
              key={s.label}
              aria-current={current ? "step" : undefined}
              className="relative flex min-w-0 flex-1 flex-col items-center"
            >
              {i > 0 && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute right-1/2 top-[22px] h-[3px] w-full -translate-y-1/2 transition-colors",
                    i <= active ? "bg-brand" : "bg-border",
                  )}
                >
                  {/* The line out of the current step is half filled: under way, not finished. */}
                  {i === active + 1 && <span className="block h-full w-1/2 bg-brand" />}
                </span>
              )}
              {done && onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(i)}
                  aria-label={`Go back to ${s.label}`}
                  className="relative z-10 flex flex-col items-center rounded-lg px-1 outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-brand/40"
                >
                  {body}
                </button>
              ) : (
                <span className="relative z-10 flex flex-col items-center px-1">{body}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
