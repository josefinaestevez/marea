"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";
import { postReading, type ReadingReply } from "@/lib/reading-request";

/** "loading", "error" (shown with Retry), the reading, or a rejection the page reads from a failed reply. */
export type ReadingRequestState<T, R = never> = "loading" | "error" | T | R;

/**
 * POSTs `body` to a reading route whenever `deps` change (compared item by item) or the reader retries, and
 * shows "loading" from the render they change in, so the page never shows the reading for the old details.
 * The reply's data must pass `isData`; otherwise it is an error, unless `rejection` reads one from it.
 * `body` is read when the request is sent: what changes it without being in `deps` doesn't send it again.
 */
export function useReadingRequest<T, R = never>(
  url: string,
  body: unknown,
  deps: readonly unknown[],
  isData: (value: unknown) => value is T,
  options: {
    /** A failed reply the page shows as something other than the retry state (e.g. details to fix). */
    rejection?: (reply: Extract<ReadingReply<T>, { ok: false }>) => R | undefined;
    /** Called with each reading as it arrives. */
    onData?: (data: T) => void;
  } = {}
): { state: ReadingRequestState<T, R>; retry: () => void } {
  const [state, setState] = useState<ReadingRequestState<T, R>>("loading");
  const [attempt, setAttempt] = useState(0);
  const [requestFor, setRequestFor] = useState(deps);
  const changed = requestFor.length !== deps.length || requestFor.some((dep, i) => !Object.is(dep, deps[i]));
  if (changed) {
    setRequestFor(deps);
    setState("loading");
  }

  const send = useEffectEvent((signal: AbortSignal) => postReading(url, body, isData, signal));
  const settle = useEffectEvent((reply: ReadingReply<T>) => {
    if (reply.ok) {
      setState(reply.data);
      options.onData?.(reply.data);
      return;
    }
    const rejected = options.rejection?.(reply);
    setState(rejected === undefined ? "error" : rejected);
  });

  useEffect(() => {
    const controller = new AbortController();
    send(controller.signal).then((reply) => {
      // Aborted here only by cleanup (new details, or the page closing), which stays silent.
      if (!controller.signal.aborted) settle(reply);
    });
    return () => controller.abort();
    // The deps are the caller's; attempt sends again on Retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const retry = useCallback(() => {
    setState("loading");
    setAttempt((n) => n + 1);
  }, []);

  return { state: changed ? "loading" : state, retry };
}
