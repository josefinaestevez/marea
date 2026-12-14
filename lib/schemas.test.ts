import { describe, expect, it } from "vitest";
import { MAX_FEEDBACK_LENGTH, feedbackRequestSchema, geocodeResponseSchema } from "./schemas";

describe("feedbackRequestSchema", () => {
  it("trims the message and accepts a missing email", () => {
    expect(feedbackRequestSchema.parse({ type: "idea", message: "  Add dark mode  " })).toEqual({
      type: "idea",
      message: "Add dark mode",
    });
  });

  it("strips line breaks from the email and drops it when blank", () => {
    const base = { type: "bug", message: "Broken" } as const;
    expect(feedbackRequestSchema.parse({ ...base, email: "me@example.com\r\nBcc: x@y.com" }).email).toBe(
      "me@example.com Bcc: x@y.com"
    );
    expect(feedbackRequestSchema.parse({ ...base, email: "  " }).email).toBeUndefined();
  });

  it.each([
    ["an unknown type", { type: "praise", message: "Hello" }],
    ["a short message", { type: "bug", message: " hi " }],
    ["a message over the form's limit", { type: "bug", message: "a".repeat(MAX_FEEDBACK_LENGTH + 1) }],
    ["an email over 254 characters", { type: "bug", message: "Hello", email: "a".repeat(255) }],
  ])("rejects %s", (_case, body) => {
    expect(feedbackRequestSchema.safeParse(body).success).toBe(false);
  });
});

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
