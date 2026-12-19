import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHandover } from "@/lib/handover";
import * as z from "@/lib/zod";

describe("createHandover", () => {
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

  const handover = createHandover({
    key: "pendingTest",
    param: "keep_test",
    ttlMs: 1_000,
    payload: z.object({ note: z.string().check(z.maxLength(5)) }),
  });
  const nonce = "0b6f3e4a-91d2-4c1e-8f3a-5d7c2e9b1a40";
  const other = "7c1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f";

  it("carries the nonce in the address and takes it out again", () => {
    const back = handover.returnPath("/account?tab=1#you", nonce);
    expect(back).toBe(`/account?tab=1&keep_test=${nonce}#you`);
    expect(handover.withoutParam(back)).toBe("/account?tab=1#you");
  });

  it("reads back what was stored, only under its own nonce", () => {
    handover.store({ note: "hi" }, nonce, 100);
    expect(handover.readFor(other, 200)).toBeNull();
    expect(handover.readFor(nonce, 200)).toEqual({ version: 1, nonce, storedAt: 100, note: "hi" });
  });

  it("removes what has lapsed, is from the future or doesn't read as a payload", () => {
    handover.store({ note: "hi" }, nonce, 100);
    expect(handover.readFor(nonce, 1_101)).toBeNull();
    expect(store.size).toBe(0);

    handover.store({ note: "hi" }, nonce, 500);
    handover.dropLapsed(400);
    expect(store.size).toBe(0);

    handover.store({ note: "far too long" }, nonce, 100);
    expect(handover.readFor(nonce, 200)).toBeNull();
    expect(store.size).toBe(0);
  });

  it("forgets with a nonce only what is stored under it", () => {
    handover.store({ note: "hi" }, nonce, 100);
    handover.forget(other, 200);
    expect(handover.readFor(nonce, 200)).not.toBeNull();
    handover.forget(nonce, 200);
    expect(store.size).toBe(0);
  });
});
