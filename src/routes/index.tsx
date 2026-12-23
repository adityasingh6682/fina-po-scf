import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  FileText,
  FilePlus,
  StickyNote,
  History,
  CreditCard,
  Globe,
  Download,
  Lock,
  AlertCircle,
  CheckCircle2,
  Upload,
  Eye,
  ArrowUpRight,
  FileCheck,
  Clock,
  UserCheck,
  Truck,
  ChevronRight,
  Banknote,
} from "lucide-react";

import { Sidebar } from "@/components/Sidebar";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { MobileChrome } from "@/components/MobileChrome";
import { FinaButton } from "@/components/FinaButton";
import { CreatePoButton } from "@/components/CreatePoButton";
import { useUserMode } from "@/hooks/useUserMode";
import { TourOverlay, getTourSteps } from "@/components/TourOverlay";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SCF Dashboard — Fina" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "description", content: "Supply Chain Finance dashboard for managing purchase orders, repayments, and credit." },
      { property: "og:title", content: "SCF Dashboard — Fina" },
      { property: "og:description", content: "Supply Chain Finance dashboard for managing purchase orders, repayments, and credit." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [isNewUser] = useUserMode();
  const [tourStep, setTourStep] = useState<number | null>(null);

  const startTour = () => setTourStep(0);
  const total = getTourSteps().length;

  // Auto-start the tour only once, and only for a new user. Leaving the mode
  // clears the flag, so switching back behaves like a first-time open again.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!isNewUser) {
      setTourStep(null);
      window.localStorage.removeItem("fina:tourSeen");
      return;
    }
    if (window.localStorage.getItem("fina:tourSeen") === "true") return;
    window.localStorage.setItem("fina:tourSeen", "true");
    setTourStep(0);
  }, [isNewUser]);

  return (
    <div className="flex h-screen overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <MobileChrome />
      <main className="h-screen flex-1 overflow-y-auto p-4 pt-[72px] pb-24 md:pt-4 md:pb-4">
        <Header isNewUser={isNewUser} onStartTour={startTour} />

        {isNewUser ? (
          <>
            <NewUserLaunchpad />
          </>
        ) : (
          <>
            <CreditOverview />
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <ActionsDue />
              <InvoicesReady />
            </div>
          </>
        )}
        {!isNewUser && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-border bg-card p-4 md:hidden">
            <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand/15 text-brand">
              <Clock className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold">Credit limit increase under review</div>
              <p className="mt-1 text-[13px] text-muted-foreground">
                We'll notify you once the review is complete.
              </p>
              <button type="button" className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-brand">
                View Details <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
        {!isNewUser && <QuickActions />}
      </main>

      {tourStep !== null && (
        <TourOverlay
          step={tourStep}
          total={total}
          onNext={() =>
            setTourStep((s) => (s === null ? null : s + 1 >= total ? null : s + 1))
          }
          onPrev={() => setTourStep((s) => (s === null ? null : Math.max(0, s - 1)))}
          onClose={() => setTourStep(null)}
        />
      )}
    </div>
  );
}


function Header({
  isNewUser,
  onStartTour,
}: {
  isNewUser: boolean;
  onStartTour: () => void;
}) {
  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-3 pb-2 md:mb-4 md:pb-4 md:border-b md:border-border">
      <h1 className="text-2xl font-bold">SCF Dashboard</h1>
      <div className="flex items-center gap-3">
        {isNewUser && (
          <FinaButton variant="secondary" size="md" onClick={onStartTour}>
            Take a tour
          </FinaButton>
        )}
        <CreatePoButton />
        <FinaButton variant="tertiary" size="md" data-tour="language" className="hidden md:inline-flex">
          <Globe className="h-4 w-4" /> عربي
        </FinaButton>
      </div>
    </div>
  );
}

