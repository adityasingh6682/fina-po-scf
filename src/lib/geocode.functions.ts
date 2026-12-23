import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { geocode } from "./geocode.server";

/** Coordinates → address + city. Null when the lookup fails or finds nothing. */
export const reverseGeocode = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ lat: z.number(), lng: z.number() }).parse(data))
  .handler(async ({ data }) => {
    const params = new URLSearchParams({ latlng: `${data.lat},${data.lng}` });
    return geocode(params);
  });

/** Address text → coordinates + formatted address + city. Null when not found. */
export const forwardGeocode = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ query: z.string().min(3).max(300) }).parse(data))
  .handler(async ({ data }) => geocode(new URLSearchParams({ address: data.query })));
