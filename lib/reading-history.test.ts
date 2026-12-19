import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearRememberedReadings,
  forgetReadingEntry,
  GUEST,
  markReadingEntry,
  readRememberedReading,
  readRememberedScreen,
  rememberReading,
  rememberScreen,
} from "./reading-history";

/** A browser-like history with one entry per key, so tests can move between entries. */
function fakeHistory() {
  const writes = vi.fn((state: Record<string, unknown> | null) => {
    history.state = state;
  });
  const history = {
    state: { __NA: true } as Record<string, unknown> | null,
    /** Every write that reaches the browser, after any wrapper. */
    writes,
    replaceState: writes as (data: unknown, unused: string, url?: string | URL | null) => void,
  };
  return history;
}

let history: ReturnType<typeof fakeHistory>;

/** Points the current history entry at `key`, as going back to that entry would. */
const visit = (key: string) => {
  history.state = { phaseReadingEntry: key };
};

const draft = (owner: string, birthDate = "1990-06-15") => ({
  owner,
  birthData: { birthDate, birthPlace: "Paris" },
  forSelf: true,
  submittedProfile: null,
});

beforeEach(() => {
  history = fakeHistory();
  vi.stubGlobal("window", { history, location: { href: "https://example.test/transits", pathname: "/transits" } });
});

afterEach(() => {
  clearRememberedReadings();
  vi.unstubAllGlobals();
});

describe("markReadingEntry", () => {
  it("keeps the key when the router rewrites the same entry", () => {
    const key = markReadingEntry();
    history.replaceState({ __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: {} }, "", "/transits?x=1");
    expect(history.state).toEqual({ __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: {}, phaseReadingEntry: key });
  });

  it("drops the key when the router moves the entry to another page", () => {
    markReadingEntry();
    history.replaceState({ __NA: true }, "", "/chart");
    expect(history.state).toEqual({ __NA: true });
  });

  it("leaves other writes as they are", () => {
    markReadingEntry();
    history.replaceState({ other: true }, "");
    expect(history.state).toEqual({ other: true });
  });

  it("wraps the router's replaceState only once", () => {
    markReadingEntry();
    const wrapped = history.replaceState;
    markReadingEntry();
    expect(history.replaceState).toBe(wrapped);
  });

  it("adds a key to the current entry, keeping the router's state", () => {
    const key = markReadingEntry();
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
    expect(history.writes).toHaveBeenCalledWith({ __NA: true, phaseReadingEntry: key }, "");
  });

  it("reuses the entry's key once it has one", () => {
    const key = markReadingEntry();
    expect(markReadingEntry()).toBe(key);
    expect(history.writes).toHaveBeenCalledTimes(1);
  });

  it("works when the entry has no state yet", () => {
    history.state = null;
    const key = markReadingEntry();
    expect(history.state).toEqual({ phaseReadingEntry: key });
  });

  it("ignores a key that isn't a string", () => {
    history.state = { phaseReadingEntry: 42 };
    const key = markReadingEntry();
    expect(typeof key).toBe("string");
    expect(history.state).toEqual({ phaseReadingEntry: key });
  });
});

describe("remembered readings", () => {
  it("returns the current entry's draft to its owner", () => {
    const key = markReadingEntry();
    const saved = draft("guest");
    rememberReading(key, saved);
    expect(readRememberedReading("guest")).toBe(saved);
  });

  it("doesn't return another owner's draft", () => {
    rememberReading(markReadingEntry(), draft("user-a"));
    expect(readRememberedReading("user-b")).toBeUndefined();
    expect(readRememberedReading("guest")).toBeUndefined();
  });

  it("returns nothing for an entry without a key or without a draft", () => {
    rememberReading("a", draft("guest"));
    history.state = null;
    expect(readRememberedReading("guest")).toBeUndefined();
    visit("b");
    expect(readRememberedReading("guest")).toBeUndefined();
  });

  it("keeps a draft per entry", () => {
    rememberReading("a", draft("guest", "1990-01-01"));
    rememberReading("b", draft("guest", "2000-01-01"));
    visit("a");
    expect(readRememberedReading("guest")?.birthData.birthDate).toBe("1990-01-01");
    visit("b");
    expect(readRememberedReading("guest")?.birthData.birthDate).toBe("2000-01-01");
  });

  it("keeps the 10 latest drafts, dropping the oldest for the 11th", () => {
    for (let i = 1; i <= 11; i++) rememberReading(`entry-${i}`, draft("guest"));
    visit("entry-1");
    expect(readRememberedReading("guest")).toBeUndefined();
    for (let i = 2; i <= 11; i++) {
      visit(`entry-${i}`);
      expect(readRememberedReading("guest")).toBeDefined();
    }
  });

  it("counts a replaced draft as the newest, without dropping another", () => {
    for (let i = 1; i <= 10; i++) rememberReading(`entry-${i}`, draft("guest"));
    // Updating the first entry moves it to the end, so the 11th drops entry-2 instead.
    rememberReading("entry-1", draft("guest", "2001-01-01"));
    rememberReading("entry-11", draft("guest"));
    visit("entry-1");
    expect(readRememberedReading("guest")?.birthData.birthDate).toBe("2001-01-01");
    visit("entry-2");
    expect(readRememberedReading("guest")).toBeUndefined();
    visit("entry-3");
    expect(readRememberedReading("guest")).toBeDefined();
  });

  it("forgets one entry, or all of them", () => {
    rememberReading("a", draft("guest"));
    rememberReading("b", draft("guest"));
    forgetReadingEntry("a");
    visit("a");
    expect(readRememberedReading("guest")).toBeUndefined();
    visit("b");
    expect(readRememberedReading("guest")).toBeDefined();
    clearRememberedReadings();
    expect(readRememberedReading("guest")).toBeUndefined();
  });
});

describe("remembered screens", () => {
  const form = { kind: "form", initial: draft("guest").birthData, fromResults: "/chart" } as const;

  it("keeps what each entry showed, for whoever saw it", () => {
    visit("a");
    rememberScreen(GUEST, form);
    visit("b");
    expect(readRememberedScreen(GUEST)).toBeUndefined();
    visit("a");
    expect(readRememberedScreen(GUEST)).toBe(form);
    expect(readRememberedScreen("user-a")).toBeUndefined();
  });

  it("marks an entry that has no key yet", () => {
    rememberScreen("user-a", form);
    expect(history.writes).toHaveBeenCalledTimes(1);
    expect(readRememberedScreen("user-a")).toBe(form);
  });

  it("forgets every screen when cleared (signing out)", () => {
    visit("a");
    rememberScreen(GUEST, form);
    clearRememberedReadings();
    expect(readRememberedScreen(GUEST)).toBeUndefined();
  });
});
