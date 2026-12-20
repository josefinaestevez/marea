import { afterEach, describe, expect, it, vi } from "vitest";
import sitemap from "./sitemap";

afterEach(() => vi.unstubAllEnvs());

describe("sitemap", () => {
  it("lists every public page in both languages, each naming the other", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "marea.example");
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(urls).toEqual(
      expect.arrayContaining([
        "https://marea.example/",
        "https://marea.example/es",
        "https://marea.example/chart",
        "https://marea.example/es/chart",
        "https://marea.example/glossary",
        "https://marea.example/es/glossary",
      ])
    );
    expect(new Set(urls).size).toBe(urls.length);
    expect(entries.find((entry) => entry.url === "https://marea.example/es/chart")?.alternates).toEqual({
      languages: {
        en: "https://marea.example/chart",
        es: "https://marea.example/es/chart",
        "x-default": "https://marea.example/chart",
      },
    });
  });

  it("leaves out the private pages", () => {
    const paths = sitemap().map((entry) => new URL(entry.url).pathname);
    for (const path of ["/journal", "/account", "/feedback", "/es/journal"]) expect(paths).not.toContain(path);
  });
});
