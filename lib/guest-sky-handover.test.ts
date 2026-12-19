import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SKY_PARAM,
  STORED_SKY_KEY,
  STORED_SKY_MS,
  dropLapsedSky,
  forgetStoredSky,
  returnPathWithSky,
  storeSkyForSignUp,
  storedSkyFor,
  takeStoredSky,
  withoutSkyParam,
} from "@/lib/guest-sky-handover";

describe("a guest's sky kept through sign-up (#385)", () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key),
      },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const birthData = {
    birthDate: "1990-06-15",
    birthPlace: "Paris, France",
    birthTime: "14:30",
    lat: 48.8566,
    lon: 2.3522,
  };
  const nonce = "0b6f3e4a-91d2-4c1e-8f3a-5d7c2e9b1a40";

  it("comes back in the account page's address", () => {
    const back = returnPathWithSky("/account", nonce);
    expect(back).toBe(`/account?${SKY_PARAM}=${nonce}`);
    expect(withoutSkyParam(`${back}#you`)).toBe("/account#you");
  });

  it("is taken once, by the reader carrying its nonce, with the details and name", () => {
    storeSkyForSignUp({ birthData, name: "Ada" }, nonce, 1000);
    expect(takeStoredSky(nonce, 2000)).toEqual({ birthData, name: "Ada" });
    expect(store.has(STORED_SKY_KEY)).toBe(false);
    expect(takeStoredSky(nonce, 2000)).toBeNull();
  });

  it("keeps only the details the form needs: no timezone, no missing time or name", () => {
    storeSkyForSignUp(
      { birthData: { birthDate: "1990-06-15", birthPlace: "Paris", lat: 1, lon: 2, timezone: "Europe/Paris" } },
      nonce,
      1000
    );
    expect(JSON.parse(store.get(STORED_SKY_KEY)!)).not.toHaveProperty("birthData.timezone");
    expect(takeStoredSky(nonce, 1000)).toEqual({
      birthData: { birthDate: "1990-06-15", birthPlace: "Paris", lat: 1, lon: 2 },
    });
  });

  it("can be read before it's taken", () => {
    storeSkyForSignUp({ birthData }, nonce, 1000);
    expect(storedSkyFor(nonce, 1000)).toEqual({ birthData });
    expect(storedSkyFor(nonce, 1000)).toEqual({ birthData });
    expect(takeStoredSky(nonce, 1000)).toEqual({ birthData });
    expect(storedSkyFor(nonce, 1000)).toBeNull();
  });

  it("stays for its own nonce when another one comes back", () => {
    storeSkyForSignUp({ birthData }, nonce, 1000);
    expect(takeStoredSky("ffffffff-91d2-4c1e-8f3a-5d7c2e9b1a40", 2000)).toBeNull();
    expect(takeStoredSky(nonce, 2000)).toEqual({ birthData });
  });

  it("lapses after an hour, and a lapsed copy is removed on any page", () => {
    storeSkyForSignUp({ birthData }, nonce, 1000);
    dropLapsedSky(1000 + STORED_SKY_MS);
    expect(store.has(STORED_SKY_KEY)).toBe(true);
    dropLapsedSky(1001 + STORED_SKY_MS);
    expect(store.has(STORED_SKY_KEY)).toBe(false);
    expect(takeStoredSky(nonce, 1001 + STORED_SKY_MS)).toBeNull();
  });

  it("ignores and removes anything that doesn't read as a kept sky", () => {
    store.set(STORED_SKY_KEY, "{not json");
    expect(takeStoredSky(nonce, 1000)).toBeNull();
    expect(store.has(STORED_SKY_KEY)).toBe(false);
    store.set(STORED_SKY_KEY, JSON.stringify({ version: 1, nonce, storedAt: 1000, birthData: { birthDate: 5 } }));
    expect(takeStoredSky(nonce, 1000)).toBeNull();
    expect(store.has(STORED_SKY_KEY)).toBe(false);
    // Stored "in the future" (a clock moved back) isn't trusted either.
    storeSkyForSignUp({ birthData }, nonce, 5000);
    expect(takeStoredSky(nonce, 1000)).toBeNull();
  });

  it("is removed when the guest forgets their details", () => {
    storeSkyForSignUp({ birthData }, nonce, 1000);
    forgetStoredSky();
    expect(takeStoredSky(nonce, 1000)).toBeNull();
  });

  it("doesn't stop the sign-up when storage is blocked", () => {
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new Error("blocked");
      },
    });
    expect(() => storeSkyForSignUp({ birthData }, nonce)).not.toThrow();
    expect(takeStoredSky(nonce)).toBeNull();
    expect(() => forgetStoredSky()).not.toThrow();
  });
});
