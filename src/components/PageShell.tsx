import type { ReactNode } from "react";
import { Sidebar } from "@/components/Sidebar";
import { MobileChrome } from "@/components/MobileChrome";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";

/** App frame for a screen: sidebar, phone top/bottom bars and the scrolling content area. */
export function PageShell({
  children,
  actionBar,
  pinnedBottom = false,
}: {
  children: ReactNode;
  /** Phone-only action pinned to the bottom of the screen. */
  actionBar?: ReactNode;
  /** Leave room for a pinned action bar instead of the bottom navigation. */
  pinnedBottom?: boolean;
}) {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  return (
    <div className="flex h-screen overflow-hidden bg-[image:var(--shell-gradient)] font-sans text-foreground">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <MobileChrome actionBar={actionBar} />
      <main
        className={`h-screen min-w-0 flex-1 overflow-y-auto px-4 py-4 pt-[72px] md:pt-4 md:pb-6 ${
          pinnedBottom ? "pb-[128px]" : "pb-24"
        }`}
      >
        {children}
      </main>
    </div>
  );
}
