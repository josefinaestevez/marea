import type { Language } from "@/lib/language";
import { NATAL_ORBS } from "@/lib/natal/orbs";

// The orbs the note states, from the calculation itself so the two can't drift apart.
const { luminary, other } = NATAL_ORBS.conjunction;
const sextile = NATAL_ORBS.sextile;

/**
 * Copy for the composite chart on the Synastry page (#201). What a composite is comes from the glossary
 * (lib/glossary.ts, "composite"), which isn't restated here.
 */
export const compositeCopy = {
  en: {
    title: "The relationship as one chart",
    wheelLabel:
      "Composite chart wheel: each planet at the midpoint of the two people’s positions, and the aspects between them. The same details are listed below.",
    wheelLegend:
      "The composite’s houses, Ascendant (AC) and Midheaven (MC), from the midpoints of the two charts’. Lines in the middle: the composite’s aspects.",
    wheelLegendNoHouses: "0° Aries is on the left. Lines in the middle: the composite’s aspects.",
    positionsTitle: "Positions",
    aspectsTitle: "Aspects within the composite",
    noAspects: "No close aspects within the composite.",
    note: `Each planet sits at the midpoint of the two people’s positions of it, on the shorter arc between them. Aspects use the same orbs as a birth chart: up to ${luminary}° when the Sun or Moon is involved and ${other}° otherwise (${sextile.luminary}° and ${sextile.other}° for sextiles).`,
    housesNote:
      "The Midheaven is the midpoint of the two Midheavens; the Ascendant and the house cusps are the midpoints of the two charts’ matching points.",
    wholeSignFallback:
      "At least one of the two charts uses Whole Sign houses here, since its house system isn’t defined at that latitude, so the composite does too.",
    // Without a time the time is what's missing (the forms always send a place's coordinates); with both, a place.
    noHouses: (bothTimesKnown: boolean) =>
      bothTimesKnown
        ? "The composite’s houses need both birthplaces."
        : "The composite’s houses need both birth times.",
  },
  es: {
    title: "La relación como una sola carta",
    wheelLabel:
      "Rueda de la carta compuesta: cada planeta en el punto medio de las posiciones de las dos personas, y los aspectos entre ellos. Debajo se detallan los mismos datos.",
    wheelLegend:
      "Las casas, el Ascendente (AC) y el Medio Cielo (MC) de la carta compuesta, a partir de los puntos medios de los de las dos cartas. Las líneas del centro son los aspectos de la carta compuesta.",
    wheelLegendNoHouses:
      "A la izquierda está 0° de Aries. Las líneas del centro son los aspectos de la carta compuesta.",
    positionsTitle: "Posiciones",
    aspectsTitle: "Aspectos dentro de la carta compuesta",
    noAspects: "No hay aspectos cercanos dentro de la carta compuesta.",
    note: `Cada planeta está en el punto medio de sus posiciones en las dos cartas, por el arco más corto entre ellas. Los aspectos usan los mismos orbes que una carta natal: hasta ${luminary}° con el Sol o la Luna y ${other}° en los demás casos (${sextile.luminary}° y ${sextile.other}° en los sextiles).`,
    housesNote:
      "El Medio Cielo es el punto medio de los dos Medio Cielos; el Ascendente y las cúspides de las casas son los puntos medios de los puntos que se corresponden en las dos cartas.",
    wholeSignFallback:
      "Al menos una de las dos cartas usa aquí casas de signo entero, porque su sistema de casas no está definido en esa latitud, así que la carta compuesta también.",
    noHouses: (bothTimesKnown: boolean) =>
      bothTimesKnown
        ? "Las casas de la carta compuesta necesitan los dos lugares de nacimiento."
        : "Las casas de la carta compuesta necesitan las dos horas de nacimiento.",
  },
} as const satisfies Record<Language, unknown>;
