/** How long the browser waits for a transit or chart response, including its body. */
export const READING_REQUEST_TIMEOUT_MS = 15_000;

/**
 * A reading's reply: its data once checked, or else the status and body, for a caller that reads a
 * rejection from them. A network failure or timeout is status 0 with no body.
 */
export type ReadingReply<T> = { ok: true; data: T } | { ok: false; status: number; body: unknown };

/**
 * POSTs `body` as JSON to a reading route and checks the reply's `data` with `isData`. Never throws.
 * Gives up after READING_REQUEST_TIMEOUT_MS, or when `signal` aborts.
 */
export async function postReading<T>(
  url: string,
  body: unknown,
  isData: (value: unknown) => value is T,
  signal?: AbortSignal
): Promise<ReadingReply<T>> {
  const controller = new AbortController();
  // A timer, not AbortSignal.timeout, so the browser tests can fast-forward through it.
  const timer = setTimeout(() => controller.abort(), READING_REQUEST_TIMEOUT_MS);
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort);
  if (signal?.aborted) controller.abort();
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json: unknown = await response.json().catch((error) => {
      // A timeout while the body arrives is a timeout, not an unreadable body.
      if (controller.signal.aborted) throw error;
      return null;
    });
    const data = json && typeof json === "object" && "data" in json ? json.data : undefined;
    if (response.ok && isData(data)) return { ok: true, data };
    return { ok: false, status: response.status, body: json };
  } catch {
    return { ok: false, status: 0, body: null };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
