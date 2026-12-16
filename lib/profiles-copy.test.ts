import { describe, expect, it } from "vitest";
import { profilesCopy } from "@/lib/profiles-copy";

describe("profiles copy", () => {
  it("has the same entries in English and Spanish", () => {
    expect(Object.keys(profilesCopy.es).sort()).toEqual(Object.keys(profilesCopy.en).sort());
  });

  it.each(["en", "es"] as const)("names the person being edited (%s)", (language) => {
    const copy = profilesCopy[language];
    for (const text of [copy.editPerson("Alex"), copy.editTitle("Alex"), copy.editSaved("Alex")])
      expect(text).toContain("Alex");
  });

  it.each([
    ["en", /journal/i, /name/i],
    ["es", /diario/i, /nombre/i],
  ] as const)(
    "warns that editing details keeps old readings in the journal without the name (%s)",
    (language, journal, name) => {
      expect(profilesCopy[language].readingsUnlinked).toMatch(journal);
      expect(profilesCopy[language].readingsUnlinked).toMatch(name);
    }
  );

  it.each([
    ["en", /email/i, /birth details/i, /readings/i],
    ["es", /correo/i, /datos de nacimiento/i, /lecturas/i],
  ] as const)("lists everything kept (%s)", (language, email, birth, readings) => {
    const stored = profilesCopy[language].stored;
    expect(stored.some((line) => email.test(line))).toBe(true);
    expect(stored.some((line) => birth.test(line))).toBe(true);
    const readingLines = stored.filter((line) => readings.test(line));
    expect(readingLines).toHaveLength(1);
    expect(stored.join(" ")).not.toMatch(/Gemini|summary|resumen/i);
  });
});
