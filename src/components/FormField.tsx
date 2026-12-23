import { useId, type HTMLAttributes } from "react";

/**
 * 16px text on phones keeps iOS from zooming the page when a field is focused;
 * the 48px height is a comfortable touch target.
 */
export const INPUT_CLASS =
  "block h-12 w-full min-w-0 appearance-none rounded-xl border border-border bg-card px-3.5 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-brand/60 focus-visible:ring-2 focus-visible:ring-brand/25 disabled:cursor-not-allowed disabled:border-border/60 disabled:bg-muted/40 disabled:text-foreground/80 disabled:opacity-100 md:text-[15px]";

export const INPUT_ERROR_CLASS =
  "border-destructive focus:border-destructive focus-visible:ring-destructive/20";

export function Field({
  label,
  value,
  onChange,
  optional,
  hint,
  type = "text",
  placeholder,
  className,
  disabled,
  error,
  onBlur,
  inputMode,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
  hint?: string;
  type?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  error?: string;
  onBlur?: () => void;
  /** Picks the right on-screen keyboard on phones. */
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[14px] font-medium text-foreground">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        onBlur={onBlur}
        inputMode={inputMode}
        autoComplete={autoComplete}
        aria-invalid={!!error}
        aria-describedby={error || hint ? noteId : undefined}
        className={`mt-1.5 ${INPUT_CLASS} ${error ? INPUT_ERROR_CLASS : ""}`}
      />
      {error && (
        <p id={noteId} className="mt-1.5 text-[13px] text-destructive">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={noteId} className="mt-1.5 text-[13px] text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
