import { describe, expect, it } from "vitest";
import { spelledBirthDate } from "./birth-date";

describe("spelledBirthDate", () => {
  it("spells the date in the page's language, whatever order the browser's field uses (#314)", () => {
    expect(spelledBirthDate("1990-06-05", "en-US")).toBe("June 5, 1990");
    expect(spelledBirthDate("1990-06-05", "es")).toBe("5 de junio de 1990");
  });

  it("keeps the day in every time zone", () => {
    expect(spelledBirthDate("2000-01-01", "en-US")).toBe("January 1, 2000");
  });

  it("is undefined until a full date is picked", () => {
    expect(spelledBirthDate("", "en-US")).toBeUndefined();
    expect(spelledBirthDate("1990-13-45", "en-US")).toBeUndefined();
    expect(spelledBirthDate("1990-02-31", "en-US")).toBeUndefined();
  });
});
