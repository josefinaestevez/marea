import { describe, expect, it } from "vitest";
import {
  groupByMonth,
  isFiltered,
  journalFilterFromSearch,
  journalFilterSearch,
  monthHeading,
  monthKey,
  NO_FILTER,
  postgrestQuote,
} from "./journal-list";

const ID = "0b6f7d1e-6a8c-4c43-9f4e-2a1d3c5b7e90";

describe("journal filters in the address", () => {
  it("reads a kind and a person, and writes them back", () => {
    const filter = journalFilterFromSearch(`?type=synastry&person=${ID}`);
    expect(filter).toEqual({ kind: "synastry", person: ID });
    expect(journalFilterSearch(filter)).toBe(`?type=synastry&person=${ID}`);
    expect(isFiltered(filter)).toBe(true);
  });

  it("ignores an unknown kind or a person that isn't an id", () => {
    expect(journalFilterFromSearch("?type=birth-chart&person=Ada")).toEqual(NO_FILTER);
    expect(journalFilterFromSearch("")).toEqual(NO_FILTER);
  });

  it("leaves no query for the whole journal", () => {
    expect(journalFilterSearch(NO_FILTER)).toBe("");
    expect(isFiltered(NO_FILTER)).toBe(false);
    expect(journalFilterSearch({ kind: "solar-return", person: null })).toBe("?type=solar-return");
  });
});

describe("postgrestQuote", () => {
  it("wraps a value in double quotes and escapes quotes and backslashes", () => {
    expect(postgrestQuote('["Ana, (B.)"]')).toBe('"[\\"Ana, (B.)\\"]"');
    expect(postgrestQuote("a\\b")).toBe('"a\\\\b"');
  });
});

describe("months", () => {
  it("dates a moment in the given zone", () => {
    const moment = "2026-12-01T02:00:00Z";
    expect(monthKey(moment, "UTC")).toBe("2026-12");
    expect(monthKey(moment, "America/Argentina/Buenos_Aires")).toBe("2026-11");
    // An unknown zone falls back to UTC rather than failing.
    expect(monthKey(moment, "Not/AZone")).toBe("2026-12");
  });

  it("names a month as a heading in each language", () => {
    expect(monthHeading("2026-12", "en-US")).toBe("December 2026");
    expect(monthHeading("2026-01", "es-AR")).toBe("Enero de 2026");
  });

  it("groups runs of the same month, keeping the order", () => {
    const rows = ["2026-12", "2026-12", "2026-11", "2027-03", "2027-03"];
    expect(groupByMonth(rows, (row) => row)).toEqual([
      { month: "2026-12", rows: ["2026-12", "2026-12"] },
      { month: "2026-11", rows: ["2026-11"] },
      { month: "2027-03", rows: ["2027-03", "2027-03"] },
    ]);
    expect(groupByMonth([], (row: string) => row)).toEqual([]);
  });
});
