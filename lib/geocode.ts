import * as z from "@/lib/zod";

/** What /api/geocode answers, as the place search checks it in the browser. */
export const geocodeResponseSchema = z.array(
  z.object({
    placeId: z.number(),
    displayName: z.string(),
    lat: z.number(),
    lon: z.number(),
  })
);