function QuickActions() {
  const actions = [
    { icon: FilePlus, title: "Create PO", desc: "Start a new purchase order", disabled: false },
    { icon: StickyNote, title: "Manage POs", desc: "Track active orders", disabled: false },
    { icon: History, title: "Settlement History", desc: "Review settlements", disabled: false },
    { icon: CreditCard, title: "Credit Requests", desc: "Pending approvals", disabled: false },
  ];
  return (
    <section className="glass-card mt-4 rounded-2xl border p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Quick Actions</h2>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:gap-3 md:grid-cols-2">
        {actions.map((a) => (
          <button
            key={a.title}
            disabled={a.disabled}
            aria-disabled={a.disabled || undefined}
            className={`group flex items-center gap-3 rounded-xl bg-warm-surface/80 px-4 py-3 text-left transition ${
              a.disabled
                ? "cursor-not-allowed opacity-45"
                : "hover:bg-warm-surface-hover"
            }`}
          >
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-card">
              <a.icon className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-bold leading-tight">{a.title}</span>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                {a.disabled ? "Available after your first PO" : a.desc}
              </span>
            </span>
            {a.disabled ? (
              <Lock className="h-4 w-4 flex-none text-muted-foreground/60" />
            ) : (
              <ArrowUpRight className="h-4 w-4 flex-none text-muted-foreground/70 transition group-hover:text-foreground" />
            )}
          </button>
        ))}
      </div>
    </section>
  );
}

