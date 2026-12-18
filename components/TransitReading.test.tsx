import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { readingSnapshotSchema } from "@/lib/journal";
import type { PlanetPosition } from "@/types";
import TransitReading from "./TransitReading";

it("puts an h2 between the page heading and the transit cards' h3 titles", () => {
  const sun = { planet: "Sun", longitude: 300, sign: "Aquarius", degreeInSign: 0 };
  const reading = readingSnapshotSchema.parse({
    version: 1,
    transits: [
      {
        id: "Moon-conjunction-Sun",
        transitPlanet: "Moon",
        natalPlanet: "Sun",
        aspect: { type: "conjunction", orb: 0 },
        intensity: "strong",
        label: "Moon conjunct natal Sun",
        description: "Make time to reflect.",
        transitPosition: { ...sun, planet: "Moon" },
        natalPosition: sun,
      },
    ],
    natalPositions: [sun],
    birthTimeKnown: false,
  });

  const html = renderToStaticMarkup(<TransitReading {...reading} />);
  const levels = [...html.matchAll(/<h([1-6])[ >]/g)].map((match) => Number(match[1]));

  // Under the page's h1: an h2 first, and never more than one level deeper than the last heading.
  expect(levels[0]).toBe(2);
  expect(levels).toContain(3);
  levels.forEach((level, index) => {
    if (index > 0) expect(level - levels[index - 1]).toBeLessThanOrEqual(1);
  });
});

it("shows 29° in the natal list and transit cards when a saved reading contains 30°", () => {
  const sun = { planet: "Sun", longitude: 329.999, sign: "Aquarius", degreeInSign: 30 };
  const moon = { planet: "Moon", longitude: 329.98, sign: "Aquarius", degreeInSign: 30 };
  const reading = readingSnapshotSchema.parse({
    version: 1,
    transits: [
      {
        id: "Moon-conjunction-Sun",
        transitPlanet: "Moon",
        natalPlanet: "Sun",
        aspect: { type: "conjunction", orb: 0 },
        intensity: "strong",
        label: "Moon conjunct natal Sun",
        description: "Make time to reflect.",
        transitPosition: moon,
        natalPosition: sun,
      },
    ],
    natalPositions: [sun],
    birthTimeKnown: false,
  });

  const html = renderToStaticMarkup(<TransitReading {...reading} />);

  expect(html).toContain("Aquarius 29° → Aquarius 29°");
  expect(html.match(/Aquarius 29°/g)).toHaveLength(3);
  expect(html).not.toContain("Aquarius 30°");
});

it("marks the natal Moon and transits to it as approximate without a birth time, and leaves the note to the notice", () => {
  const sun = { planet: "Sun", longitude: 300, sign: "Aquarius", degreeInSign: 0 };
  const moon = { planet: "Moon", longitude: 100, sign: "Cancer", degreeInSign: 10 };
  const transit = (natal: typeof sun) => ({
    id: `Mars-square-${natal.planet}`,
    transitPlanet: "Mars",
    natalPlanet: natal.planet,
    aspect: { type: "square", orb: 1 },
    intensity: "strong",
    label: `Mars square natal ${natal.planet}`,
    description: "Pause before reacting.",
    transitPosition: { ...sun, planet: "Mars" },
    natalPosition: natal,
  });
  const reading = readingSnapshotSchema.parse({
    version: 1,
    transits: [transit(moon), transit(sun)],
    natalPositions: [sun, moon],
    birthTimeKnown: false,
  });

  const html = renderToStaticMarkup(<TransitReading {...reading} />);
  // One badge on the transit to the Moon and one mark on the natal Moon; none for the Sun (no Start here, #361).
  expect(html.match(/≈<\/span>/g)).toHaveLength(2);
  expect(html).toContain("Approximate");
  expect(html).toContain("approximate, depends on the birth time");
  expect(html).toContain("results marked ≈");

  expect(renderToStaticMarkup(<TransitReading {...reading} timeNoticeShown />)).not.toContain("results marked ≈");
  const known = renderToStaticMarkup(<TransitReading {...reading} birthTimeKnown />);
  expect(known).not.toContain("≈");
  expect(known).toContain("All positions are precise.");
});

