/**
 * Saved delivery addresses for the requirement form (prototype, session-scoped).
 * Pure helpers take and return lists so they can be tested without a browser.
 */
export type SavedAddress = {
  id: string;
  label: string;
  street: string;
  city: string;
  lastUsed: boolean;
};

export const SEED_ADDRESSES: SavedAddress[] = [
  { id: "addr_1", label: "Riyadh Head Office", street: "King Fahad Road, Al Olaya", city: "Riyadh", lastUsed: true },
  { id: "addr_2", label: "Al Sulay Warehouse", street: "Exit 18, Al Sulay Industrial Area", city: "Riyadh", lastUsed: false },
  { id: "addr_3", label: "Jeddah Branch", street: "Prince Sultan Road, Al Rawdah", city: "Jeddah", lastUsed: false },
];

const KEY = "fina.savedAddresses";

export function readSavedAddresses(): SavedAddress[] {
  if (typeof window === "undefined") return SEED_ADDRESSES;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SavedAddress[]) : SEED_ADDRESSES;
  } catch {
    return SEED_ADDRESSES;
  }
}

export function writeSavedAddresses(list: SavedAddress[]) {
  window.sessionStorage.setItem(KEY, JSON.stringify(list));
}

export function lastUsedAddress(list: SavedAddress[]): SavedAddress | undefined {
  return list.find((a) => a.lastUsed) ?? list[0];
}

export function findAddress(list: SavedAddress[], id: string | null | undefined): SavedAddress | undefined {
  return list.find((a) => a.id === id);
}

/** Marks one address as the last used; every other address loses the mark. */
export function markLastUsed(list: SavedAddress[], id: string): SavedAddress[] {
  if (!list.some((a) => a.id === id)) return list;
  return list.map((a) => ({ ...a, lastUsed: a.id === id }));
}

/** Adds a new address or replaces the one with the same id. */
export function upsertAddress(list: SavedAddress[], address: Omit<SavedAddress, "lastUsed">): SavedAddress[] {
  const existing = list.find((a) => a.id === address.id);
  if (existing) return list.map((a) => (a.id === address.id ? { ...address, lastUsed: a.lastUsed } : a));
  return [...list, { ...address, lastUsed: list.length === 0 }];
}

/** Removes an address; if it carried the last-used mark, the first remaining one takes it. */
export function removeAddress(list: SavedAddress[], id: string): SavedAddress[] {
  const rest = list.filter((a) => a.id !== id);
  if (rest.length > 0 && !rest.some((a) => a.lastUsed)) {
    return rest.map((a, i) => ({ ...a, lastUsed: i === 0 }));
  }
  return rest;
}
