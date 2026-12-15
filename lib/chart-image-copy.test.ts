import { describe, expect, it } from "vitest";
import { chartImageFileName, chartImageText, imageText } from "@/lib/chart-image-copy";
import { computeNatalChart } from "@/lib/natal/chart";
import { chartView, DEFAULT_SETTINGS } from "@/lib/natal/view";
import type { BirthData } from "@/types";

// 15 June 1990 in Paris: Sun in Gemini, Moon in Pisces; at 14:30, Libra rising. Without a time, on 16 June
// the noon Moon is late in Pisces, so it may have been in Aries (as in e2e/chart-big-three.spec.ts).
const paris = { birthPlace: "Paris, France", lat: 48.8566, lon: 2.3522, timezone: "Europe/Paris" };
const text = (data: BirthData, language: "en" | "es", name?: string) =>
  chartImageText(chartView(computeNatalChart(data), DEFAULT_SETTINGS), data, language, name);

describe("chartImageFileName", () => {
  it("adds whose chart it is, without accents or spaces", () => {
    expect(chartImageFileName("birth-chart", "Lucía")).toBe("birth-chart-lucia.png");
    expect(chartImageFileName("carta-natal", "  María José Fernández-Ortiz ")).toBe(
      "carta-natal-maria-jose-fernandez-ortiz.png"
    );
    expect(chartImageFileName("birth-chart", "Ñoño O'Brien & Co.")).toBe("birth-chart-nono-o-brien-co.png");
  });

  it("spells letters without a separate accent in plain letters", () => {
    expect(chartImageFileName("birth-chart", "Søren Łukasz Strauß")).toBe("birth-chart-soren-lukasz-strauss.png");
  });

  it("doesn't count leading spaces or punctuation towards the cap", () => {
    expect(chartImageFileName("birth-chart", "  ¡¡" + "a".repeat(40))).toBe(`birth-chart-${"a".repeat(40)}.png`);
  });

  it("keeps the plain name without a name, or when nothing of it is left", () => {
    expect(chartImageFileName("birth-chart")).toBe("birth-chart.png");
    expect(chartImageFileName("birth-chart", "")).toBe("birth-chart.png");
    expect(chartImageFileName("birth-chart", "🌙 東京")).toBe("birth-chart.png");
  });

  it("caps a long name", () => {
    const file = chartImageFileName("birth-chart", "a".repeat(30) + " " + "b".repeat(30));
    expect(file).toBe(`birth-chart-${"a".repeat(30)}-${"b".repeat(9)}.png`);
  });

  it("drops a hyphen left at the cut", () => {
    expect(chartImageFileName("birth-chart", "a".repeat(39) + " b")).toBe(`birth-chart-${"a".repeat(39)}.png`);
  });
});

describe("imageText", () => {
  it("keeps Latin text, accents and punctuation", () => {
    expect(imageText("  María José   Fernández-Ortiz ", 80)).toBe("María José Fernández-Ortiz");
  });

  it("leaves out what the image's fonts can't draw", () => {
    expect(imageText("Ana 🌙 東京", 80)).toBe("Ana");
    expect(imageText("東京", 80)).toBe("");
  });

  it("shortens long text with an ellipsis", () => {
    expect(imageText("a".repeat(130), 120)).toBe(`${"a".repeat(119)}…`);
  });
});

describe("chartImageText", () => {
  it("names the person, the birth moment and the Big Three", () => {
    expect(text({ ...paris, birthDate: "1990-06-15", birthTime: "14:30" }, "en", "  Ana  ")).toEqual({
      label: "Birth chart",
      name: "Ana",
      when: "June 15, 1990 · 2:30 PM",
      place: "Paris, France",
      bigThree: [
        { point: "Sun", label: "Sun", signs: ["Gemini"], value: "Gemini" },
        { point: "Moon", label: "Moon", signs: ["Pisces"], value: "Pisces" },
        { point: "ascendant", label: "Rising", signs: ["Libra"], value: "Libra" },
      ],
    });
  });

  it("without a birth time, leaves out the rising sign and names both signs the Moon may have been in", () => {
    const result = text({ ...paris, birthDate: "1990-06-16" }, "es");
    expect(result.name).toBeUndefined();
    expect(result.label).toBe("Carta natal");
    expect(result.when).toBe("16 de junio de 1990 · Hora de nacimiento desconocida");
    expect(text({ ...paris, birthDate: "1990-06-16" }, "en", "🌙").name).toBeUndefined();
    expect(result.bigThree).toEqual([
      { point: "Sun", label: "Sol", signs: ["Gemini"], value: "Géminis" },
      { point: "Moon", label: "Luna", signs: ["Pisces", "Aries"], value: "Piscis o Aries" },
    ]);
  });
});
