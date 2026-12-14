import { describe, expect, it } from "vitest";
import { geocodeResponseSchema } from "./geocode";

describe("geocodeResponseSchema", () => {
  const place = { placeId: 1, displayName: "Paris", lat: 48.8, lon: 2.3 };

  it("accepts the places /api/geocode answers", () => {
    expect(geocodeResponseSchema.parse([place])).toEqual([place]);
  });

  it.each([
    ["an error body", { error: "Place search is unavailable." }],
    ["a place without a name", [{ ...place, displayName: undefined }]],
    ["a coordinate that isn't a number", [{ ...place, lat: null }]],
  ])("rejects %s", (_case, value) => {
    expect(geocodeResponseSchema.safeParse(value).success).toBe(false);
  });
});
