import { describe, expect, it } from "vitest";
import { balanceLines, chartCopy } from "./chart-copy";
import type { Balance } from "./natal/balance";

const balance = (elements: Balance["elements"], modalities: Balance["modalities"]): Balance => ({
  elements,
  modalities,
  total: Object.values(elements).reduce((a, b) => a + b, 0),
});

describe("balanceLines", () => {
  const watery = balance({ fire: 4, earth: 1, air: 0, water: 9 }, { cardinal: 3, fixed: 8, mutable: 3 });

  it("names where most of the weight is and what it brings, then what's missing or low", () => {
    expect(balanceLines(watery, "en", "en")).toEqual([
      "Most of the weight is in water signs, for feeling, and in fixed signs, for staying power.",
      "Nothing falls in air signs.",
      "Little weight in earth: 1 of 14.",
    ]);
  });

  it("writes the same in Spanish", () => {
    expect(balanceLines(watery, "es", "es")).toEqual([
      "La mayor parte del peso está en signos de agua, que aportan sensibilidad, y en signos fijos, que aportan constancia.",
      "No hay nada en signos de aire.",
      "Poco peso en tierra: 1 de 14.",
    ]);
  });

  it("lists ties together", () => {
    const tied = balance({ fire: 5, earth: 2, air: 2, water: 5 }, { cardinal: 6, fixed: 2, mutable: 6 });
    expect(balanceLines(tied, "en", "en")[0]).toBe(
      "Most of the weight is in fire and water signs, for spirit and drive and feeling, and in cardinal and mutable signs, for a push to start things and a readiness to adapt."
    );
    expect(balanceLines(tied, "es", "es")[0]).toBe(
      "La mayor parte del peso está en signos de fuego y agua, que aportan entusiasmo e impulso y sensibilidad, y en signos cardinales y mutables, que aportan el impulso de empezar cosas y facilidad para adaptarse."
    );
  });

  it("says the weight is spread when nothing leans, or every key ties", () => {
    const even = balance({ fire: 3, earth: 3, air: 3, water: 3 }, { cardinal: 4, fixed: 4, mutable: 4 });
    expect(balanceLines(even, "en", "en")).toEqual([
      "The weight is spread fairly evenly across the elements and modalities.",
    ]);
    // Earth leads with 4 of 12, under a third: only the modality leans.
    const mild = balance({ fire: 2, earth: 4, air: 3, water: 3 }, { cardinal: 6, fixed: 3, mutable: 3 });
    expect(balanceLines(mild, "en", "en")[0]).toBe(
      "Most of the weight is in cardinal signs, for a push to start things."
    );
    expect(balanceLines(mild, "es", "es")[0]).toBe(
      "La mayor parte del peso está en signos cardinales, que aportan el impulso de empezar cosas."
    );
  });

  it("words missing and low modalities in Spanish", () => {
    const lopsided = balance({ fire: 4, earth: 4, air: 3, water: 3 }, { cardinal: 13, fixed: 1, mutable: 0 });
    expect(balanceLines(lopsided, "es", "es").slice(1)).toEqual([
      "No hay nada en signos mutables.",
      "Poco peso en signos fijos: 1 de 14.",
    ]);
  });
});

describe("chartCopy", () => {
  it("names the chart ruler with or without a house", () => {
    expect(chartCopy.en.ruler("Venus", "Libra", "Taurus", "8th")).toBe(
      "Venus, ruler of Libra rising, in Taurus in the 8th house."
    );
    expect(chartCopy.es.ruler("Venus", "Libra", "Tauro")).toBe("Venus, regente del Ascendente en Libra, en Tauro.");
  });
});
