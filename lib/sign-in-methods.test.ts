import { describe, expect, it } from "vitest";
import { signInMethods } from "@/lib/sign-in-methods";

describe("signInMethods", () => {
  it("reads the linked providers in a fixed order", () => {
    expect(signInMethods({ app_metadata: { providers: ["google", "email"] } })).toEqual(["email", "google"]);
  });

  it("falls back to the single provider of older accounts", () => {
    expect(signInMethods({ app_metadata: { provider: "apple" } })).toEqual(["apple"]);
  });

  it("leaves out providers the app doesn't offer", () => {
    expect(signInMethods({ app_metadata: { providers: ["github", "email"] } })).toEqual(["email"]);
  });

  it("returns nothing without metadata", () => {
    expect(signInMethods({ app_metadata: {} })).toEqual([]);
  });
});
