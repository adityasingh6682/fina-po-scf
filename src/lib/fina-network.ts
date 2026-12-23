/**
 * FINA Network directory: verified suppliers a buyer can discover.
 * Browser-safe sample data and the matching rules for search and filters.
 */
export type NetworkCategoryId = "food" | "retail" | "manufacturing";
export type NetworkCategoryFilter = NetworkCategoryId | "all";

export type NetworkSupplier = {
  id: string;
  name: string;
  initials: string;
  category: NetworkCategoryId;
  city: string;
  address: string;
  /** Dialable number for the tel: link. */
  phone: string;
  displayPhone: string;
};

export const NETWORK_CATEGORIES: { id: NetworkCategoryFilter; name: string; sub: string }[] = [
  { id: "food", name: "Food & Beverage", sub: "Restaurants, cafes & suppliers" },
  { id: "retail", name: "Retail", sub: "Shops, stores & distributors" },
  { id: "manufacturing", name: "Manufacturing", sub: "Production & industrial supplies" },
  { id: "all", name: "All Categories", sub: "Browse all suppliers" },
];

export const NETWORK_SUPPLIERS: NetworkSupplier[] = [
  { id: "s1", name: "Dasan M", initials: "D", category: "manufacturing", city: "Al-Kharj", address: "4890, Al-Kharj, Eastern, 38922, Saudi Arabia", phone: "+966500090011", displayPhone: "+966 50 009 0011" },
  { id: "s2", name: "Saudi Tech", initials: "ST", category: "retail", city: "Riyadh", address: "Olaya St, Al Olaya, Riyadh, 12211, Saudi Arabia", phone: "+966552148830", displayPhone: "+966 55 214 8830" },
  { id: "s3", name: "ABC Electronics", initials: "AE", category: "retail", city: "Riyadh", address: "King Abdullah Rd, Riyadh, 12451, Saudi Arabia", phone: "+966548921104", displayPhone: "+966 54 892 1104" },
  { id: "s4", name: "Al-Fahd Industrial Co", initials: "AF", category: "manufacturing", city: "Dammam", address: "2nd Industrial City, Dammam, 34326, Saudi Arabia", phone: "+966537714209", displayPhone: "+966 53 771 4209" },
  { id: "s5", name: "Najd Wholesale Foods", initials: "NF", category: "food", city: "Riyadh", address: "Al Sulay District, Riyadh, 14273, Saudi Arabia", phone: "+966563019942", displayPhone: "+966 56 301 9942" },
  { id: "s6", name: "Red Sea Roasters Supply", initials: "RS", category: "food", city: "Jeddah", address: "Al Rawdah, Jeddah, 23434, Saudi Arabia", phone: "+966506127731", displayPhone: "+966 50 612 7731" },
];

export function categoryName(id: NetworkCategoryFilter): string {
  return NETWORK_CATEGORIES.find((c) => c.id === id)?.name ?? "All Categories";
}

export function findNetworkSupplier(id: string | null | undefined): NetworkSupplier | undefined {
  return id ? NETWORK_SUPPLIERS.find((s) => s.id === id) : undefined;
}

export function networkCities(suppliers: NetworkSupplier[] = NETWORK_SUPPLIERS): string[] {
  return [...new Set(suppliers.map((s) => s.city))].sort();
}

const digits = (s: string) => s.replace(/\D/g, "");

/**
 * Search matches supplier name, category, city/address and phone only —
 * never items or SKUs, which the directory does not hold.
 */
export function filterNetworkSuppliers(
  filter: { q?: string; city?: string; category?: NetworkCategoryFilter | null },
  suppliers: NetworkSupplier[] = NETWORK_SUPPLIERS,
): NetworkSupplier[] {
  const q = (filter.q ?? "").trim().toLowerCase();
  const qDigits = digits(q);
  return suppliers.filter((s) => {
    if (filter.category && filter.category !== "all" && s.category !== filter.category) return false;
    if (filter.city && s.city !== filter.city) return false;
    if (!q) return true;
    const text = [s.name, categoryName(s.category), s.city, s.address, s.displayPhone].join(" ").toLowerCase();
    if (text.includes(q)) return true;
    return qDigits.length >= 3 && digits(s.phone).includes(qDigits);
  });
}

export function categoryCount(
  id: NetworkCategoryFilter,
  suppliers: NetworkSupplier[] = NETWORK_SUPPLIERS,
): number {
  return id === "all" ? suppliers.length : suppliers.filter((s) => s.category === id).length;
}