function NewUserLaunchpad() {
  const navigate = useNavigate();
  const needs = [
    {
      icon: FileText,
      title: "PO document or item list",
      desc: "Upload, take a photo, or enter items manually.",
    },
    {
      icon: UserCheck,
      title: "Supplier details",
      desc: "CR number and a contact's name and mobile.",
    },
    {
      icon: Truck,
      title: "Delivery location",
      desc: "Address or map location.",
    },
  ];

  const creditFigure = (
    <span className="block bg-gradient-to-r from-[#9A4A0B] via-[#D9820F] to-[#F0B429] bg-clip-text font-extrabold leading-none tracking-tight text-transparent dark:from-[#F6B24A] dark:via-[#FFCB6D] dark:to-[#FFE9A8]">
      SAR 50,000
    </span>
  );

  return (
    <section className="relative mt-4 overflow-hidden rounded-2xl border border-warm-border bg-gradient-to-br from-[#F7FAF0] via-[#F5F8EF] to-[#EFF7E3] p-5 dark:from-[#1a2318] dark:via-[#171f14] dark:to-[#182215] sm:p-6">
      <div className="pointer-events-none absolute -right-10 -top-10 hidden h-48 w-48 rounded-full bg-[#F2C14E]/22 blur-2xl lg:block" />

      {/* Mobile: stacked launchpad per reference layout */}
      <div className="relative z-10 md:hidden">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#D4FA7C]/30 px-3 py-1 text-xs font-semibold text-brand dark:bg-[#D4FA7C]/10">
          <Clock className="h-3.5 w-3.5" /> 2-minute setup
        </span>
        <h2 className="mt-3 text-[22px] font-bold leading-tight text-foreground">
          Your SAR 50,000 credit is ready
        </h2>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Create your first purchase order in about 2 minutes.
        </p>
        <div className="my-4 h-px bg-warm-border" />
        <span className="block" data-tour="credit-banner">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Approved credit
          </span>
          <span className="mt-1 block text-[32px]">{creditFigure}</span>
        </span>
        <p className="mt-4 text-[13px] font-semibold text-foreground">Before you start</p>
        <ul className="mt-2">
          {needs.map((n) => (
            <li key={n.title} className="flex items-start gap-3 py-2">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-[#D4FA7C]/40 text-brand dark:bg-[#D4FA7C]/15">
                <n.icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="min-w-0 pt-0.5">
                <span className="block text-sm font-bold leading-tight">{n.title}</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{n.desc}</span>
              </span>
            </li>
          ))}
        </ul>
        <FinaButton size="lg" className="mt-4 w-full" onClick={() => navigate({ to: "/create-po" })}>
          Start your first PO
        </FinaButton>
        <button
          type="button"
          onClick={() => navigate({ to: "/create-po", search: { entry: "manual" } })}
          className="mt-3 w-full text-center text-sm font-semibold text-brand"
        >
          Enter details manually
        </button>
      </div>

      {/* Tablet/desktop: side-by-side layout */}
      <div className="relative z-10 hidden md:block">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#D4FA7C]/30 px-3 py-1 text-xs font-semibold text-brand dark:bg-[#D4FA7C]/10">
                <Clock className="h-3.5 w-3.5" /> 2-minute setup
              </span>
            </div>
            <h2 className="mt-3 text-[22px] font-bold leading-tight text-foreground">
              Your SAR 50,000 credit is ready
            </h2>
            <p className="mt-1.5 text-[15px] text-muted-foreground">
              Create your first purchase order in about 2 minutes.
            </p>
          </div>
          <div className="flex flex-none items-center gap-4 sm:gap-6 lg:justify-end">
            <span className="hidden h-14 w-px flex-none bg-warm-border lg:block" />
            <div className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Approved credit
              </span>
              <span className="mt-1 block text-[32px] sm:text-[38px]">{creditFigure}</span>
            </div>
          </div>
        </div>
        <p className="mt-5 text-[13px] font-semibold text-foreground">Before you start</p>
        <ul className="mt-2 grid gap-3 sm:grid-cols-3">
          {needs.map((n) => (
            <li key={n.title} className="rounded-xl bg-card/80 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4FA7C]/40 text-brand dark:bg-[#D4FA7C]/15">
                <n.icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="mt-3 block text-sm font-bold leading-tight">{n.title}</span>
              <span className="mt-1 block text-xs leading-snug text-muted-foreground">{n.desc}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <FinaButton size="lg" className="w-full sm:w-auto" onClick={() => navigate({ to: "/create-po" })}>
            Start your first PO
          </FinaButton>
          <FinaButton
            variant="secondary"
            size="lg"
            className="w-full sm:w-auto"
            onClick={() => navigate({ to: "/create-po", search: { entry: "manual" } })}
          >
            Enter details manually
          </FinaButton>
        </div>
      </div>
    </section>
  );
}

function ActionsDue() {
  const items = [
    {
      icon: Banknote,
      tone: "green",
      title: "Next repayment due",
      po: "PO-2025-045 · Instalment 2 of 3",
      amount: "SAR 12,400",
      due: "Due in 3 days",
      cta: "Pay Now",
    },
    {
      icon: CheckCircle2,
      tone: "amber",
      title: "Authorise payment",
      po: "PO-2041 · Alpha Traders",
      amount: "SAR 128,500",
      due: "Due today",
      cta: "Authorise",
    },
    {
      icon: Eye,
      tone: "teal",
      title: "Review supplier revision",
      po: "PO-2036 · Bright Metals Co.",
      amount: "SAR 84,200",
      due: "Due in 1 day",
      cta: "Review",
    },
    {
      icon: Upload,
      tone: "plum",
      title: "Upload invoice",
      po: "PO-2029 · Nova Logistics",
      amount: "SAR 46,700",
      due: "Due in 2 days",
      cta: "Upload",
    },
    {
      icon: CheckCircle2,
      tone: "amber",
      title: "Authorise payment",
      po: "PO-2018 · Coastal Supply",
      amount: "SAR 212,000",
      due: "Due in 3 days",
      cta: "Authorise",
    },
  ];
  const toneMap: Record<string, string> = {
    green: "bg-tile-green text-tile-green-fg",
    amber: "bg-tile-amber text-tile-amber-fg",
    teal: "bg-tile-teal text-tile-teal-fg",
    plum: "bg-tile-plum text-tile-plum-fg",
  };
  return (
    <section className="glass-card rounded-2xl border p-4 lg:col-span-2">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold">Actions Due on POs</h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-badge-alert px-2 py-0.5 text-[11px] font-semibold text-badge-alert-fg">
            <AlertCircle className="h-3 w-3" /> {items.length} pending
          </span>
        </div>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Complete these to keep your purchase orders moving.
        </p>
      </div>


      <ul className="mt-4 divide-y divide-border/50">
        {items.map((it, i) => (
          <li key={i} className="py-1 sm:py-3">
            {/* Mobile: tappable row, trailing chevron instead of a CTA button */}
            <button
              type="button"
              className="-mx-2 flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-warm-surface-hover active:bg-warm-surface-hover sm:hidden"
            >
              <span
                className={`flex h-10 w-10 flex-none items-center justify-center rounded-lg ${toneMap[it.tone]}`}
              >
                <it.icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{it.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{it.po}</span>
                <span className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="whitespace-nowrap font-semibold text-foreground">{it.amount}</span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Clock className="h-3 w-3" /> {it.due}
                  </span>
                </span>
              </span>
              <ChevronRight className="h-4 w-4 flex-none text-muted-foreground/70" />
            </button>
            {/* Desktop: inline row with the CTA flush right */}
            <div className="hidden sm:flex sm:items-center sm:gap-3">
              <span
                className={`flex h-10 w-10 flex-none items-center justify-center rounded-lg ${toneMap[it.tone]}`}
              >
                <it.icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="flex-none text-sm font-bold">{it.title}</span>
                  <span className="truncate text-xs text-muted-foreground">{it.po}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="whitespace-nowrap font-semibold text-foreground">{it.amount}</span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Clock className="h-3 w-3" /> {it.due}
                  </span>
                </div>
              </div>
              <FinaButton size="sm" className="sm:w-auto sm:flex-none">
                {it.cta}
              </FinaButton>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function InvoicesReady() {
  const invoices = [
    { id: "INV-8821", label: "Alpha Traders", date: "24 Jul", amount: "SAR 128,500" },
    { id: "INV-8815", label: "Bright Metals", date: "22 Jul", amount: "SAR 84,200" },
    { id: "INV-8808", label: "Nova Logistics", date: "20 Jul", amount: "SAR 46,700" },
    { id: "INV-8794", label: "Coastal Supply", date: "18 Jul", amount: "SAR 212,000" },
  ];
  return (
    <section className="glass-card hidden rounded-2xl border p-4 md:block">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold">Invoices Ready</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-foreground dark:bg-[#e6f7ee] dark:text-[#127a4a]">
              <FileCheck className="h-3 w-3" /> {invoices.length}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">Generated by Fina, ready to download.</p>
        </div>
      </div>

      <ul className="mt-4 space-y-2">
        {invoices.map((iv) => (
          <li
            key={iv.id}
            className="flex items-center gap-3 rounded-xl bg-muted px-3 py-2.5 transition hover:bg-muted-foreground/10 dark:bg-secondary dark:hover:bg-[#F0F7E4]/70"
          >
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-card">
              <FileText className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold">{iv.id}</div>
              <div className="truncate text-xs text-muted-foreground">
                {iv.label} · {iv.date}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-semibold">{iv.amount}</div>
              <button className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                <Download className="h-3 w-3" /> PDF
              </button>
            </div>
          </li>
        ))}
      </ul>

      <FinaButton variant="secondary" size="md" fullWidth className="mt-3">
        Download all
      </FinaButton>
    </section>
  );
}


const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function shade(hex: string, amount: number) {
  const h = hex.replace("#", "");
  const num = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  const adjust = (v: number) =>
    Math.max(0, Math.min(255, Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount))));
  const r = adjust((num >> 16) & 255);
  const g = adjust((num >> 8) & 255);
  const b = adjust(num & 255);
  return `rgb(${r} ${g} ${b})`;
}

function CreditOverview() {
  const [pieHover, setPieHover] = useState<{
    label: string;
    amount: string;
    color: string;
    x: number;
    y: number;
  } | null>(null);

  const innerRadius = 30;
  const outerRadius = 45;
  const segments = [
    { label: "SCF Usage", amount: "SAR 630,000", color: "#22c58a", dot: "#22c58a", pct: 18, outerRadius },
    { label: "Blocked for PO", amount: "SAR 840,000", color: "#f59e0b", dot: "#f59e0b", pct: 24, outerRadius },
    { label: "Credit Available", amount: "SAR 2,030,000", color: "#e5e7eb", dot: "#cbd5e1", pct: 58, outerRadius },
  ];

  const gapAngle = 0;
  const availableAngle = 180 - gapAngle * (segments.length - 1);

  function polar(cx: number, cy: number, r: number, deg: number) {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function segmentPath(cx: number, cy: number, innerR: number, outerR: number, startDeg: number, endDeg: number) {
    const innerStart = polar(cx, cy, innerR, startDeg);
    const innerEnd = polar(cx, cy, innerR, endDeg);
    const outerStart = polar(cx, cy, outerR, startDeg);
    const outerEnd = polar(cx, cy, outerR, endDeg);
    const largeArc = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${innerStart.x} ${innerStart.y} L ${outerStart.x} ${outerStart.y} A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y} L ${innerEnd.x} ${innerEnd.y} A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y} Z`;
  }

  let currentAngle = 180;
  const arcs = segments.map((s) => {
    const angle = (s.pct / 100) * availableAngle;
    const rotate = currentAngle;
    const endAngle = currentAngle + angle;
    const path = segmentPath(50, 50, innerRadius, s.outerRadius, rotate, endAngle);
    currentAngle += angle + gapAngle;
    return { ...s, rotate, endAngle, path };
  });

  const allCards = [
    { label: "Approved Credit", amount: "SAR 3,500,000", pct: undefined as number | undefined, dot: "#4D7C0F" },
    ...segments,
  ];

  return (
    <section className="glass-card rounded-2xl border p-4">
      <div className="grid h-full grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col">
          <div>
            <h2 className="text-lg font-bold">Credit Overview</h2>
            <p className="mt-1 text-[15px] text-muted-foreground">
              View your approved credit, SCF usage, blocked amounts, and available balance.
            </p>
          </div>

          <div className="mt-4 grid flex-1 grid-cols-2 gap-3">
            {allCards.map((s) => (
              <div
                key={s.label}
                className="flex flex-col justify-center rounded-xl bg-muted px-3 py-4 text-center"
              >
                <div className="flex items-center justify-center gap-2 text-[12px] text-foreground/80">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.dot }} />
                  <span className="truncate">
                    {s.label}{s.pct !== undefined ? ` (${s.pct}%)` : ""}
                  </span>
                </div>
                <div className="mt-1 text-[14px] font-bold">{s.amount}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex h-full items-center justify-center">
          <div className="relative w-full max-w-[420px]" style={{ aspectRatio: "100 / 55" }}>
            <svg
              viewBox="0 0 100 55"
              className="absolute inset-0 h-full w-full"
              onMouseLeave={() => setPieHover(null)}
            >
              <defs>
                {arcs.map((s) => (
                  <linearGradient key={s.label} id={`pieGrad-${slug(s.label)}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={shade(s.color, 0.18)} />
                    <stop offset="55%" stopColor={s.color} />
                    <stop offset="100%" stopColor={shade(s.color, -0.08)} />
                  </linearGradient>
                ))}
              </defs>

              {arcs.map((s) => {
                const isHovered = pieHover?.label === s.label;
                const midAngle = (s.rotate + s.endAngle) / 2;
                const midRad = (midAngle * Math.PI) / 180;
                const pop = isHovered ? 2.5 : 0;
                const dx = pop * Math.cos(midRad);
                const dy = pop * Math.sin(midRad);
                return (
                  <path
                    key={s.label}
                    d={s.path}
                    fill={`url(#pieGrad-${slug(s.label)})`}
                    className="cursor-pointer transition-all duration-200 ease-out"
                    style={{
                      transformOrigin: "50px 50px",
                      filter: isHovered ? "brightness(1.06) drop-shadow(0 2px 4px rgba(11,18,32,0.18))" : "none",
                      transform: `translate(${dx}px, ${dy}px)`,
                    }}
                    onMouseEnter={(e) => {
                      const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                      setPieHover({
                        label: s.label,
                        amount: s.amount,
                        color: s.color,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      });
                    }}
                    onMouseMove={(e) => {
                      const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                      setPieHover((prev) =>
                        prev
                          ? {
                              ...prev,
                              x: e.clientX - rect.left,
                              y: e.clientY - rect.top,
                            }
                          : prev
                      );
                    }}
                    onMouseLeave={() => setPieHover(null)}
                  />
                );
              })}
            </svg>

            {pieHover && (
              <div
                className="pointer-events-none absolute z-10 rounded-xl border border-border bg-card px-3 py-2 shadow-xl"
                style={{
                  left: Math.min(Math.max(pieHover.x + 12, 0), 100 * 3.2 - 120),
                  top: Math.max(pieHover.y - 52, 0),
                }}
              >
                <div className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: pieHover.color }} />
                  <span className="font-semibold text-foreground">{pieHover.label}</span>
                </div>
                <div className="mt-0.5 text-sm font-bold text-foreground">{pieHover.amount}</div>
              </div>
            )}

            <div
              className="pointer-events-none absolute left-0 right-0 flex flex-col items-center"
              style={{ bottom: "9.09%" }}
            >
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Available
              </span>
              <span className="text-[18px] font-bold text-foreground">SAR 2,030,000</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
