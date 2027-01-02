import { describe, expect, it } from "vitest";
import { fetchTransits } from "./index";

describe("fetchTransits", () => {
  it("adds this app's label and description to each transit, keeping the order", () => {
    const birth = {
      birthDate: "1990-06-15",
      birthTime: "14:30",
      birthPlace: "Buenos Aires",
      lat: -34.6037,
      lon: -58.3816,
      timezone: "America/Argentina/Buenos_Aires",
    };
    const { transits, natalHouses, calculatedFor } = fetchTransits(birth, new Date("2026-06-21T12:00:00Z"));
    expect(calculatedFor).toBe("2026-06-21T12:00:00.000Z");
    expect(natalHouses?.placidus.cusps).toHaveLength(12);
    expect(transits.find(({ id }) => id === "Pluto-trine-Mercury")).toMatchObject({
      label: "Pluto trine natal Mercury",
      description: "Something deep moves easily with how you think. Let it.",
      intensity: "moderate",
      timing: { motion: expect.any(String) },
    });
    for (const { label, description } of transits) {
      expect(label).toMatch(/ natal /);
      expect(description).not.toBe("");
    }
  });

  it("throws on a birth time without a timezone rather than reading it as UTC", () => {
    expect(() => fetchTransits({ birthDate: "1990-06-15", birthTime: "14:30", birthPlace: "x" })).toThrow(RangeError);
  });
});
