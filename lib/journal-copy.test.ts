import { describe, expect, it } from "vitest";
import { journalCopy, saveHelp } from "@/lib/journal-copy";

describe("Save reading help", () => {
  it("mentions the summary only when summaries can be asked for", () => {
    expect(saveHelp("en", true)).toContain("any summary and explanations shown");
    expect(saveHelp("es", true)).toContain("el resumen y las explicaciones que aparezcan");
    expect(saveHelp("en", false)).not.toMatch(/summary/i);
    expect(saveHelp("es", false)).not.toMatch(/resumen/i);
  });
});

describe("deleting a reading", () => {
  it("names saved transits by their kind, like solar returns and synastries", () => {
    const reading = `${journalCopy.en.transits.label} · December 5, 2026 at 2:30 PM · Alex`;
    expect(reading).toMatch(/^Transits · /);
    expect(journalCopy.en.transits.deleteRow(reading)).toBe(`Delete ${reading}`);
    expect(journalCopy.en.transits.confirmDeleteBody(reading)).toContain(`${reading} will be deleted`);
    expect(journalCopy.es.transits.label).toBe("Tránsitos");
    expect(journalCopy.es.transits.deleteRow("Tránsitos · 5 de diciembre de 2026, 14:30")).toBe(
      "Borrar Tránsitos · 5 de diciembre de 2026, 14:30"
    );
    expect(journalCopy.es.transits.confirmDeleteBody("Tránsitos · 5 de diciembre de 2026")).toContain(
      "No se puede deshacer"
    );
  });
});
