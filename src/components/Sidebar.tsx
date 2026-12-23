import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  FileText,
  RefreshCw,
  Users,
  Bell,
  Settings,
  LogOut,
  PanelLeft,
  ChevronRight,
  ChevronDown,
  ClipboardList,
  Receipt,
  CreditCard,
  BookUser,
  Network,
} from "lucide-react";
import finaLogo from "@/assets/fina-logo.svg";
import { ThemeToggle } from "@/components/ThemeToggle";

type NavChild = {
  label: string;
  to: "/purchase-orders" | "/invoice-financing" | "/bnpl-orders" | "/suppliers" | "/fina-network";
  icon: typeof FileText;
  active: boolean;
};
type NavGroup = { label: string; icon: typeof FileText; tour: string; children: NavChild[] };

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const under = (...prefixes: string[]) => prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  const groups: NavGroup[] = [
    {
      label: "Orders",
      icon: FileText,
      tour: "purchase-orders",
      children: [
        { label: "Purchase Orders", to: "/purchase-orders", icon: ClipboardList, active: under("/purchase-orders", "/po") },
        { label: "Invoice Financing", to: "/invoice-financing", icon: Receipt, active: under("/invoice-financing") },
        { label: "BNPL Orders", to: "/bnpl-orders", icon: CreditCard, active: under("/bnpl-orders") },
      ],
    },
    {
      label: "Suppliers",
      icon: Users,
      tour: "suppliers",
      children: [
        { label: "My Suppliers", to: "/suppliers", icon: BookUser, active: under("/suppliers", "/supplier") },
        {
          label: "FINA Network",
          to: "/fina-network",
          icon: Network,
          active: under("/fina-network", "/network-supplier", "/share-requirement", "/requirement"),
        },
      ],
    },
  ];
  const ordersGroup = groups[0]!;
  const suppliersGroup = groups[1]!;

  // A group opens by default when one of its screens is active.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(groups.map((g) => [g.label, g.children.some((c) => c.active)])),
  );
  const toggleGroup = (label: string) => setOpenGroups((o) => ({ ...o, [label]: !o[label] }));

  const linkClass = (active: boolean) =>
    `flex items-center gap-3 rounded-md py-2.5 text-[15px] ${
      collapsed ? "w-11 justify-center px-0" : "w-full px-3"
    } ${active ? "bg-foreground/5 font-semibold" : "hover:bg-foreground/5"}`;

  const renderGroup = (group: NavGroup) => {
    const groupActive = group.children.some((c) => c.active);
    const open = !!openGroups[group.label];
    if (collapsed) {
      return (
        <button
          key={group.label}
          type="button"
          onClick={() => {
            onToggle();
            setOpenGroups((o) => ({ ...o, [group.label]: true }));
          }}
          data-tour={group.tour}
          aria-label={group.label}
          aria-expanded={open}
          className={`flex w-11 items-center justify-center rounded-md py-2.5 ${
            groupActive ? "bg-foreground/5 font-semibold" : "hover:bg-foreground/5"
          }`}
        >
          <group.icon className="h-5 w-5" />
        </button>
      );
    }
    return (
      <div key={group.label} className="flex flex-col">
        <button
          type="button"
          onClick={() => toggleGroup(group.label)}
          data-tour={group.tour}
          aria-expanded={open}
          className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-[15px] hover:bg-foreground/5 ${
            groupActive && !open ? "bg-foreground/5 font-semibold" : ""
          }`}
        >
          <span className="flex items-center gap-3">
            <group.icon className="h-5 w-5" />
            {group.label}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : "rotate-0"}`}
          />
        </button>
        {open && (
          <div className="ml-[22px] flex flex-col gap-0.5 border-l border-border py-1 pl-3">
            {group.children.map((child) => (
              <Link
                key={child.label}
                to={child.to}
                aria-current={child.active ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[14px] ${
                  child.active
                    ? "bg-foreground/10 font-semibold text-foreground"
                    : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                }`}
              >
                <child.icon className="h-4 w-4 shrink-0" />
                {child.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      className={`h-screen flex-shrink-0 overflow-hidden hidden md:flex flex-col border-r border-border bg-gradient-to-b from-[#EDF6DD] via-[#F6FBF0] to-[#E3F0D1] text-foreground shadow-[var(--shadow-sidebar)] backdrop-blur-xl py-4 transition-all duration-200 dark:bg-none dark:bg-glass-tint ${
        collapsed ? "w-[96px] items-center px-4" : "w-[280px] px-4"
      }`}
    >
      <div
        className={`mb-6 flex w-full flex-none items-center ${
          collapsed ? "justify-center" : "justify-between"
        }`}
      >
        {!collapsed && <img src={finaLogo} alt="Fina" className="h-7 w-auto dark:invert" />}
        <button onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="text-muted-foreground hover:text-foreground">
          <PanelLeft className="h-5 w-5" />
        </button>
      </div>


      <nav className={`flex min-h-0 flex-col gap-1 overflow-y-auto ${collapsed ? "items-center" : ""}`}>
        <Link to="/" data-tour="dashboard" className={linkClass(pathname === "/")}>
          <LayoutDashboard className="h-5 w-5" />
          {!collapsed && "Dashboard"}
        </Link>

        {renderGroup(ordersGroup)}

        <Link to="/repayments" data-tour="repayments" className={linkClass(under("/repayments"))}>
          <RefreshCw className="h-5 w-5" />
          {!collapsed && "Repayments"}
        </Link>

        {renderGroup(suppliersGroup)}
      </nav>

      <div className={`mt-auto w-full flex-none pt-3 ${collapsed ? "space-y-1" : "space-y-3"}`}>
        {!collapsed && (
           <div data-tour="credit-banner" className="rounded-lg border border-border bg-white p-3 dark:bg-card/60">
            <div className="text-[13px] font-semibold leading-snug">
              Credit limit increase under review
            </div>
             <p className="mt-1 text-[12px] leading-snug text-muted-foreground">
              We'll notify you once the review is complete.
            </p>
             <button className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-brand">
              View Details <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

         <div className={`space-y-1 pt-2 ${collapsed ? "flex flex-col items-center" : ""}`}>
           <ThemeToggle collapsed={collapsed} />
          <button
            data-tour="notifications"
             className={`flex items-center gap-3 rounded-md py-2.5 text-[15px] hover:bg-foreground/5 ${
              collapsed ? "w-11 justify-center px-0" : "w-full px-3"
            }`}
          >
            <Bell className="h-5 w-5" /> {!collapsed && "Notifications"}
          </button>
          <button
            data-tour="profile"
             className={`flex items-center gap-3 rounded-md py-2.5 text-[15px] hover:bg-foreground/5 ${
              collapsed ? "w-11 justify-center px-0" : "w-full px-3"
            }`}
          >
            <Settings className="h-5 w-5" /> {!collapsed && "Profile Settings"}
          </button>
          <button
             className={`flex items-center gap-3 rounded-md py-2.5 text-[15px] text-destructive hover:bg-foreground/5 ${
              collapsed ? "w-11 justify-center px-0" : "w-full px-3"
            }`}
          >
            <LogOut className="h-5 w-5" /> {!collapsed && "Log Out"}
          </button>
        </div>
      </div>
    </aside>
  );
}
