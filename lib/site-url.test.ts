import { afterEach, describe, expect, it, vi } from "vitest";
import { siteUrl } from "./site-url";

afterEach(() => vi.unstubAllEnvs());

describe("siteUrl", () => {
  it.each([
    ["preview", "https://branch.vercel.app"],
    ["production", "https://marea.example"],
  ])("uses the right host on %s", (env, url) => {
    vi.stubEnv("VERCEL_ENV", env);
    vi.stubEnv("VERCEL_URL", "branch.vercel.app");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "marea.example");
    expect(siteUrl()).toBe(url);
  });

  it.each([undefined, ""])("falls back to the production address when the host is %j", (host) => {
    vi.stubEnv("VERCEL_ENV", undefined);
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", host);
    expect(siteUrl()).toBe("https://mareaastrology.com");
  });
});
