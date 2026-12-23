import { useState } from "react";
import { Crosshair, MapPin } from "lucide-react";
import { Field } from "@/components/FormField";
import { LocationPicker, type PickedLocation } from "@/components/LocationPicker";
import { forwardGeocode } from "@/lib/geocode.functions";
import { applyPickedLocation, validateDeliveryDetails } from "@/components/po-delivery-details";
import { cn } from "@/lib/utils";

export type DeliveryDetails = {
  address: string;
  city: string;
  date: string;
  lat?: number;
  lng?: number;
};

export const EMPTY_DELIVERY: DeliveryDetails = {
  address: "",
  city: "",
  date: "",
};

/** Sample result used by the prototype's "Fetched Details" demo toggle. */
const FETCHED_DEMO = { address: "King Fahd Road, Al Olaya, Riyadh, Saudi Arabia", city: "Riyadh" };

/** Where the order goes — the step after Order Details. */
export function PoDeliveryStep({
  value,
  onChange,
  manualEntry = false,
  fetched = FETCHED_DEMO,
  revealErrors = false,
}: {
  value: DeliveryDetails;
  onChange: (d: DeliveryDetails) => void;
  /** Manual entry has no uploaded PO, so delivery opens unfetched with no fetched demo. */
  manualEntry?: boolean;
  /** The address read from the uploaded PO; the sample stands in when there is none. */
  fetched?: { address: string; city: string };
  /** Set when the user tries to continue while the step is incomplete. */
  revealErrors?: boolean;
}) {
  const set = (k: keyof DeliveryDetails, v: string) => onChange({ ...value, [k]: v });
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");
  /** Errors appear once a field has been visited, or when a blocked Next reveals them all. */
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const touch = (k: string) => setTouched((t) => (t.has(k) ? t : new Set(t).add(k)));
  const errors = validateDeliveryDetails(value);
  const showError = (k: "address" | "city" | "date") =>
    (revealErrors || touched.has(k)) && errors[k] ? errors[k] : undefined;
  // Prototype demo toggle: which delivery case the step presents. Manual entry opens unfetched.
  const [demoCase, setDemoCase] = useState<"fetched" | "unfetched">(
    manualEntry || !fetched.address ? "unfetched" : "fetched",
  );

  const showFetched = () => {
    setDemoCase("fetched");
    setLocError("");
    onChange({
      ...value,
      address: fetched.address,
      city: fetched.city,
      lat: undefined,
      lng: undefined,
    });
  };

  const showUnfetched = () => {
    setDemoCase("unfetched");
    setLocError("");
    onChange({ ...value, address: "", city: "", lat: undefined, lng: undefined });
  };

  // The map appears for the unfetched case, or when a real address lookup failed.
  const showMap = demoCase === "unfetched" || Boolean(locError);

  const pickLocation = (picked: PickedLocation) => {
    onChange(applyPickedLocation(value, picked));
    setLocError("");
  };

  const locateAddress = async () => {
    if (!value.address.trim() || locating) return;
    setLocating(true);
    setLocError("");
    try {
      const found = await forwardGeocode({ data: { query: value.address } });
      if (found) {
        onChange({
          ...value,
          lat: found.lat,
          lng: found.lng,
          address: found.address,
          ...(found.city ? { city: found.city } : {}),
        });
      } else {
        setLocError("Couldn't find that address — try adding the city, or pin it on the map.");
      }
    } catch {
      setLocError("Couldn't reach the map service — try again, or pin the spot on the map below.");
    } finally {
      setLocating(false);
    }
  };

  const remaining = Object.keys(errors).length;

  return (
    <div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field
            label="Delivery address"
            value={value.address}
            onChange={(v) => set("address", v)}
            onBlur={() => touch("address")}
            error={showError("address")}
            placeholder="Building, street, district"
            autoComplete="street-address"
          />
        </div>
        {/* The map appears when the address could not be fetched or a lookup failed. */}
        {(showMap || locError) && (
          <div className="sm:col-span-2">
            {showMap ? (
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3.5 py-2.5">
                  <p className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                    Tap the map to pin the exact delivery spot
                  </p>
                  <button
                    type="button"
                    onClick={locateAddress}
                    disabled={!value.address.trim() || locating}
                    className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] font-medium text-foreground outline-none transition-colors hover:border-brand/60 hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Crosshair className={locating ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
                    {locating ? "Locating…" : "Find on map"}
                  </button>
                </div>
                <LocationPicker lat={value.lat} lng={value.lng} onPick={pickLocation} />
              </div>
            ) : null}
            {locError ? (
              <p role="alert" className="mt-1.5 text-[13px] text-destructive">
                {locError}
              </p>
            ) : demoCase === "unfetched" && !value.address.trim() ? (
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                {manualEntry
                  ? "Type the delivery address, or pin the spot on the map — the address fields fill in from the pin."
                  : "The delivery address wasn't available for this purchase order — pin the spot on the map and the address fills in."}
              </p>
            ) : showMap ? (
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                The address and city fill in automatically from the pin.
              </p>
            ) : null}
          </div>
        )}
        <Field
          label="City"
          value={value.city}
          onChange={(v) => set("city", v)}
          onBlur={() => touch("city")}
          error={showError("city")}
          autoComplete="address-level2"
        />
        <Field
          label="Expected delivery date"
          type="date"
          value={value.date}
          onChange={(v) => set("date", v)}
          onBlur={() => touch("date")}
          error={showError("date")}
        />
      </div>
      {revealErrors && remaining > 0 && (
        <p role="alert" className="mt-4 text-[13px] text-destructive">
          Complete all required fields to continue ({remaining} remaining).
        </p>
      )}

      {/* Prototype aid only — kept below the form so it never competes with the real fields.
          Manual entry has nothing to fetch, so it is not offered there. */}
      {!manualEntry && (
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-dashed border-border pt-4">
          <p className="text-[12px] text-muted-foreground">Prototype preview</p>
          <div className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 p-1">
            {(["fetched", "unfetched"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={demoCase === k}
                onClick={() => (k === "fetched" ? showFetched() : showUnfetched())}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors",
                  demoCase === k
                    ? "bg-brand text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {k === "fetched" ? "Fetched Details" : "Unfetched Details"}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
