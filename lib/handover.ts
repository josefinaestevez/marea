import * as z from "@/lib/zod";

/**
 * Something a guest leaves in this browser for a sign-in that leaves the page (Google, Apple, a new account's
 * confirmation link, which may open in another tab): kept in localStorage under a nonce that the address coming back
 * carries, read for at most `ttlMs`, and removed once used, once forgotten, or by the first page of the app opened after
 * it lapses. One at a time per key: a later one replaces an earlier one. Used by a guest's Save (`lib/pending-save.ts`,
 * #348) and a guest's sky carried through sign-up (`lib/guest-sky-handover.ts`, #385), so both keep the same rules.
 */

/** What every hand-over stores around its payload. */
const envelopeSchema = z.object({
  version: z.literal(1),
  nonce: z.string().check(z.minLength(16), z.maxLength(64)),
  storedAt: z.number(),
});

type Envelope = z.infer<typeof envelopeSchema>;

export type HandoverOptions<T extends object> = {
  /** The localStorage key. */
  key: string;
  /** The query parameter that carries the nonce back. */
  param: string;
  /** How long it may still be read after it is stored. */
  ttlMs: number;
  /** The payload, an object schema whose fields are stored beside the envelope's. */
  payload: z.ZodMiniType<T>;
};

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createHandover<T extends object>({ key, param, ttlMs, payload }: HandoverOptions<T>) {
  type Stored = Envelope & T;

  /** What is stored, if it reads as one and hasn't lapsed; anything else is removed. */
  function read(now: number): Stored | null {
    let raw: string | null | undefined;
    try {
      raw = storage()?.getItem(key);
    } catch {
      return null;
    }
    if (raw == null) return null;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
    const envelope = envelopeSchema.safeParse(parsed);
    const data = payload.safeParse(parsed);
    if (envelope.success && data.success && envelope.data.storedAt <= now && now - envelope.data.storedAt <= ttlMs) {
      return { ...data.data, ...envelope.data };
    }
    forget();
    return null;
  }

  /**
   * Removes what is stored. With `nonce`, only what is stored under it, so it never drops one still waiting for an
   * earlier confirmation link.
   */
  function forget(nonce?: string, now = Date.now()) {
    if (nonce !== undefined && read(now)?.nonce !== nonce) return;
    try {
      storage()?.removeItem(key);
    } catch {
      // Nothing stored that can be read either.
    }
  }

  return {
    /** The page to come back to, carrying the nonce. */
    returnPath(path: string, nonce: string): string {
      const url = new URL(path, "http://localhost");
      url.searchParams.set(param, nonce);
      return `${url.pathname}${url.search}${url.hash}`;
    },
    /** The address without the nonce, once it has been used. */
    withoutParam(href: string): string {
      const url = new URL(href, "http://localhost");
      url.searchParams.delete(param);
      return `${url.pathname}${url.search}${url.hash}`;
    },
    /** Keeps `data` under `nonce`. Storage full or blocked: nothing is kept, and the sign-in still goes ahead. */
    store(data: T, nonce: string, now = Date.now()) {
      try {
        storage()?.setItem(key, JSON.stringify({ version: 1, nonce, storedAt: now, ...data }));
      } catch {
        // The caller's fallback applies: the reader saves or adds their details again.
      }
    },
    /** What is stored under `nonce`, left in place; nothing if another nonce, lapsed or unreadable. */
    readFor(nonce: string, now = Date.now()): Stored | null {
      const stored = read(now);
      return stored && stored.nonce === nonce ? stored : null;
    },
    forget,
    /** Removes what is stored if it has lapsed, so a guest's details don't stay in the browser. */
    dropLapsed(now = Date.now()) {
      read(now);
    },
  };
}
