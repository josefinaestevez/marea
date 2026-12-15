import { beforeEach, describe, expect, it } from "vitest";
import { PENDING_SAVE_MS, requestSaveAfterSignIn, takePendingSave } from "@/lib/pending-save";

describe("a save asked for before signing in (#320)", () => {
  beforeEach(() => {
    // Clears anything left by another test.
    takePendingSave("reading", Number.MAX_SAFE_INTEGER);
  });

  it("is finished once, by the same kind of reading", () => {
    requestSaveAfterSignIn("synastry", 1000);
    expect(takePendingSave("reading", 1500)).toBe(false);
    expect(takePendingSave("synastry", 1500)).toBe(true);
    expect(takePendingSave("synastry", 1600)).toBe(false);
  });

  it("lapses if the save isn't there soon after signing in", () => {
    requestSaveAfterSignIn("reading", 1000);
    expect(takePendingSave("reading", 1000 + PENDING_SAVE_MS + 1)).toBe(false);
    expect(takePendingSave("reading", 1000 + PENDING_SAVE_MS)).toBe(false);
  });

  it("is nothing when nobody asked", () => {
    expect(takePendingSave("solar-return", 1000)).toBe(false);
  });
});
