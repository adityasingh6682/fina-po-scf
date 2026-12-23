import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  LayoutDashboard,
  FileText,
  RefreshCw,
  Users,
  Bell,
  User,
  Globe,
  LogOut,
  Moon,
  Sun,
  Plus,
} from "lucide-react";
import finaLogo from "@/assets/fina-logo.svg";
import { useTheme } from "@/hooks/useTheme";
import { useUserMode } from "@/hooks/useUserMode";
import { UserModeToggleInline } from "@/components/UserModeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const LANGUAGES = ["English", "العربية"];

export function MobileTopBar() {
  const [theme, setTheme] = useTheme();
  const isDark = theme === "dark";

  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-glass-tint px-4 backdrop-blur-xl md:hidden">
      <img src={finaLogo} alt="Fina" className="h-6 w-auto dark:invert" />

      <UserModeToggleInline />


      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Notifications"
          data-tour="notifications"
          className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-foreground/5"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-destructive" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Profile"
              data-tour="profile"
              className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card/60 hover:bg-foreground/5"
            >
              <User className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Globe className="mr-2 h-4 w-4" /> Language
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {LANGUAGES.map((lang) => (
                  <DropdownMenuItem key={lang}>{lang}</DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem onSelect={() => setTheme(isDark ? "light" : "dark")}>
              {isDark ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
              {isDark ? "Light mode" : "Dark mode"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" /> Log Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

const NAV = [
  { icon: LayoutDashboard, label: "Dashboard", to: "/", tour: "dashboard" },
  { icon: FileText, label: "Orders", to: "/purchase-orders", tour: "purchase-orders" },
  { icon: RefreshCw, label: "Repayments", to: "/repayments", tour: "repayments" },
  { icon: Users, label: "Suppliers", to: "/suppliers", tour: "suppliers" },
];

// Routes that own the bottom of the screen with their own action bar: the
// Create PO flow's Next bar, the individual PO screen's pinned CTA, the
// requirement form's submit bar and the network supplier profile's actions.
function ownsBottom(pathname: string) {
  return (
    pathname.startsWith("/create-po") ||
    pathname.startsWith("/po/") ||
    pathname.startsWith("/share-requirement") ||
    pathname.startsWith("/network-supplier/")
  );
}

export function MobileBottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [isNewUser] = useUserMode();

  if (ownsBottom(pathname)) return null;

  // New users are guided by the dashboard launchpad, so the create-PO shortcut
  // stays out of the way there.
  const showCreate = !(isNewUser && pathname === "/");

  const isActive = (to: string) => {
    if (to === "/") return pathname === "/";
    if (to === "/purchase-orders")
      return pathname.startsWith("/purchase-orders") || pathname.startsWith("/po/") || pathname.startsWith("/bnpl-orders") || pathname.startsWith("/invoice-financing");
    if (to === "/suppliers")
      return (
        pathname.startsWith("/suppliers") ||
        pathname.startsWith("/supplier/") ||
        pathname.startsWith("/fina-network") ||
        pathname.startsWith("/network-supplier/") ||
        pathname.startsWith("/requirement/")
      );
    return pathname.startsWith(to);
  };

  return (
    <nav
      className={`fixed inset-x-0 bottom-0 z-40 grid min-h-[var(--mobile-nav-h)] border-t border-border bg-glass-tint pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden ${
        showCreate ? "grid-cols-5" : "grid-cols-4"
      }`}
    >
      {NAV.slice(0, 2).map((item) => (
        <NavItem key={item.label} item={item} pathname={pathname} isActive={isActive} />
      ))}

      {showCreate && (
        <div className="flex items-start justify-center">
          <Link
            to="/create-po"
            aria-label="Create PO"
            className="-mt-5 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 ring-4 ring-background transition-transform active:scale-95"
          >
            <Plus className="h-6 w-6" strokeWidth={2.5} />
          </Link>
        </div>
      )}

      {NAV.slice(2).map((item) => (
        <NavItem key={item.label} item={item} pathname={pathname} isActive={isActive} />
      ))}
    </nav>
  );
}

function NavItem({
  item,
  pathname,
  isActive,
}: {
  item: (typeof NAV)[number];
  pathname: string;
  isActive: (to: string) => boolean;
}) {
  const active = isActive(item.to);
  return (
    <Link
      to={item.to}
      data-tour={item.tour}
      className={`flex flex-col items-center gap-1 py-2.5 text-[11px] ${
        active ? "font-semibold text-foreground" : "text-muted-foreground"
      }`}
    >
      <item.icon className="h-5 w-5" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

export function MobileChrome({ actionBar }: { actionBar?: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navHidden = ownsBottom(pathname);

  return (
    <>
      <MobileTopBar />
      {actionBar ? (
        <div
          className={`fixed inset-x-0 z-40 border-t border-border bg-glass-tint px-4 py-3 backdrop-blur-xl md:hidden ${
            navHidden
              ? "bottom-0 pb-[calc(env(safe-area-inset-bottom)+12px)]"
              : "bottom-[calc(var(--mobile-nav-h)+env(safe-area-inset-bottom))]"
          }`}
        >
          {actionBar}
        </div>
      ) : null}
      <MobileBottomNav />
    </>
  );
}
