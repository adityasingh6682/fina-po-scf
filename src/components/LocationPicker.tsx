import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { reverseGeocode } from "@/lib/geocode.functions";

/** Riyadh — sensible default center for a Saudi Arabia delivery address. */
const DEFAULT_CENTER = { lat: 24.7136, lng: 46.6753 };

export type PickedLocation = { lat: number; lng: number; address?: string; city?: string };

// Minimal shims — the Maps JS API is loaded as a script, not an npm module.
interface GLatLng {
  lat(): number;
  lng(): number;
}
interface GMap {
  panTo(p: { lat: number; lng: number }): void;
  addListener(ev: string, fn: (e: { latLng?: GLatLng | null }) => void): void;
}
interface GMarker {
  setPosition(p: { lat: number; lng: number }): void;
  setMap(m: GMap | null): void;
  getPosition(): GLatLng | null;
  addListener(ev: string, fn: () => void): void;
}
interface GMapsNs {
  Map: new (el: HTMLElement, opts: Record<string, unknown>) => GMap;
  Marker: new (opts: Record<string, unknown>) => GMarker;
}

declare global {
  interface Window {
    google?: { maps?: GMapsNs };
    __finaMapsReady?: () => void;
    __finaMapsLoading?: Promise<void>;
  }
}

function loadMapsScript(onReady: () => void, onError: () => void): void {
  // Keep the pending load on window so remounts and hot updates share it.
  if (window.__finaMapsLoading) {
    void window.__finaMapsLoading.then(onReady).catch(onError);
    return;
  }
  if (window.google?.maps?.Map && window.google.maps.Marker) {
    onReady();
    return;
  }
  const key = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"];
  const channel = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"];
  if (!key) {
    onError();
    return;
  }
  window.__finaMapsLoading = new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Map loading timed out")), 30000);
    window.__finaMapsReady = () => {
      window.clearTimeout(timer);
      if (window.google?.maps?.Map && window.google.maps.Marker) resolve();
      else reject(new Error("Map API unavailable"));
    };
    // Reuse an in-flight script rather than loading Google's module registry twice.
    const existing = document.querySelector<HTMLScriptElement>('script[src*="maps.googleapis.com/maps/api/js"]');
    if (existing) return;
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&loading=async&callback=__finaMapsReady&channel=${channel}`;
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error("Map script could not load"));
    };
    document.head.appendChild(script);
  });
  void window.__finaMapsLoading.then(onReady).catch(onError);
}

/**
 * Interactive delivery-location picker: tap the map to drop a pin (draggable),
 * and the picked point is reverse-geocoded into an address.
 */
export function LocationPicker({
  lat,
  lng,
  onPick,
}: {
  lat?: number;
  lng?: number;
  onPick: (location: PickedLocation) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<GMap | null>(null);
  const markerRef = useRef<GMarker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [looking, setLooking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadMapsScript(
      () => {
        if (cancelled || !containerRef.current) return;
        const maps = window.google?.maps;
        if (!maps) {
          setStatus("error");
          return;
        }
        const hasPin = lat != null && lng != null;
        const center = lat != null && lng != null ? { lat, lng } : DEFAULT_CENTER;
        const map = new maps.Map(containerRef.current, {
          center,
          zoom: hasPin ? 16 : 11,
          clickableIcons: false,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        const marker = new maps.Marker({ position: center, draggable: true, map: null });

        const drop = (p: { lat: number; lng: number }) => {
          marker.setPosition(p);
          marker.setMap(map);
          setLooking(true);
          reverseGeocode({ data: p })
            .then((found) => {
              if (!cancelled) onPickRef.current({ ...p, ...(found ?? {}) });
            })
            .catch(() => {
              if (!cancelled) onPickRef.current(p);
            })
            .finally(() => {
              if (!cancelled) setLooking(false);
            });
        };

        map.addListener("click", (e) => {
          const ll = e.latLng;
          if (ll) drop({ lat: ll.lat(), lng: ll.lng() });
        });
        marker.addListener("dragend", () => {
          const p = marker.getPosition();
          if (p) drop({ lat: p.lat(), lng: p.lng() });
        });

        if (hasPin) marker.setMap(map);
        mapRef.current = map;
        markerRef.current = marker;
        setStatus("ready");
      },
      () => {
        if (!cancelled) setStatus("error");
      },
    );
    return () => {
      cancelled = true;
      markerRef.current?.setMap(null);
      markerRef.current = null;
      mapRef.current = null;
    };
    // The map is initialized once per mount; later pin changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // External pin changes (e.g. "Find on map") move the marker and re-center.
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    if (lat == null || lng == null) {
      marker.setMap(null);
      return;
    }
    const p = { lat, lng };
    marker.setPosition(p);
    marker.setMap(map);
    map.panTo(p);
  }, [lat, lng, status]);

  return (
    <div className="relative h-56 w-full sm:h-64">
      <div ref={containerRef} className="h-full w-full" />
      {status === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted/40 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <p className="text-[13px]">Loading map…</p>
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted/40 text-muted-foreground">
          <MapPin className="h-5 w-5" />
          <p className="px-6 text-center text-[13px]">
            Map couldn't load right now — please refresh, or type the delivery address above.
          </p>
        </div>
      )}
      {looking && (
        <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full border border-border bg-card/95 px-3 py-1.5 text-[12px] text-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Looking up address…
        </div>
      )}
    </div>
  );
}
