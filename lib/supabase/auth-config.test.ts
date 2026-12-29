import { expect, it } from "vitest";
import { isSupabasePublishableKey } from "./key";

it("accepts only the publishable key format", () => {
  expect(isSupabasePublishableKey("sb_publishable_fixture")).toBe(true);
  expect(isSupabasePublishableKey("sb_secret_fixture")).toBe(false);
  expect(isSupabasePublishableKey("fixture.jwt.value")).toBe(false);
  expect(isSupabasePublishableKey(undefined)).toBe(false);
});
