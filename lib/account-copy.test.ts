import { describe, expect, it } from "vitest";
import { accountCopy } from "@/lib/account-copy";

describe("account copy", () => {
  it("has the same entries in English and Spanish", () => {
    expect(Object.keys(accountCopy.es).sort()).toEqual(Object.keys(accountCopy.en).sort());
    expect(Object.keys(accountCopy.es.methods).sort()).toEqual(Object.keys(accountCopy.en.methods).sort());
  });

  it.each(["en", "es"] as const)("names the sign-in method when there's no password (%s)", (language) => {
    expect(accountCopy[language].noPassword("Google")).toContain("Google");
  });
});
