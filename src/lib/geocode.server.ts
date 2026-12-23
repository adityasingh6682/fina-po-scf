const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_maps";

export type GeoResult = { address: string; city: string; lat: number; lng: number };

type AddressComponent = { long_name: string; types: string[] };

function cityFrom(components: AddressComponent[]): string {
  const priorities = [
    "locality",
    "postal_town",
    "administrative_area_level_2",
    "administrative_area_level_1",
  ];
  for (const type of priorities) {
    const hit = components.find((c) => c.types.includes(type));
    if (hit) return hit.long_name;
  }
  return "";
}

/**
 * Geocoding via the Google Maps connector gateway. The gateway injects Google's
 * key; both credentials stay server-only. Returns null on any recoverable failure.
 */
export async function geocode(params: URLSearchParams): Promise<GeoResult | null> {
  const LOVABLE_API_KEY = process.env["LOVABLE_API_KEY"];
  const GOOGLE_MAPS_API_KEY = process.env["GOOGLE_MAPS_API_KEY"];
  if (!LOVABLE_API_KEY || !GOOGLE_MAPS_API_KEY) {
    console.error("Missing Google Maps connector credentials");
    return null;
  }

  let response: Response;
  try {
    response = await fetch(`${GATEWAY_URL}/maps/api/geocode/json?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "X-Connection-Api-Key": GOOGLE_MAPS_API_KEY,
      },
    });
  } catch (error) {
    console.error("Geocoding request failed:", error);
    return null;
  }

  if (response.status === 403) {
    const payload = (await response.json().catch(() => ({}))) as {
      error?: { details?: Array<{ reason?: string }> };
    };
    const reason = payload.error?.details?.find((d) => d.reason)?.reason;
    console.error(`Geocoding denied (403): ${reason ?? "unknown reason"}`);
    return null;
  }
  if (!response.ok) {
    const body = await response.text();
    console.error(`Geocoding failed [${response.status}]: ${body}`);
    return null;
  }

  const data = (await response.json()) as {
    results?: Array<{
      formatted_address: string;
      address_components: AddressComponent[];
      geometry: { location: { lat: number; lng: number } };
    }>;
  };
  const first = data.results?.[0];
  if (!first) return null;
  return {
    address: first.formatted_address,
    city: cityFrom(first.address_components ?? []),
    lat: first.geometry.location.lat,
    lng: first.geometry.location.lng,
  };
}
