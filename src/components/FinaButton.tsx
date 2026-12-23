import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Fina button component — CSS taken directly from the design spec.
 *
 * Sizes:  lg = 50px, md = 40px (default for desktop), sm = 32px
 * Variants:
 *  primary   → brand green, hover primary/90, active primary/80, disabled accent
 *  secondary → white + brand border, hover accent, active secondary, disabled muted
 *  tertiary  → secondary + border, hover accent, active muted, disabled muted
 */
export type FinaButtonVariant = "primary" | "secondary" | "tertiary";
export type FinaButtonSize = "sm" | "md" | "lg";

const SIZES: Record<FinaButtonSize, string> = {
  lg: "h-[50px] px-6 text-sm gap-2",
  md: "h-[40px] px-5 text-sm gap-2",
  sm: "h-[32px] px-4 text-xs gap-1.5",
};

const VARIANTS: Record<FinaButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80 disabled:bg-accent disabled:text-muted-foreground",
  secondary:
    "bg-card text-foreground border border-brand hover:bg-accent active:bg-secondary disabled:bg-muted disabled:border-border disabled:text-muted-foreground",
  tertiary:
    "bg-secondary text-foreground border border-border hover:bg-accent active:bg-muted disabled:bg-muted disabled:text-muted-foreground",
};

/**
 * Same look as `disabled`, but the button still fires onClick — so clicking a
 * blocked action can surface the validation errors instead of doing nothing.
 */
const MUTED: Record<FinaButtonVariant, string> = {
  primary: "bg-accent text-muted-foreground hover:bg-accent active:bg-accent cursor-not-allowed",
  secondary:
    "bg-muted border-border text-muted-foreground hover:bg-muted active:bg-muted cursor-not-allowed",
  tertiary: "bg-muted text-muted-foreground hover:bg-muted active:bg-muted cursor-not-allowed",
};

export interface FinaButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: FinaButtonVariant;
  size?: FinaButtonSize;
  fullWidth?: boolean;
  /** Renders greyed like a disabled button but stays clickable. */
  muted?: boolean;
}

export const FinaButton = React.forwardRef<HTMLButtonElement, FinaButtonProps>(
  (
    { className, variant = "primary", size = "md", fullWidth, muted, ...props },
    ref,
  ) => (
    <button
      ref={ref}
      aria-disabled={muted || undefined}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed [&_svg]:shrink-0",
        SIZES[size],
        VARIANTS[variant],
        muted && MUTED[variant],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    />
  ),
);
FinaButton.displayName = "FinaButton";
