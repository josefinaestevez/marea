import { describe, expect, it } from "vitest";
import { solarReturnReading } from "./solar-return-reading";

const birth = {
  birthDate: "1990-06-15",
  birthTime: "08:15",
  birthPlace: "Buenos Aires",
  lat: -34.6037,
  lon: -58.3816,
  timezone: "America/Argentina/Buenos_Aires",
};

describe("solarReturnReading", () => {
  it("adds the zone of the return place, not the birthplace's, and the birth chart to compare with", () => {
    const reading = solarReturnReading(birth, 2026, { lat: 40.4168, lon: -3.7038 });
    expect(reading).toMatchObject({ year: 2026, timezone: "Europe/Madrid", approximate: false });
    expect(reading.chart.calculatedFor).toBe(reading.moment);
    expect(reading.comparison.natal.calculatedFor).toBe("1990-06-15T11:15:00.000Z");
  });

  it("shows the moment in UTC without a place", () => {
    expect(solarReturnReading(birth, 2026, null).timezone).toBe("UTC");
  });
});
