import { afterEach, describe, expect, it, vi } from "vitest";
import { postReading, READING_REQUEST_TIMEOUT_MS } from "./reading-request";

const isNumber = (value: unknown): value is number => typeof value === "number";
const answer = (status: number, body: string) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status })));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("postReading", () => {
  it("posts the body as JSON and returns checked data", async () => {
    answer(200, JSON.stringify({ data: 7 }));
    expect(await postReading("/api/x", { a: 1 }, isNumber)).toEqual({ ok: true, data: 7 });
    expect(fetch).toHaveBeenCalledWith(
      "/api/x",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ a: 1 }) })
    );
  });

  it("returns the status and body when the data doesn't pass, or the reply failed", async () => {
    answer(200, JSON.stringify({ data: "seven" }));
    expect(await postReading("/api/x", {}, isNumber)).toEqual({ ok: false, status: 200, body: { data: "seven" } });
    answer(400, JSON.stringify({ field: "birthDate" }));
    expect(await postReading("/api/x", {}, isNumber)).toEqual({ ok: false, status: 400, body: { field: "birthDate" } });
    answer(500, "<html>");
    expect(await postReading("/api/x", {}, isNumber)).toEqual({ ok: false, status: 500, body: null });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await postReading("/api/x", {}, isNumber)).toEqual({ ok: false, status: 0, body: null });
  });

  it("gives up after the timeout, or when the caller aborts", async () => {
    const hang = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => init.signal?.addEventListener("abort", () => reject(new Error())))
    );
    vi.stubGlobal("fetch", hang);
    vi.useFakeTimers();
    const timedOut = postReading("/api/x", {}, isNumber);
    await vi.advanceTimersByTimeAsync(READING_REQUEST_TIMEOUT_MS);
    expect(await timedOut).toEqual({ ok: false, status: 0, body: null });

    const controller = new AbortController();
    const aborted = postReading("/api/x", {}, isNumber, controller.signal);
    controller.abort();
    expect(await aborted).toEqual({ ok: false, status: 0, body: null });
  });
});
