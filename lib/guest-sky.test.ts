import { afterEach, describe, expect, it, vi } from "vitest";
import { forgetGuestSky, readGuestSky, readServerGuestSky, saveGuestSky, subscribeGuestSky } from "./guest-sky";

afterEach(() => forgetGuestSky());

describe("guest sky", () => {
  it("keeps the details in memory, without the timezone and with a trimmed name", () => {
    saveGuestSky({
      birthData: {
        birthDate: "1991-03-04",
        birthPlace: "Madrid, Spain",
        lat: 40.4,
        lon: -3.7,
        timezone: "Europe/Madrid",
      },
      name: "  Ana ",
    });
    expect(readGuestSky()).toEqual({
      birthData: { birthDate: "1991-03-04", birthPlace: "Madrid, Spain", lat: 40.4, lon: -3.7 },
      name: "Ana",
    });
  });

  it("drops a blank name", () => {
    saveGuestSky({ birthData: { birthDate: "1991-03-04", birthPlace: "Madrid" }, name: "  " });
    expect(readGuestSky()).toEqual({ birthData: { birthDate: "1991-03-04", birthPlace: "Madrid" } });
  });

  it("returns the same object until the details change, and tells subscribers", () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeGuestSky(onChange);
    saveGuestSky({ birthData: { birthDate: "1991-03-04", birthPlace: "Madrid" } });
    expect(readGuestSky()).toBe(readGuestSky());
    forgetGuestSky();
    expect(readGuestSky()).toBeNull();
    expect(onChange).toHaveBeenCalledTimes(2);
    unsubscribe();
    saveGuestSky({ birthData: { birthDate: "1991-03-04", birthPlace: "Madrid" } });
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("is never known on the server", () => {
    expect(readServerGuestSky()).toBeNull();
  });
});
