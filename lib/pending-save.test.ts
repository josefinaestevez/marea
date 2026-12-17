import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readingSnapshot, solarReturnId, solarReturnSnapshot, synastryId, synastrySnapshot } from "@/lib/journal";
import {
  PENDING_SAVE_MS,
  STORED_SAVE_KEY,
  STORED_SAVE_MS,
  cancelPendingSave,
  SAVE_PARAM,
  dropLapsedSave,
  forgetStoredSave,
  requestSaveAfterSignIn,
  returnPathWithSave,
  signedInForSave,
  storeLeavingSave,
  takePendingSave,
  takeStoredSave,
  withoutSaveParam,
} from "@/lib/pending-save";
import { computeSolarReturn } from "@/lib/solar-return";
import { computeSynastry } from "@/lib/synastry";
import { getTransits } from "@/lib/transits/ephemeris-provider";

describe("a save asked for before signing in (#320)", () => {
  beforeEach(cancelPendingSave);

  it("is taken once, by the first Save after signing in", () => {
    requestSaveAfterSignIn("reading");
    signedInForSave(1000);
    expect(takePendingSave("reading", 1500)).toBe(true);
    expect(takePendingSave("reading", 1600)).toBe(false);
  });

  it("is there even if the page learns of the sign-in before the window does", () => {
    requestSaveAfterSignIn("reading");
    expect(takePendingSave("reading", 1000)).toBe(true);
  });

  it("lapses if no Save takes it soon after signing in, and doesn't carry over", () => {
    requestSaveAfterSignIn("reading");
    signedInForSave(1000);
    expect(takePendingSave("reading", 1000 + PENDING_SAVE_MS + 1)).toBe(false);
    expect(takePendingSave("reading", 1000 + PENDING_SAVE_MS + 2)).toBe(false);
  });

  it("is left for its own kind of reading by another kind's Save", () => {
    requestSaveAfterSignIn("solar-return");
    signedInForSave(1000);
    expect(takePendingSave("reading", 1100)).toBe(false);
    expect(takePendingSave("solar-return", 1200)).toBe(true);
  });

  it("is dropped when the window closes without a sign-in", () => {
    requestSaveAfterSignIn("reading");
    cancelPendingSave();
    expect(takePendingSave("reading", 1000)).toBe(false);
  });

  it("is nothing when nobody asked", () => {
    signedInForSave(1000);
    expect(takePendingSave("reading", 1000)).toBe(false);
  });
});

