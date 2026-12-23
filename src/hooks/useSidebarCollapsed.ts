import { useCallback, useSyncExternalStore } from "react";

/**
 * Tablet range: the sidebar is visible from Tailwind's `md` (768px) up, and a
 * 280px expanded rail crowds the content until `lg` (1024px), so tablet widths
 * start collapsed.
 */
const TABLET_QUERY = "(min-width: 768px) and (max-width: 1023px)";

// Manual choice is shared across every screen: null means "follow the width".
let manualChoice: boolean | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(onStoreChange: () => void) {
  const mq = window.matchMedia(TABLET_QUERY);
  mq.addEventListener("change", onStoreChange);
  listeners.add(onStoreChange);
  return () => {
    mq.removeEventListener("change", onStoreChange);
    listeners.delete(onStoreChange);
  };
}

function getSnapshot() {
  return manualChoice ?? window.matchMedia(TABLET_QUERY).matches;
}

// Server and first client render agree on "expanded"; the real width is applied
// right after hydration, so the sidebar never hydration-mismatches.
function getServerSnapshot() {
  return false;
}

/**
 * Sidebar collapse state shared by every screen: collapsed by default on tablet
 * widths, expanded elsewhere, and a manual toggle always wins from then on.
 */
export function useSidebarCollapsed(): [
  boolean,
  (v: boolean | ((prev: boolean) => boolean)) => void,
] {
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setCollapsed = useCallback(
    (v: boolean | ((prev: boolean) => boolean)) => {
      manualChoice = typeof v === "function" ? v(getSnapshot()) : v;
      emit();
    },
    [],
  );

  return [collapsed, setCollapsed];
}

/** Current manual choice (`null` = follow the width). Used to restore it later. */
export function getSidebarCollapsedChoice(): boolean | null {
  return manualChoice;
}

/**
 * Open or close the sidebar from outside a screen — the guided tour uses this
 * for the one step that points at content only shown while expanded.
 */
export function setSidebarCollapsedFromOutside(v: boolean | null) {
  manualChoice = v;
  emit();
}
