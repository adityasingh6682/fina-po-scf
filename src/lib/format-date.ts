const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-24" → "24 Dec 2026", without shifting across time zones. */
export function formatDate(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const month = m ? MONTHS[m - 1] : undefined;
  if (!y || !month || !d) return ymd;
  return `${d} ${month} ${y}`;
}

/** Local date and time for an ISO timestamp. Call only after hydration. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
