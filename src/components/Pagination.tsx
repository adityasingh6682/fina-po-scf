import { ChevronLeft, ChevronRight } from "lucide-react";

type PaginationProps = {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
};

/**
 * Borderless page picker: greys and whites only, with the current page carried
 * by a solid neutral chip so it reads instantly in either theme.
 */
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const items: (number | "ellipsis")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) items.push(i);
  } else {
    if (page <= 4) {
      for (let i = 1; i <= 5; i++) items.push(i);
      items.push("ellipsis");
      items.push(totalPages);
    } else if (page >= totalPages - 3) {
      items.push(1);
      items.push("ellipsis");
      for (let i = totalPages - 4; i <= totalPages; i++) items.push(i);
    } else {
      items.push(1);
      items.push("ellipsis");
      for (let i = page - 1; i <= page + 1; i++) items.push(i);
      items.push("ellipsis");
      items.push(totalPages);
    }
  }

  const cell =
    "flex h-10 w-10 items-center justify-center rounded-lg text-sm tabular-nums transition";

  const step =
    "flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <nav aria-label="Pagination" className="mt-4 flex justify-center">
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Go to previous page"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className={step}
        >
          <ChevronLeft className="h-4 w-4" /> Previous
        </button>

        {items.map((item, idx) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden
              className="flex h-10 w-6 items-center justify-center text-sm text-muted-foreground/50"
            >
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-label={`Go to page ${item}`}
              aria-current={item === page ? "page" : undefined}
              onClick={() => onChange(item)}
              className={
                item === page
                  ? `${cell} bg-foreground font-semibold text-background dark:bg-muted-foreground dark:text-background`
                  : `${cell} text-muted-foreground hover:bg-muted hover:text-foreground`
              }
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          aria-label="Go to next page"
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className={step}
        >
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
