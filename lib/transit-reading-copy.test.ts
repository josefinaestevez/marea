import { describe, expect, it } from "vitest";
import type { AspectType, Planet } from "@/types";
import { transitHouseLabel, transitPlacement, transitReading } from "./transit-reading-copy";

const MOVING: Planet[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const NATAL: Planet[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
const ASPECTS: AspectType[] = ["conjunction", "sextile", "square", "trine", "opposition"];
const every = MOVING.flatMap((moving) =>
  NATAL.flatMap((natal) => ASPECTS.map((aspect) => [moving, aspect, natal] as const))
);

describe("transitReading", () => {
  it("reads a transit in plain words: where, what meets what, how it may feel, something to try, how long", () => {
    expect(transitReading("Saturn", "square", "Venus", "en")).toBe(
      "Saturn makes a tense angle to your natal Venus. It brings limits, tests and a call to commit, which can rub against the way you love and what you value. Things may move slower than hoped, or a limit becomes hard to ignore. That slowness can show what is worth building. You could notice where you give more than you want to, and say one honest thing about it. Saturn moves slowly, so this is more a season than a day: weeks or months."
    );
    expect(transitReading("Moon", "trine", "Mars", "es")).toBe(
      "La Luna forma un ángulo fácil con tu Marte natal. Trae un estado de ánimo pasajero, y eso puede fluir con facilidad hacia tu forma de actuar y de ir a por lo que quieres. Un ánimo suave y fácil que puede hacer el día más amable. Podrías empezar eso que llevas tiempo queriendo empezar. Como todos los tránsitos de la Luna, pasa en unas horas."
    );
  });

  it("speaks about someone else without a suggestion for them", () => {
    expect(transitReading("Neptune", "conjunction", "Moon", "es", false)).toBe(
      "Neptuno está justo encima de la Luna natal de esta persona. Trae sueños, sensibilidad y algo de niebla directamente a lo que siente esta persona y lo que le da seguridad. Los bordes pueden difuminarse: más sensibilidad, más ensoñación, a veces menos claridad sobre lo que es real. Neptuno se mueve muy despacio, así que es una temporada larga, a menudo de más de un año con sus retrogradaciones."
    );
  });

  it("contracts de el and a el in Spanish", () => {
    const text = transitReading("Mars", "opposition", "Saturn", "es", false);
    expect(text).toMatch(/^Marte está en el lado opuesto del Saturno natal de esta persona\. /);
    expect(text).toContain("en sentido contrario al sentido del deber de esta persona");
    for (const [moving, aspect, natal] of every) {
      for (const self of [true, false]) {
        expect(transitReading(moving, aspect, natal, "es", self)).not.toMatch(/(?<!\p{L})(de|a) el(?!\p{L})/u);
      }
    }
  });

  it("writes whole paragraphs for the Saturn and Jupiter returns", () => {
    expect(transitReading("Saturn", "conjunction", "Saturn", "en")).toMatch(/^This is your Saturn return/);
    expect(transitReading("Jupiter", "conjunction", "Jupiter", "es", false)).toMatch(
      /^Es el retorno de Júpiter de esta persona/
    );
  });

  it.each(["en", "es"] as const)("has a full paragraph for every transit in %s", (language) => {
    for (const [moving, aspect, natal] of every) {
      for (const self of [true, false]) {
        const text = transitReading(moving, aspect, natal, language, self);
        expect(text.split(". ").length).toBeGreaterThanOrEqual(3);
        expect(text).not.toMatch(/undefined|\s\s|\.\./);
      }
    }
  });

  it.each(["en", "es"] as const)("never addresses the reader about someone else's chart in %s", (language) => {
    const you =
      language === "en" ? /\byours?\b|\byou\b|\byourself\b/i : /(?<!\p{L})(tú|tu|tus|te|ti|podrías)(?!\p{L})/iu;
    for (const [moving, aspect, natal] of every) {
      expect(transitReading(moving, aspect, natal, language, false)).not.toMatch(you);
    }
  });
});

describe("transitPlacement (#290)", () => {
  const saturn = { transitPlanet: "Saturn", sign: "Pisces", natalPlanet: "Sun" } as const;

  it("says the moving planet's sign now and, with the houses, where it is moving and where the natal planet sits", () => {
    expect(transitPlacement(saturn, "en")).toBe(
      "Saturn is in Pisces now, so what it brings comes through gently and imaginatively."
    );
    expect(transitPlacement({ ...saturn, transitHouse: 10, natalHouse: 4 }, "en")).toBe(
      "Saturn is in Pisces now, so what it brings comes through gently and imaginatively. It's moving through your 10th house, so this may show up around career, reputation and direction. Your natal Sun sits in your 4th house, so it can also touch home, family and roots."
    );
    expect(transitPlacement({ ...saturn, transitPlanet: "Moon", transitHouse: 10, natalHouse: 4 }, "es")).toBe(
      "La Luna está ahora en Piscis, así que lo que trae llega con un estilo delicado e imaginativo. Está pasando por tu casa 10.ª, así que puede notarse sobre todo en el área de carrera, reputación y rumbo. Tu Sol natal está en tu casa 4.ª, así que también puede tocar el área de hogar, familia y raíces."
    );
  });

  it("says so when the natal planet is in the same house", () => {
    expect(transitPlacement({ ...saturn, transitHouse: 7, natalHouse: 7 }, "en")).toMatch(
      / Your natal Sun is in that same house\.$/
    );
    expect(transitPlacement({ ...saturn, transitHouse: 7, natalHouse: 7 }, "es", false)).toMatch(
      / El Sol natal de esta persona está en esa misma casa\.$/
    );
  });

  it("speaks about someone else without you or tú", () => {
    const en = transitPlacement({ ...saturn, transitHouse: 1, natalHouse: 2 }, "en", false);
    expect(en).toContain("this person's 1st house, so this may show up around self, body and first impressions");
    expect(en).toContain("This person's natal Sun sits in their 2nd house");
    expect(en).not.toMatch(/\byou/i);
    const es = transitPlacement({ ...saturn, natalPlanet: "Moon", transitHouse: 1, natalHouse: 2 }, "es", false);
    expect(es).toContain("Está pasando por la casa 1.ª de esta persona");
    expect(es).toContain("La Luna natal de esta persona está en su casa 2.ª");
    expect(es).not.toMatch(/(?<!\p{L})(tu|tú|te)(?!\p{L})/u);
  });

  it("labels a house for the card's footer", () => {
    expect(transitHouseLabel(10, "en")).toBe("10th house");
    expect(transitHouseLabel(3, "es")).toBe("casa 3.ª");
  });
});
