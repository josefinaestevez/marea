import { describe, expect, it } from "vitest";
import { showsHomeIntro } from "@/lib/home-intro";

const url = "https://abcdefgh.supabase.co";

describe("showsHomeIntro", () => {
  it("shows the intro on every guest visit", () => {
    expect(showsHomeIntro("", url)).toBe(true);
    expect(showsHomeIntro("marea-language=es", url)).toBe(true);
    expect(showsHomeIntro("", null)).toBe(true);
  });

  it("skips it for a reader with a session, whole or split into chunks", () => {
    expect(showsHomeIntro("sb-abcdefgh-auth-token=base64-abc", url)).toBe(false);
    expect(showsHomeIntro("sb-abcdefgh-auth-token.0=a; sb-abcdefgh-auth-token.1=b", url)).toBe(false);
  });

  it("ignores cookies that only look alike", () => {
    expect(showsHomeIntro("sb-other-auth-token=x", url)).toBe(true);
    // Without Supabase there are no sessions to count.
    expect(showsHomeIntro("sb-abcdefgh-auth-token=x", null)).toBe(true);
  });
});
