import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readingSnapshot, solarReturnId, solarReturnSnapshot, synastryId, synastrySnapshot } from "@/lib/journal";
import {
  PENDING_SAVE_MS,
  STORED_SAVE_KEY,
  STORED_SAVE_MS,
  cancelPendingSave,
  forgetStoredSave,
  hasStoredSave,
  requestSaveAfterSignIn,
  signedInForSave,
  storeLeavingSave,
  takePendingSave,
  takeStoredSave,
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

  it("finishes a transit reading on the row asked for, once, without raw birth details", async () => {
    const result = await getTransits(birth, new Date("2026-12-17T12:00:00Z"));
    const reading = readingSnapshot(result, birth);
    storeLeavingSave({ reading, calculatedFor: result.calculatedFor, id }, 1000);
    expect(hasStoredSave()).toBe(true);
    for (const value of ["Paris", "1990-06-15", "48.8566"]) expect(store.get(STORED_SAVE_KEY)).not.toContain(value);

    expect(takeStoredSave("owner-1", 2000)).toEqual({ id, reading, calculatedFor: result.calculatedFor });
    expect(hasStoredSave()).toBe(false);
    expect(takeStoredSave("owner-1", 2000)).toBeNull();
  });

  it("saves a solar return and a comparison on the signed-in account's own rows", () => {
    const solarReturn = solarReturnSnapshot(computeSolarReturn(birth, 2026, null), birth, null);
    storeLeavingSave({ reading: solarReturn, calculatedFor: solarReturn.moment }, 1000);
    expect(takeStoredSave("owner-1", 2000)?.id).toBe(solarReturnId("owner-1", solarReturn));

    const leo = { ...birth, birthDate: "1988-02-01", birthTime: undefined };
    const comparison = synastrySnapshot(computeSynastry(birth, leo), [
      { name: "Ana", birthData: birth },
      { name: "Leo", birthData: leo },
    ]);
    storeLeavingSave({ reading: comparison, calculatedFor: "2026-12-17T12:00:00.000Z" }, 1000);
    expect(takeStoredSave("owner-2", 2000)).toMatchObject({
      id: synastryId("owner-2", comparison),
      reading: comparison,
    });
  });

  it("lapses, and drops anything that doesn't read as a save", async () => {
    const result = await getTransits(birth, new Date("2026-12-17T12:00:00Z"));
    storeLeavingSave({ reading: readingSnapshot(result, birth), calculatedFor: result.calculatedFor, id }, 1000);
    expect(takeStoredSave("owner-1", 1000 + STORED_SAVE_MS + 1)).toBeNull();
    expect(hasStoredSave()).toBe(false);

    // A transit reading needs the row it was asked for.
    storeLeavingSave({ reading: readingSnapshot(result, birth), calculatedFor: result.calculatedFor }, 1000);
    expect(takeStoredSave("owner-1", 2000)).toBeNull();

    store.set(STORED_SAVE_KEY, "{not json");
    expect(takeStoredSave("owner-1", 2000)).toBeNull();
    store.set(STORED_SAVE_KEY, JSON.stringify({ version: 1, storedAt: 1000, calculatedFor: "x", reading: {} }));
    expect(takeStoredSave("owner-1", 2000)).toBeNull();
    expect(hasStoredSave()).toBe(false);
  });

  it("is forgotten once the page's own Save finishes the sign-in, or the window closes", async () => {
    const result = await getTransits(birth, new Date("2026-12-17T12:00:00Z"));
    const save = { reading: readingSnapshot(result, birth), calculatedFor: result.calculatedFor, id };
    requestSaveAfterSignIn("reading");
    storeLeavingSave(save);
    expect(takePendingSave("reading")).toBe(true);
    expect(hasStoredSave()).toBe(false);

    storeLeavingSave(save);
    forgetStoredSave();
    expect(hasStoredSave()).toBe(false);
  });

  it("does without storage when the browser blocks it", () => {
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new Error("blocked");
      },
    });
    expect(() => storeLeavingSave({ reading: {} as never, calculatedFor: "", id })).not.toThrow();
    expect(hasStoredSave()).toBe(false);
    expect(takeStoredSave("owner-1")).toBeNull();
  });
});
