import { describe, expect, it } from "vitest";
import { appleSignInEnabled } from "./apple-sign-in";

describe("appleSignInEnabled", () => {
  it.each(["1", "true", "TRUE", " true "])("is on for %j", (value) => {
    expect(appleSignInEnabled(value)).toBe(true);
  });

  it.each([undefined, "", "0", "false", "yes", "off"])("is off for %j", (value) => {
    expect(appleSignInEnabled(value)).toBe(false);
  });
});
