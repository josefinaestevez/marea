import { describe, expect, it } from "vitest";
import { computeNatalChart, computeSynastry } from "@josefinaestevez/astrology";
import { solarReturnReading } from "@/lib/solar-return-reading";
import { fetchTransits } from "@/lib/transits";
import { alexDetails, myDetails } from "./test-fixtures";
import {
  isInputField,
  isNatalChart,
  isSolarReturnReading,
  isSynastryReading,
  isSynastryRejection,
  isTransitResult,
} from "./replies";

/** My details with their zone, as the routes add it before calculating. */
const mine = { ...myDetails, timezone: "America/Argentina/Buenos_Aires" };

/** As the browser receives it. */
const sent = <T>(value: T): unknown => JSON.parse(JSON.stringify(value));

describe("reply checks", () => {
  it("accept what the routes send", async () => {
    const chart = computeNatalChart(mine);
    const solarReturn = solarReturnReading(mine, 2026, { lat: -34.6, lon: -58.38 });
    expect(isNatalChart(sent(chart))).toBe(true);
    expect(isNatalChart(sent(computeNatalChart(alexDetails)))).toBe(true);
    expect(isTransitResult(sent(fetchTransits(mine, new Date("2026-12-14T12:00:00Z"))))).toBe(true);
    expect(isSolarReturnReading(sent(solarReturn))).toBe(true);
    expect(isSynastryReading(sent(computeSynastry(mine, alexDetails)))).toBe(true);
  });

  it("turn down other bodies", () => {
    for (const body of [null, undefined, "chart", 42, [], {}, { planets: "none" }]) {
      expect(isNatalChart(body)).toBe(false);
      expect(isTransitResult(body)).toBe(false);
      expect(isSolarReturnReading(body)).toBe(false);
      expect(isSynastryReading(body)).toBe(false);
    }
    const chart = sent(computeNatalChart(mine)) as Record<string, unknown>;
    expect(isNatalChart({ ...chart, planets: [{ planet: "Vulcan" }] })).toBe(false);
    expect(isSynastryReading({ a: chart, b: chart })).toBe(false);
  });

  it("keep the reply as sent", () => {
    const chart = { ...(sent(computeNatalChart(mine)) as object), extra: 1 };
    expect(isNatalChart(chart)).toBe(true);
    expect(chart).toHaveProperty("extra", 1);
  });

  it("read a rejected field and a synastry rejection", () => {
    expect(isInputField("birthTime")).toBe(true);
    expect(isInputField("name")).toBe(false);
    expect(isSynastryRejection({ person: "b", field: "birthDate", birthDateError: "future" })).toBe(true);
    expect(isSynastryRejection({ person: "a" })).toBe(true);
    expect(isSynastryRejection({ person: "c", field: "birthDate" })).toBe(false);
    expect(isSynastryRejection({ field: "birthDate" })).toBe(false);
  });
});
