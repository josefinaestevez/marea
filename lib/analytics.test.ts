import { describe, expect, it } from "vitest";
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
