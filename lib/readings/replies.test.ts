import { describe, expect, it } from "vitest";
import { computeNatalChart } from "@/lib/natal/chart";
import { computeSolarReturn } from "@/lib/solar-return";
import { compareWithBirthChart } from "@/lib/solar-return-comparison";
import { computeSynastry } from "@/lib/synastry";
import { getTransits } from "@/lib/transits/ephemeris-provider";
import { alexDetails, myDetails } from "./test-fixtures";
import {
  isInputField,
  isNatalChart,
  isSolarReturnReading,
  isSynastryReading,
  isSynastryRejection,
  isTransitResult,
} from "./replies";

/** As the browser receives it. */
const sent = <T>(value: T): unknown => JSON.parse(JSON.stringify(value));

describe("reply checks", () => {
  it("accept what the routes send", async () => {
    const chart = computeNatalChart(myDetails);
    const solarReturn = computeSolarReturn(myDetails, 2026, myDetails as { lat: number; lon: number });
    expect(isNatalChart(sent(chart))).toBe(true);
    expect(isNatalChart(sent(computeNatalChart(alexDetails)))).toBe(true);
    expect(isTransitResult(sent(await getTransits(myDetails, new Date("2026-12-14T12:00:00Z"))))).toBe(true);
    const reading = { ...solarReturn, comparison: compareWithBirthChart(myDetails, solarReturn.chart) };
    expect(isSolarReturnReading(sent(reading))).toBe(true);
    expect(isSynastryReading(sent(computeSynastry(myDetails, alexDetails)))).toBe(true);
  });

  it("turn down other bodies", () => {
    for (const body of [null, undefined, "chart", 42, [], {}, { planets: "none" }]) {
      expect(isNatalChart(body)).toBe(false);
      expect(isTransitResult(body)).toBe(false);
      expect(isSolarReturnReading(body)).toBe(false);
      expect(isSynastryReading(body)).toBe(false);
    }
    const chart = sent(computeNatalChart(myDetails)) as Record<string, unknown>;
    expect(isNatalChart({ ...chart, planets: [{ planet: "Vulcan" }] })).toBe(false);
    expect(isSynastryReading({ a: chart, b: chart })).toBe(false);
  });

  it("keep the reply as sent", () => {
    const chart = { ...(sent(computeNatalChart(myDetails)) as object), extra: 1 };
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
