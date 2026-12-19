import { describe, expect, it } from "vitest";
import { formatTransitDegree, transitDay, transitWhen } from "@/lib/transits/format";

const t = { today: (time: string) => `today at ${time}`, on: (date: string) => `on ${date}` };
const at = (iso: string) => new Date(iso);

describe("transitWhen", () => {
  const now = at("2026-12-18T09:00:00");
  const peak = at("2026-12-18T15:40:00");

  it("names another day by its date", () => {
    expect(transitWhen(at("2026-12-20T15:40:00"), now, "en-US", t, now)).toBe("on Dec 20");
  });

  it("says today, with the time, on a reading from today", () => {
    expect(transitWhen(peak, now, "en-US", t, at("2026-12-18T20:00:00"))).toBe("today at 3:40 PM");
  });

  it("names the day and time on a saved reading opened on another day", () => {
    expect(transitWhen(peak, now, "en-US", t, at("2026-12-21T10:00:00"))).toBe("on Dec 18, 3:40 PM");
  });
});

describe("transitDay", () => {
  it("adds the year only when it isn't the reading's", () => {
    expect(transitDay(at("2027-01-03T12:00:00"), at("2026-12-18T12:00:00"), "en-US")).toBe("Jan 3, 2027");
    expect(transitDay(at("2026-12-20T12:00:00"), at("2026-12-18T12:00:00"), "en-US")).toBe("Dec 20");
  });
});

describe("formatTransitDegree", () => {
  it("keeps an old reading's rounded-up 30 inside the sign", () => {
    expect(formatTransitDegree(30, "en-US")).toBe("29°");
    expect(formatTransitDegree(12.9, "es-ES")).toBe("12°");
  });
});
