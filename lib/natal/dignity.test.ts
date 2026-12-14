import { describe, expect, it } from "vitest";
import type { Planet } from "@/types";
import { dignities, type DignityKind } from "./dignity";
import { NATAL_PLANETS } from "@/lib/transits/ephemeris-provider";
import { ZODIAC_SIGNS } from "@/lib/zodiac";

const kinds = (planet: Planet, sign: Parameters<typeof dignities>[1]) =>
  dignities(planet, sign).map(({ kind, modern }) => (modern ? `modern ${kind}` : kind));

describe("dignities", () => {
  it("gives every planet in every sign a result, with at most one of each kind", () => {
    for (const planet of NATAL_PLANETS) {
      for (const sign of ZODIAC_SIGNS) {
        const result = dignities(planet, sign);
        expect(Array.isArray(result), `${planet} in ${sign}`).toBe(true);
        const seen = result.map(({ kind }) => kind);
        expect(new Set(seen).size, `${planet} in ${sign}`).toBe(seen.length);
      }
    }
  });

  it("gives each traditional planet its domiciles, exaltation, detriments and fall", () => {
    const count = (planet: Planet, kind: DignityKind) =>
      ZODIAC_SIGNS.filter((sign) => dignities(planet, sign).some((d) => d.kind === kind && !d.modern)).length;
    for (const planet of ["Sun", "Moon"] as const) {
      expect(count(planet, "domicile")).toBe(1);
      expect(count(planet, "detriment")).toBe(1);
    }
    for (const planet of ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const) {
      expect(count(planet, "domicile")).toBe(2);
      expect(count(planet, "detriment")).toBe(2);
    }
    for (const planet of ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const) {
      expect(count(planet, "exaltation")).toBe(1);
      expect(count(planet, "fall")).toBe(1);
    }
  });

  it("follows the traditional table", () => {
    expect(kinds("Sun", "Leo")).toEqual(["domicile"]);
    expect(kinds("Sun", "Aries")).toEqual(["exaltation"]);
    expect(kinds("Sun", "Aquarius")).toEqual(["detriment"]);
    expect(kinds("Sun", "Libra")).toEqual(["fall"]);
    expect(kinds("Moon", "Taurus")).toEqual(["exaltation"]);
    expect(kinds("Moon", "Scorpio")).toEqual(["fall"]);
    expect(kinds("Venus", "Taurus")).toEqual(["domicile"]);
    expect(kinds("Venus", "Pisces")).toEqual(["exaltation"]);
    expect(kinds("Venus", "Virgo")).toEqual(["fall"]);
    expect(kinds("Mars", "Scorpio")).toEqual(["domicile"]);
    expect(kinds("Mars", "Cancer")).toEqual(["fall"]);
    expect(kinds("Jupiter", "Gemini")).toEqual(["detriment"]);
    expect(kinds("Saturn", "Aquarius")).toEqual(["domicile"]);
    expect(kinds("Saturn", "Leo")).toEqual(["detriment"]);
    expect(kinds("Saturn", "Aries")).toEqual(["fall"]);
  });

  it("gives Mercury two dignities in Virgo and in Pisces", () => {
    expect(kinds("Mercury", "Virgo")).toEqual(["domicile", "exaltation"]);
    expect(kinds("Mercury", "Pisces")).toEqual(["detriment", "fall"]);
  });

  it("marks the modern rulers' domicile and detriment as modern, with no exaltation or fall", () => {
    expect(kinds("Pluto", "Scorpio")).toEqual(["modern domicile"]);
    expect(kinds("Pluto", "Taurus")).toEqual(["modern detriment"]);
    expect(kinds("Uranus", "Aquarius")).toEqual(["modern domicile"]);
    expect(kinds("Uranus", "Leo")).toEqual(["modern detriment"]);
    expect(kinds("Neptune", "Pisces")).toEqual(["modern domicile"]);
    expect(kinds("Neptune", "Virgo")).toEqual(["modern detriment"]);
    for (const planet of ["Uranus", "Neptune", "Pluto"] as const) {
      for (const sign of ZODIAC_SIGNS) {
        expect(
          dignities(planet, sign).every(({ modern }) => modern),
          `${planet} in ${sign}`
        ).toBe(true);
      }
    }
  });

  it("gives nothing to a planet with no dignity in a sign", () => {
    expect(dignities("Sun", "Gemini")).toEqual([]);
    expect(dignities("Pluto", "Leo")).toEqual([]);
  });
});
