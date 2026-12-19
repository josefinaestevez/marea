import { describe, expect, it } from "vitest";
import { currentSection } from "@/lib/jump-to";

describe("currentSection", () => {
  it("is -1 without sections", () => {
    expect(currentSection([], 60, false)).toBe(-1);
  });

  it("is the first section before any reaches the line", () => {
    expect(currentSection([200, 900, 1600], 60, false)).toBe(0);
  });

  it("is the lowest section that has passed the line", () => {
    expect(currentSection([-900, -200, 40, 700], 60, false)).toBe(2);
    expect(currentSection([-900, -200, 400], 60, false)).toBe(1);
  });

  it("counts a section on the line as reached", () => {
    expect(currentSection([-500, 60, 700], 60, false)).toBe(1);
  });

  it("picks the first of the sections folded away together", () => {
    // Planets, houses and aspects in a closed fold share its top.
    expect(currentSection([-1200, -300, -100, -100, -100], 60, false)).toBe(2);
  });

  it("is the last section at the end of the page", () => {
    expect(currentSection([-900, -200, 400], 60, true)).toBe(2);
  });
});
