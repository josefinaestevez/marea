import { beforeEach, describe, expect, it } from "vitest";
import {
  PENDING_SAVE_MS,
  cancelPendingSave,
  requestSaveAfterSignIn,
  signedInForSave,
  takePendingSave,
} from "@/lib/pending-save";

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
