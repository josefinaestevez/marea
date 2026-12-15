import { describe, expect, it } from "vitest";
import { journalCopy } from "@/lib/journal-copy";

describe("deleting a reading", () => {
  it("names saved transits by their kind, like solar returns and synastries", () => {
    expect(journalCopy.en.transits.label).toBe("Transits");
    const reading = "Transits · December 5, 2026 at 2:30 PM · Alex";
    expect(journalCopy.en.transits.deleteRow(reading)).toBe(`Delete ${reading}`);
    expect(journalCopy.en.transits.confirmDeleteBody(reading)).toContain(`“${reading}” will be deleted`);
    expect(journalCopy.es.transits.label).toBe("Tránsitos");
    expect(journalCopy.es.transits.deleteRow("Tránsitos · 5 de diciembre de 2026, 14:30")).toBe(
      "Eliminar Tránsitos · 5 de diciembre de 2026, 14:30"
    );
    // Quoted as a title, so a label ending in a person ("Tú") still reads as one (#317).
    expect(journalCopy.es.transits.confirmDeleteBody("Tránsitos · 5 de diciembre de 2026 · Tú")).toBe(
      "“Tránsitos · 5 de diciembre de 2026 · Tú” se eliminará permanentemente. No se puede deshacer."
    );
  });
});
