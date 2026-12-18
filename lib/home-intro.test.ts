import { describe, expect, it } from "vitest";
import { INTRO_SEEN_COOKIE, introSeenCookie, introWasSeen, showsHomeIntro } from "@/lib/home-intro";

const url = "https://abcdefgh.supabase.co";

describe("showsHomeIntro", () => {
  it("shows the intro on a first visit", () => {
    expect(showsHomeIntro("", url)).toBe(true);
    expect(showsHomeIntro("phase-language=es", url)).toBe(true);
    expect(showsHomeIntro("", null)).toBe(true);
  });

  it("skips it once it was seen", () => {
    expect(showsHomeIntro(`phase-language=es; ${INTRO_SEEN_COOKIE}=1`, url)).toBe(false);
    expect(showsHomeIntro(`${INTRO_SEEN_COOKIE}=1`, null)).toBe(false);
  });

  it("skips it for a reader with a session, whole or split into chunks", () => {
    expect(showsHomeIntro("sb-abcdefgh-auth-token=base64-abc", url)).toBe(false);
    expect(showsHomeIntro("sb-abcdefgh-auth-token.0=a; sb-abcdefgh-auth-token.1=b", url)).toBe(false);
  });

  it("ignores cookies that only look alike", () => {
    expect(showsHomeIntro(`${INTRO_SEEN_COOKIE}-old=1`, url)).toBe(true);
    expect(showsHomeIntro("sb-other-auth-token=x", url)).toBe(true);
    // Without Supabase there are no sessions to count.
    expect(showsHomeIntro("sb-abcdefgh-auth-token=x", null)).toBe(true);
  });
});

describe("introSeenCookie", () => {
  it("is kept a year for the whole site", () => {
    expect(introSeenCookie).toBe(`${INTRO_SEEN_COOKIE}=1; Path=/; Max-Age=31536000; SameSite=Lax`);
  });
});

describe("introWasSeen", () => {
  it("reads the cookie from a header or document.cookie", () => {
    expect(introWasSeen(`${INTRO_SEEN_COOKIE}=1`)).toBe(true);
    expect(introWasSeen(`a=b;${INTRO_SEEN_COOKIE}=1`)).toBe(true);
    expect(introWasSeen("")).toBe(false);
    expect(introWasSeen(`${INTRO_SEEN_COOKIE}x=1`)).toBe(false);
  });
});
