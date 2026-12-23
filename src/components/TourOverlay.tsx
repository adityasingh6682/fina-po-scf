import { useEffect, useLayoutEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  getSidebarCollapsedChoice,
  setSidebarCollapsedFromOutside,
} from "@/hooks/useSidebarCollapsed";

export type TourStep = {
  target: string;
  /** Alternative target used on narrow (mobile) viewports when the desktop
   *  element (e.g. a sidebar item) is not rendered. */
  mobileTarget?: string;
  /** Alternative copy shown only on narrow (mobile) viewports, for steps
   *  whose desktop wording references desktop-only content. */
  mobileDescription?: string;
  /** True for steps that only exist where the sidebar does (mobile has no
   *  sidebar, so these are left out of the mobile tour entirely). */
  mobileSkip?: boolean;
  /** True when the highlighted element is only rendered while the sidebar is
   *  expanded, so the tour opens it for this step and puts it back after. */
  needsSidebar?: boolean;
  title: string;
  description: string;
};

export const TOUR_STEPS: TourStep[] = [
  {
    target: "dashboard",
    title: "Dashboard",
    description:
      "Your home base — see credit usage, actions due on POs and invoices ready to download.",
    mobileDescription:
      "Your home base — see credit usage and the actions due on your POs.",
  },
  {
    target: "purchase-orders",
    title: "Purchase Orders",
    description:
      "Create and track every purchase order, from supplier approval through fulfilment.",
  },
  {
    target: "repayments",
    title: "Repayments",
    description:
      "Track upcoming, overdue and completed repayments with due dates and amounts.",
  },
  {
    target: "suppliers",
    title: "Suppliers",
    description:
      "Browse your supplier directory with contact people, emails and cities.",
  },
  {
    target: "credit-banner",
    title: "Credit Limit Updates",
    description:
      "Requests to increase your credit limit show their review status right here.",
    mobileSkip: true,
    needsSidebar: true,
  },
  {
    target: "notifications",
    title: "Notifications",
    description:
      "Alerts about approvals, disbursements and repayment reminders land here.",
  },
  {
    target: "profile",
    title: "Profile Settings",
    description: "Manage your company profile, users and account preferences.",
    mobileDescription:
      "Manage your company profile, users and account preferences — and update your language anytime.",
  },
  {
    target: "language",
    title: "Language",
    description: "Switch the whole experience between English and العربية anytime.",
    mobileSkip: true,
  },
];

/**
 * The tour a given viewport should run. Desktop and tablet (where the sidebar
 * is rendered) get every step; phones drop the sidebar-only ones and use the
 * mobile targets/copy.
 */
export function getTourSteps(): TourStep[] {
  const mobile = typeof window !== "undefined" && window.innerWidth < 768;
  return mobile ? TOUR_STEPS.filter((s) => !s.mobileSkip) : TOUR_STEPS;
}

type Rect = { top: number; left: number; width: number; height: number };

export function TourOverlay({
  step,
  total,
  onNext,
  onPrev,
  onClose,
}: {
  step: number;
  total: number;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
}) {
  const steps = getTourSteps();
  const current = steps[step];
  const [rect, setRect] = useState<Rect | null>(null);

  // Mobile viewports render a bottom nav / top bar instead of the sidebar, so
  // each step can name a different anchor there.
  const isMobile =
    typeof window !== "undefined" && window.innerWidth < 768;
  const targetName =
    isMobile && current.mobileTarget ? current.mobileTarget : current.target;
  const description =
    isMobile && current.mobileDescription
      ? current.mobileDescription
      : current.description;

  // Tablet opens with the sidebar collapsed, so a step that points at
  // expanded-only content (the credit-limit block) expands it just for that
  // step and hands the visitor's own choice back afterwards.
  useEffect(() => {
    if (isMobile || !current.needsSidebar) return;
    const previous = getSidebarCollapsedChoice();
    setSidebarCollapsedFromOutside(false);
    return () => setSidebarCollapsedFromOutside(previous);
  }, [isMobile, current]);

  useLayoutEffect(() => {
    const measure = () => {
      // Skip elements that match but are hidden (e.g. the desktop sidebar on
      // mobile) — only highlight something actually rendered.
      const candidates = document.querySelectorAll<HTMLElement>(
        `[data-tour="${targetName}"]`,
      );
      const el =
        Array.from(candidates).find((c) => c.getClientRects().length > 0) ??
        null;
      if (!el) return setRect(null);
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return setRect(null);
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    measure();
    const id = window.setTimeout(measure, 120);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [targetName]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNext();
      if (e.key === "ArrowLeft") onPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onNext, onPrev]);

  const pad = 6;
  const box = rect
    ? {
        top: rect.top - pad,
        left: rect.left - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
      }
    : null;

  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const cardW = Math.min(320, vw - 32);
  let cardLeft = box ? Math.min(box.left, vw - cardW - 16) : vw / 2 - cardW / 2;
  cardLeft = Math.max(16, cardLeft);
  const below = box ? box.top + box.height + 12 : vh / 2;
  const cardTop = box && below + 190 > vh ? Math.max(16, box.top - 190) : below;

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/50 transition-all"
        style={
          box
            ? {
                clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 ${box.top}px, ${box.left}px ${box.top}px, ${box.left}px ${box.top + box.height}px, ${box.left + box.width}px ${box.top + box.height}px, ${box.left + box.width}px ${box.top}px, 0 ${box.top}px)`,
              }
            : undefined
        }
        onClick={onClose}
      />
      {box && (
        <div
          className="pointer-events-none absolute rounded-lg ring-2 ring-[#D4FA7C] transition-all duration-200"
          style={{
            top: box.top,
            left: box.left,
            width: box.width,
            height: box.height,
            boxShadow: "0 0 0 4px rgba(179,197,255,0.35)",
          }}
        />
      )}

      <div
        className="absolute rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xl transition-all duration-200"
        style={{ top: cardTop, left: cardLeft, width: cardW }}
      >
        {step < total - 1 && (
          <button
            onClick={onClose}
            className="absolute right-3 top-3 text-[13px] font-semibold text-muted-foreground hover:text-foreground hover:underline"
          >
            Skip
          </button>
        )}
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#4D7C0F]">
          Step {step + 1} of {total}
        </div>
        <h3 className="mt-1 text-base font-bold">{current.title}</h3>
        <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
          {description}
        </p>
        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex gap-1">
            {steps.map((s, i) => (
              <span
                key={s.target}
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? "w-4 bg-[#4D7C0F]" : "w-1.5 bg-[#dfe3ec]"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onPrev}
              disabled={step === 0}
              aria-label="Previous step"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-accent active:bg-muted disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={onNext}
              aria-label={step === total - 1 ? "Finish tour" : "Next step"}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:bg-primary/90 active:bg-primary/80"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
