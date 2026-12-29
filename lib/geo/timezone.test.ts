import { describe, expect, it } from "vitest";
import { resolveTimezone } from "./timezone";

describe("resolveTimezone", () => {
  it("resolves the IANA zone for coordinates", () => {
    expect(resolveTimezone(-34.6037, -58.3816)).toBe("America/Argentina/Buenos_Aires");
  });
});
