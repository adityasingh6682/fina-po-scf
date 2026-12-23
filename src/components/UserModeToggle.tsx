import { useRouterState } from "@tanstack/react-router";
import { useUserMode } from "@/hooks/useUserMode";

// Prototype-only control. Hidden inside the Create PO flow and the individual PO
// screen, which already own the bottom of the screen on phones (see MobileChrome).
const HIDDEN_PREFIXES = ["/create-po", "/po/"];

const TOAST_HINT = "Prototype control — preview the app as a new or an existing user";

/** True on the screens that shouldn't show the demo switch at all. */
function useHiddenForRoute() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function ModeButtons({ isNewUser, setIsNewUser }: {
  isNewUser: boolean;
  setIsNewUser: (v: boolean) => void;
}) {
  const off = "text-muted-foreground hover:text-foreground";
  const on = "bg-primary/15 font-semibold text-primary";
  return (
    <>
      <button
        type="button"
        onClick={() => setIsNewUser(true)}
        aria-pressed={isNewUser}
        className={`rounded-full px-2 py-0.5 text-[11px] leading-5 transition-colors ${
          isNewUser ? on : off
        }`}
      >
        New
      </button>
      <button
        type="button"
        onClick={() => setIsNewUser(false)}
        aria-pressed={!isNewUser}
        className={`rounded-full px-2 py-0.5 text-[11px] leading-5 transition-colors ${
          !isNewUser ? on : off
        }`}
      >
        Existing
      </button>
    </>
  );
}

/**
 * Tiny corner switch used only to preview the app as a new or an existing user.
 * On desktop it sits in the bottom-right corner, quiet — dashed outline, low
 * opacity until hovered — so it never competes with the real product UI.
 * On phones the same control lives inside the top bar (see UserModeToggleInline)
 * so it can never float over page content.
 */
export function UserModeToggle() {
  const [isNewUser, setIsNewUser] = useUserMode();
  const hidden = useHiddenForRoute();

  if (hidden) return null;

  return (
    <div
      title={TOAST_HINT}
      className="fixed right-5 bottom-5 z-50 hidden items-center gap-1 rounded-full border border-dashed border-border bg-card/80 py-1 pl-2 pr-1 opacity-55 backdrop-blur-md transition-opacity duration-200 hover:opacity-100 focus-within:opacity-100 md:flex"
    >
      <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
        Demo
      </span>
      <span aria-hidden className="h-3 w-px bg-border" />
      <ModeButtons isNewUser={isNewUser} setIsNewUser={setIsNewUser} />
    </div>
  );
}

/** The phone version of the same control, tucked into the mobile top bar. */
export function UserModeToggleInline() {
  const [isNewUser, setIsNewUser] = useUserMode();
  const hidden = useHiddenForRoute();

  if (hidden) return null;

  return (
    <div
      title={TOAST_HINT}
      className="flex items-center gap-1 rounded-full border border-dashed border-border bg-card/60 py-0.5 pl-1.5 pr-0.5 opacity-70"
    >
      <ModeButtons isNewUser={isNewUser} setIsNewUser={setIsNewUser} />
    </div>
  );
}
