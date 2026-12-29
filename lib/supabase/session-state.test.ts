import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { isEmailNotConfirmed } from "./session-state";

describe("isEmailNotConfirmed", () => {
  it("recognizes Supabase's email_not_confirmed error", () => {
    expect(isEmailNotConfirmed(new AuthApiError("Email not confirmed", 400, "email_not_confirmed"))).toBe(true);
    expect(isEmailNotConfirmed({ code: "email_not_confirmed" })).toBe(true);
  });

  it.each([
    ["wrong credentials", new AuthApiError("Invalid login credentials", 400, "invalid_credentials")],
    ["a network failure", new AuthRetryableFetchError("offline", 0)],
    ["no error", null],
    ["a string", "email_not_confirmed"],
  ])("is false for %s", (_, error) => {
    expect(isEmailNotConfirmed(error)).toBe(false);
  });
});
