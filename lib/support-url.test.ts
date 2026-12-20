import { describe, expect, it } from "vitest";
import { supportUrl } from "./support-url";

describe("supportUrl", () => {
  it("returns an https URL, trimmed", () => {
    expect(supportUrl(" https://ko-fi.com/marea ")).toBe("https://ko-fi.com/marea");
  });

  it("completes an address that is missing the slashes", () => {
    expect(supportUrl("https:ko-fi.com/marea")).toBe("https://ko-fi.com/marea");
  });

  it.each([undefined, "", "  ", "ko-fi.com/marea", "http://ko-fi.com/marea", "javascript:alert(1)"])(
    "returns null for %j",
    (value) => {
      expect(supportUrl(value)).toBeNull();
    }
  );
});
