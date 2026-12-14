import { describe, expect, it } from "vitest";
import { transitTiming } from "./timing";
import { getEclipticLongitude, PLANET_TO_BODY } from "./ephemeris-provider";

const DAY = 86_400_000;
const now = new Date("2026-01-10T12:00:00Z");

/** A planet moving at a steady `speed` degrees a day, at `at` degrees at `now`. */
const steady = (at: number, speed: number) => (date: Date) =>
  (((at + (speed * (date.getTime() - now.getTime())) / DAY) % 360) + 360) % 360;

describe("transitTiming", () => {
  it("finds an exact pass ahead and calls it applying", () => {
    // 1° a day, 2° short of conjunct: exact in two days, in orb from a day ago to five days ahead.
    const timing = transitTiming("Mars", 100, "conjunction", 3, now, steady(98, 1));
    expect(timing.motion).toBe("applying");
    expect(Math.abs(new Date(timing.exact!).getTime() - (now.getTime() + 2 * DAY))).toBeLessThan(5 * 60_000);
    expect(new Date(timing.start!).getTime()).toBeLessThan(now.getTime());
    expect(new Date(timing.end!).getTime()).toBeGreaterThan(now.getTime() + 4 * DAY);
    expect(timing.retrograde).toBe(false);
    expect(timing.station).toBeUndefined();
  });

  it("finds a pass behind and calls it separating", () => {
    const timing = transitTiming("Mars", 100, "square", 3, now, steady(191, 1));
    expect(timing.motion).toBe("separating");
    expect(new Date(timing.exact!).getTime()).toBeLessThan(now.getTime());
  });

  it("marks a retrograde planet", () => {
    const timing = transitTiming("Saturn", 100, "trine", 3, now, steady(221, -0.05));
    expect(timing.retrograde).toBe(true);
    expect(timing.motion).toBe("applying");
  });

  it("calls a pass that turns back before exact the closest, and notes the station", () => {
    // Moves toward 100° but turns around at 99.5°, a day from now.
    const turning = (date: Date) => {
      const days = (date.getTime() - now.getTime()) / DAY;
      return 99.5 - 0.1 * (days - 1) ** 2;
    };
    const timing = transitTiming("Jupiter", 100, "conjunction", 3, now, turning);
    expect(timing.exact).toBeUndefined();
    expect(timing.closest).toBeDefined();
    expect(timing.station).toBe("retrograde");
  });

  it("leaves the end and the peak out when the transit outlasts the search", () => {
    const building = transitTiming("Pluto", 100, "conjunction", 2, now, steady(99, 0.001));
    expect(building).toMatchObject({ motion: "applying" });
    expect(building.end).toBeUndefined();
    expect(building.exact).toBeUndefined();
    expect(building.closest).toBeUndefined();
    const fading = transitTiming("Pluto", 100, "conjunction", 2, now, steady(101, 0.001));
    expect(fading).toMatchObject({ motion: "separating" });
    expect(fading.closest).toBeUndefined();
  });

  it("narrows the end of the run to the minute", () => {
    // 1° a day from 98°: leaves the 3° orb at 103°, five days from now.
    const timing = transitTiming("Mars", 100, "conjunction", 3, now, steady(98, 1));
    expect(Math.abs(new Date(timing.end!).getTime() - (now.getTime() + 5 * DAY))).toBeLessThan(2 * 60_000);
  });

  it("names the pass just behind a fading transit, even when a later loop brings another", () => {
    // Exact a day ago, moving away, then turning back for a second pass in about 20 days.
    const loop = (date: Date) => {
      const days = (date.getTime() - now.getTime()) / DAY;
      return 100 + 0.01 * (days + 1) * (19 - days);
    };
    const timing = transitTiming("Saturn", 100, "conjunction", 3, now, loop);
    expect(timing.motion).toBe("separating");
    expect(Math.abs(new Date(timing.exact!).getTime() - (now.getTime() - DAY))).toBeLessThan(5 * 60_000);
  });

  it("works with the real sky: the Moon is exact within hours of a transit to it", () => {
    const longitudeAt = (date: Date) => getEclipticLongitude(PLANET_TO_BODY.Moon, date);
    const natal = longitudeAt(new Date(now.getTime() + 3 * 3_600_000));
    const timing = transitTiming("Moon", natal, "conjunction", 3, now, longitudeAt);
    expect(timing.motion).toBe("applying");
    expect(Math.abs(new Date(timing.exact!).getTime() - (now.getTime() + 3 * 3_600_000))).toBeLessThan(5 * 60_000);
  });
});
