import { describe, expect, it } from "vitest";
import { HAS_SKY_COOKIE, hasSkyCookie, parseGuestSky } from "@/lib/guest-sky";

const birthData = {
  birthDate: "1991-08-14",
  birthPlace: "Buenos Aires, Argentina",
  birthTime: "09:40",
  lat: -34.6,
  lon: -58.4,
};

describe("parseGuestSky", () => {
  it("reads stored details, with or without a name and a time", () => {
    expect(parseGuestSky(JSON.stringify({ birthData, name: " Ana " }))).toEqual({ birthData, name: "Ana" });
    const { birthTime: _time, ...noTime } = birthData;
    expect(parseGuestSky(JSON.stringify({ birthData: noTime }))).toEqual({ birthData: noTime });
    expect(parseGuestSky(JSON.stringify({ birthData, name: "  " }))).toEqual({ birthData });
  });

  it("treats anything else as no details", () => {
    expect(parseGuestSky(null)).toBeNull();
    expect(parseGuestSky("not json")).toBeNull();
    expect(parseGuestSky(JSON.stringify({ birthData: { ...birthData, birthDate: "14/08/1991" } }))).toBeNull();
    expect(parseGuestSky(JSON.stringify({ birthData: { ...birthData, lat: 120 } }))).toBeNull();
    expect(parseGuestSky(JSON.stringify({ birthData: { ...birthData, birthPlace: "" } }))).toBeNull();
    expect(parseGuestSky(JSON.stringify({ name: "Ana" }))).toBeNull();
  });
});

describe("hasSkyCookie", () => {
  it("finds the flag among other cookies", () => {
    expect(hasSkyCookie(`phase-language=es; ${HAS_SKY_COOKIE}=1`)).toBe(true);
    expect(hasSkyCookie("phase-language=es")).toBe(false);
    expect(hasSkyCookie(`${HAS_SKY_COOKIE}-old=1`)).toBe(false);
  });
});