describe("a save kept for a sign-in that leaves the page (#348)", () => {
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
  afterEach(() => {
    vi.unstubAllGlobals();
    cancelPendingSave();
  });

  const birth = {
    birthDate: "1990-06-15",
    birthPlace: "Paris",
    birthTime: "14:30",
    lat: 48.8566,
    lon: 2.3522,
    timezone: "Europe/Paris",
  };
  const id = "3f1c9a52-7b1e-4c55-9d1a-2b8e4f6a7c10";
  const nonce = "0b6f3e4a-91d2-4c1e-8f3a-5d7c2e9b1a40";
  const transitSave = async () => {
    const result = await getTransits(birth, new Date("2026-12-17T12:00:00Z"));
    return { reading: readingSnapshot(result, birth), calculatedFor: result.calculatedFor, id };
  };

  it("comes back in the address, without the sign-in window's own parameters", () => {
    const back = returnPathWithSave("/es/transits?x=1#top", nonce);
    expect(back).toBe(`/es/transits?x=1&${SAVE_PARAM}=${nonce}#top`);
    expect(withoutSaveParam(back)).toBe("/es/transits?x=1#top");
  });

  it("finishes a transit reading on the row asked for, once, without raw birth details", async () => {
    const save = await transitSave();
    storeLeavingSave(save, nonce, 1000);
    for (const value of ["Paris", "1990-06-15", "48.8566"]) expect(store.get(STORED_SAVE_KEY)).not.toContain(value);

    expect(takeStoredSave("owner-1", nonce, 2000)).toEqual(save);
    expect(store.has(STORED_SAVE_KEY)).toBe(false);
    expect(takeStoredSave("owner-1", nonce, 2000)).toBeNull();
  });

  it("is only taken by the sign-in that stored it", async () => {
    storeLeavingSave(await transitSave(), nonce, 1000);
    expect(takeStoredSave("owner-1", "another-sign-in-0000", 2000)).toBeNull();
    expect(store.has(STORED_SAVE_KEY)).toBe(true);
  });

  it("saves a solar return and a comparison on the signed-in account's own rows", () => {
    const solarReturn = solarReturnSnapshot(computeSolarReturn(birth, 2026, null), birth, null);
    storeLeavingSave({ reading: solarReturn, calculatedFor: solarReturn.moment }, nonce, 1000);
    expect(takeStoredSave("owner-1", nonce, 2000)?.id).toBe(solarReturnId("owner-1", solarReturn));

    const leo = { ...birth, birthDate: "1988-02-01", birthTime: undefined };
    const comparison = synastrySnapshot(computeSynastry(birth, leo), [
      { name: "Ana", birthData: birth },
      { name: "Leo", birthData: leo },
    ]);
    storeLeavingSave({ reading: comparison, calculatedFor: "2026-12-17T12:00:00.000Z" }, nonce, 1000);
    expect(takeStoredSave("owner-2", nonce, 2000)).toMatchObject({
      id: synastryId("owner-2", comparison),
      reading: comparison,
    });
  });

  it("lapses, and drops anything that doesn't read as a save", async () => {
    const save = await transitSave();
    storeLeavingSave(save, nonce, 1000);
    expect(takeStoredSave("owner-1", nonce, 1000 + STORED_SAVE_MS + 1)).toBeNull();
    expect(store.has(STORED_SAVE_KEY)).toBe(false);

    // Dropped on any page once it has lapsed, so it doesn't stay in the browser.
    storeLeavingSave(save, nonce, 1000);
    dropLapsedSave(1000 + STORED_SAVE_MS);
    expect(store.has(STORED_SAVE_KEY)).toBe(true);
    dropLapsedSave(1000 + STORED_SAVE_MS + 1);
    expect(store.has(STORED_SAVE_KEY)).toBe(false);

    // A transit reading needs the row it was asked for.
    storeLeavingSave({ ...save, id: undefined }, nonce, 1000);
    expect(takeStoredSave("owner-1", nonce, 2000)).toBeNull();

    store.set(STORED_SAVE_KEY, "{not json");
    expect(takeStoredSave("owner-1", nonce, 2000)).toBeNull();
    store.set(STORED_SAVE_KEY, JSON.stringify({ version: 1, nonce, storedAt: 1000, calculatedFor: "x", reading: {} }));
    expect(takeStoredSave("owner-1", nonce, 2000)).toBeNull();
    expect(store.has(STORED_SAVE_KEY)).toBe(false);
  });

  it("is forgotten by its own window only, or once the page's own Save finishes the sign-in", async () => {
    const save = await transitSave();
    storeLeavingSave(save, nonce);
    // Another window closing (Save pressed again) leaves a save waiting for its confirmation link.
    forgetStoredSave("another-window-0000");
    expect(store.has(STORED_SAVE_KEY)).toBe(true);
    forgetStoredSave(nonce);
    expect(store.has(STORED_SAVE_KEY)).toBe(false);

    requestSaveAfterSignIn("reading");
    storeLeavingSave(save, nonce);
    expect(takePendingSave("reading")).toBe(true);
    expect(store.has(STORED_SAVE_KEY)).toBe(false);
  });

  it("does without storage when the browser blocks it", () => {
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new Error("blocked");
      },
    });
    expect(() => storeLeavingSave({ reading: {} as never, calculatedFor: "", id }, nonce)).not.toThrow();
    expect(() => forgetStoredSave()).not.toThrow();
    expect(takeStoredSave("owner-1", nonce)).toBeNull();
  });
});
