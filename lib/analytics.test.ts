import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { anonymousPageUrl } from "./analytics";

describe("anonymousPageUrl", () => {
  it("drops the query string and hash", () => {
    expect(anonymousPageUrl("https://example.com/journal?person=9ab1&keep_sky=x#top")).toBe(
      "https://example.com/journal"
    );
  });

  it("hides a journal reading's id, in English and Spanish", () => {
    expect(anonymousPageUrl("https://example.com/journal/3f2c-11?person=9ab1")).toBe(
      "https://example.com/journal/[id]"
    );
    expect(anonymousPageUrl("https://example.com/es/journal/3f2c-11")).toBe("https://example.com/es/journal/[id]");
  });

  it("leaves other pages alone", () => {
    expect(anonymousPageUrl("https://example.com/es/chart")).toBe("https://example.com/es/chart");
    expect(anonymousPageUrl("https://example.com/")).toBe("https://example.com/");
  });
});

describe("countHomeStep", () => {
  const va = vi.fn();
  // A fresh module per test: the steps already counted last as long as the page.
  const load = async () => (await import("./analytics")).countHomeStep;

  beforeEach(() => {
    vi.resetModules();
    va.mockClear();
    vi.stubGlobal("window", { va });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sends each step as a page view with its own name, in English and Spanish", async () => {
    const english = await load();
    english("details", "en");
    english("sky", "en");
    vi.resetModules();
    const spanish = await load();
    spanish("details", "es");
    spanish("sky", "es");
    expect(va.mock.calls).toEqual(
      ["/your-details", "/your-sky", "/es/your-details", "/es/your-sky"].map((path) => [
        "pageview",
        { route: path, path },
      ])
    );
  });

  it("counts a step once per page load", async () => {
    const countHomeStep = await load();
    countHomeStep("details", "en");
    countHomeStep("sky", "en");
    countHomeStep("details", "en");
    countHomeStep("sky", "es");
    expect(va).toHaveBeenCalledTimes(2);
  });

  it("counts the sky only after the details", async () => {
    const countHomeStep = await load();
    countHomeStep("sky", "en");
    expect(va).not.toHaveBeenCalled();
  });

  it("does nothing where the analytics aren't rendered", async () => {
    vi.stubGlobal("window", {});
    const countHomeStep = await load();
    expect(() => countHomeStep("details", "en")).not.toThrow();
  });
});
