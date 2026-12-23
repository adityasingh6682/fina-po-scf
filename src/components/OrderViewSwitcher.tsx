import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookUser, Check, ChevronDown, ClipboardList, CreditCard, Network, Receipt } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

type View<K extends string> = {
  key: K;
  label: string;
  subtitle: string;
  icon: typeof Check;
  to: "/bnpl-orders" | "/purchase-orders" | "/invoice-financing" | "/suppliers" | "/fina-network";
};

export type OrderView = "po" | "invoice" | "bnpl";
export type SupplierView = "mine" | "network";

/** Order streams, in the same order as the sidebar's Orders group. */
export const ORDER_VIEWS: View<OrderView>[] = [
  { key: "po", label: "Purchase Orders", subtitle: "Self initiated and account manager POs", icon: ClipboardList, to: "/purchase-orders" },
  { key: "invoice", label: "Invoice Financing", subtitle: "Finance supplier invoices already issued", icon: Receipt, to: "/invoice-financing" },
  { key: "bnpl", label: "BNPL Orders", subtitle: "Buy now, pay later orders", icon: CreditCard, to: "/bnpl-orders" },
];

/** Supplier screens, in the same order as the sidebar's Suppliers group. */
export const SUPPLIER_VIEWS: View<SupplierView>[] = [
  { key: "mine", label: "My Suppliers", subtitle: "Suppliers you already buy from", icon: BookUser, to: "/suppliers" },
  { key: "network", label: "FINA Network", subtitle: "Discover verified suppliers and share requirements", icon: Network, to: "/fina-network" },
];

/**
 * Mobile-only page title with a chevron that opens a bottom drawer to switch
 * between the screens of one sidebar group (mirrors the desktop sidebar).
 */
function SectionSwitcher<K extends string>({
  heading,
  views,
  active,
  title,
}: {
  heading: string;
  views: View<K>[];
  active: K;
  title: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile: tappable title */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Switch ${heading.toLowerCase()} view`}
        className="flex min-w-0 items-center gap-1.5 text-left md:hidden"
      >
        <span className="truncate text-2xl font-bold">{title}</span>
        <ChevronDown className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
      </button>

      {/* Tablet/desktop: plain title */}
      <h1 className="hidden text-2xl font-bold md:block">{title}</h1>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle>{heading}</DrawerTitle>
          </DrawerHeader>
          <div className="flex flex-col gap-1 px-4 pb-8">
            {views.map((view) => {
              const isActive = view.key === active;
              return (
                <Link
                  key={view.key}
                  to={view.to}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                    isActive
                      ? "border-brand/40 bg-brand/10"
                      : "border-border bg-card hover:bg-foreground/5"
                  }`}
                >
                  <span
                    className={`grid h-10 w-10 flex-none place-items-center rounded-lg ${
                      isActive
                        ? "bg-brand text-primary-foreground"
                        : "bg-foreground/5 text-muted-foreground"
                    }`}
                  >
                    <view.icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {view.label}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {view.subtitle}
                    </span>
                  </span>
                  {isActive && <Check className="h-5 w-5 flex-none text-brand" />}
                </Link>
              );
            })}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}

export function OrderViewSwitcher({ active, title }: { active: OrderView; title: string }) {
  return <SectionSwitcher heading="Orders" views={ORDER_VIEWS} active={active} title={title} />;
}

export function SupplierViewSwitcher({ active, title }: { active: SupplierView; title: string }) {
  return <SectionSwitcher heading="Suppliers" views={SUPPLIER_VIEWS} active={active} title={title} />;
}
