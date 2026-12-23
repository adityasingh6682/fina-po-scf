import type { DeliveryDetails } from "./PoDeliveryStep";

/** Design-preview fixture only; no address extraction is performed. */
export function sampleFetchedDeliveryDetails(): DeliveryDetails {
  return {
    address: "King Fahd Road, Al Olaya, Riyadh, Saudi Arabia",
    city: "Riyadh",
    date: "",
  };
}

/**
 * Applies a map pin to the delivery draft. The pin always records its spot; the
 * address and city only change when the pin resolved to a readable place, so a
 * blank (unfetched) address stays blank until the pin fills it in.
 */
export function applyPickedLocation(
  delivery: DeliveryDetails,
  picked: { lat: number; lng: number; address?: string; city?: string },
): DeliveryDetails {
  return {
    ...delivery,
    lat: picked.lat,
    lng: picked.lng,
    ...(picked.address ? { address: picked.address } : {}),
    ...(picked.city ? { city: picked.city } : {}),
  };
}

export type DeliveryFieldErrors = { address?: string; city?: string; date?: string };

/** Required delivery fields: address, city and the expected delivery date. */
export function validateDeliveryDetails(delivery: DeliveryDetails): DeliveryFieldErrors {
  const errors: DeliveryFieldErrors = {};
  if (!delivery.address.trim()) errors.address = "Enter the delivery address";
  if (!delivery.city.trim()) errors.city = "Enter the city";
  if (!delivery.date) errors.date = "Select the expected delivery date";
  return errors;
}

export function isDeliveryDetailsValid(delivery: DeliveryDetails): boolean {
  return Object.keys(validateDeliveryDetails(delivery)).length === 0;
}