it("reads a saved reading's timing from the day it was calculated, and keeps only the motion when approximate", () => {
  const sun = { planet: "Sun", longitude: 300, sign: "Aquarius", degreeInSign: 0 };
  const moon = { planet: "Moon", longitude: 120, sign: "Leo", degreeInSign: 0 };
  const timing = {
    motion: "applying",
    exact: "2026-11-02T15:00:00.000Z",
    end: "2026-11-20T12:00:00.000Z",
    retrograde: false,
  };
  const transit = (natal: typeof sun) => ({
    id: `Mars-conjunction-${natal.planet}`,
    transitPlanet: "Mars",
    natalPlanet: natal.planet,
    aspect: { type: "conjunction", orb: 0.5 },
    intensity: "strong",
    label: `Mars conjunct natal ${natal.planet}`,
    description: "",
    transitPosition: { ...natal, planet: "Mars" },
    natalPosition: natal,
    timing,
  });
  const reading = readingSnapshotSchema.parse({
    version: 1,
    transits: [transit(sun), transit(moon)],
    natalPositions: [sun, moon],
    birthTimeKnown: false,
  });

  const html = renderToStaticMarkup(<TransitReading {...reading} calculatedFor="2026-11-01T12:00:00.000Z" />);
  expect(html).toContain("Building: exact on Nov 2 · Lasts until Nov 20");
  expect(html).not.toContain("today at");
  // The transit to the untimed natal Moon says only that it's building.
  expect(html.match(/Building(?! and)/g)).toHaveLength(2);
  expect(html).toMatch(/>Building<\/p>/);
  // The day at a glance counts both, and leaves the untimed Moon out of the next peak.
  expect(html).toContain("2 building, getting closer to exact");
  expect(html).toContain("Next to peak: Mars conjunct natal Sun, on Nov 2.");
});

it("says nothing about the mix of easy and tense angles when the day has only conjunctions", () => {
  const sun = { planet: "Sun", longitude: 300, sign: "Aquarius", degreeInSign: 0 };
  const reading = readingSnapshotSchema.parse({
    version: 1,
    transits: [
      {
        id: "Moon-conjunction-Sun",
        transitPlanet: "Moon",
        natalPlanet: "Sun",
        aspect: { type: "conjunction", orb: 0 },
        intensity: "strong",
        label: "Moon conjunct natal Sun",
        description: "",
        transitPosition: { ...sun, planet: "Moon" },
        natalPosition: sun,
      },
    ],
    natalPositions: [sun],
    birthTimeKnown: true,
  });
  const html = renderToStaticMarkup(<TransitReading {...reading} />);
  expect(html).toContain("1 conjunction");
  expect(html).not.toMatch(/even mix|Mostly/);
});

it("places each transit in a birth house when a saved reading has them (#290)", () => {
  const sun = { planet: "Sun", longitude: 300, sign: "Aquarius", degreeInSign: 0 };
  const transit = {
    id: "Moon-conjunction-Sun",
    transitPlanet: "Moon",
    natalPlanet: "Sun",
    aspect: { type: "conjunction", orb: 0 },
    intensity: "strong",
    label: "Moon conjunct natal Sun",
    description: "Make time to reflect.",
    transitPosition: { ...sun, planet: "Moon", longitude: 301, degreeInSign: 1 },
    natalPosition: sun,
  };
  // Equal 30° houses from 0° Aries: 300° is in the 11th.
  const cusps = Array.from({ length: 12 }, (_, i) => i * 30);
  const houses = (["placidus", "koch", "whole-sign", "equal", "porphyry", "regiomontanus"] as const).map(
    (system) => [system, { requested: system, system, fallback: false, cusps }] as const
  );
  const base = { version: 1, transits: [transit], natalPositions: [sun], birthTimeKnown: true };

  const html = renderToStaticMarkup(
    <TransitReading {...readingSnapshotSchema.parse({ ...base, natalHouses: Object.fromEntries(houses) })} />
  );
  expect(html).toContain("The Moon is in Aquarius, so");
  expect(html).toContain("moving through your 11th house");
  expect(html).toContain("Your natal Sun is in that same house.");
  expect(html).toContain("Aquarius 1°, 11th house");

  const without = renderToStaticMarkup(<TransitReading {...readingSnapshotSchema.parse(base)} />);
  expect(without).toContain("The Moon is in Aquarius, so");
  expect(without).not.toContain("moving through");
  expect(without).not.toContain("11th house");
});

it("draws the transit wheel when the reading has the sky, and leaves it out of readings saved before it (#290)", () => {
  const sun: PlanetPosition = { planet: "Sun", longitude: 300, sign: "Aquarius", degreeInSign: 0 };
  const moon: PlanetPosition = { planet: "Moon", longitude: 301, sign: "Aquarius", degreeInSign: 1 };
  const older = readingSnapshotSchema.parse({
    version: 1,
    transits: [
      {
        id: "Moon-conjunction-Sun",
        transitPlanet: "Moon",
        natalPlanet: "Sun",
        aspect: { type: "conjunction", orb: 1 },
        intensity: "strong",
        label: "Moon conjunct natal Sun",
        description: "Make time to reflect.",
        transitPosition: moon,
        natalPosition: sun,
      },
    ],
    natalPositions: [sun],
    birthTimeKnown: false,
  });
  const wheel = /role="img" aria-label="Two-chart wheel: the birth chart inside/;

  expect(renderToStaticMarkup(<TransitReading {...older} />)).not.toMatch(wheel);

  const html = renderToStaticMarkup(
    <TransitReading
      {...older}
      currentPositions={[
        { ...sun, retrograde: false },
        { ...moon, retrograde: false },
      ]}
    />
  );
  expect(html).toMatch(wheel);
  // No birth time: oriented on 0° Aries, with the natal Moon marked approximate.
  expect(html).toContain("0° Aries is on the left.");
  expect(html).toContain("the natal Moon’s place is approximate");
});
