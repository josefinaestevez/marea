import type { Language } from "@/lib/language";
import { NATAL_ORBS } from "@josefinaestevez/astrology";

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
      "Composite chart wheel: the composite’s planets and the aspects between them. The same details are listed below.",
    wheelLegend:
      "The composite’s houses, Ascendant (AC) and Midheaven (MC). Lines in the middle: the composite’s aspects. The small number by each glyph is its degree in its sign.",
    wheelLegendNoHouses:
      "0° Aries is on the left. Lines in the middle: the composite’s aspects. The small number by each glyph is its degree in its sign.",
    positionsTitle: "Positions",
    aspectsTitle: "Aspects within the composite",
    /** The toggle over the composite's aspects (#353). */
    allAspects: (count: number) => (count === 1 ? "1 aspect" : `All ${count} aspects`),
    noAspects: "No close aspects within the composite.",
    note: `Midpoints are taken on the shorter arc between the two positions. Aspects use the same orbs as a birth chart: up to ${luminary}° when the Sun or Moon is involved and ${other}° otherwise (${sextile.luminary}° and ${sextile.other}° for sextiles).`,
    /** For the quadrant systems (Placidus, Koch, Porphyry, Regiomontanus). */
    housesNote:
      "The Midheaven is the midpoint of the two Midheavens; the Ascendant and the house cusps are the midpoints of the two charts’ matching points.",
    /** For Whole Sign and Equal houses. */
    housesFromAscendant:
      "The Ascendant is the midpoint of the two Ascendants (taken on the Midheaven’s side), and the houses are counted from it, as in a birth chart.",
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
      "Rueda de la carta compuesta: sus planetas y los aspectos entre ellos. Debajo se detallan los mismos datos.",
    wheelLegend:
      "Las casas, el Ascendente (AC) y el Medio Cielo (MC) de la carta compuesta. Las líneas del centro son los aspectos de la carta compuesta. El número pequeño junto a cada símbolo es su grado en el signo.",
    wheelLegendNoHouses:
      "A la izquierda está 0° de Aries. Las líneas del centro son los aspectos de la carta compuesta. El número pequeño junto a cada símbolo es su grado en el signo.",
    positionsTitle: "Posiciones",
    aspectsTitle: "Aspectos dentro de la carta compuesta",
    allAspects: (count: number) => (count === 1 ? "1 aspecto" : `Los ${count} aspectos`),
    noAspects: "No hay aspectos cercanos dentro de la carta compuesta.",
    note: `Los puntos medios se toman por el arco más corto entre las dos posiciones. Los aspectos usan los mismos orbes que una carta natal: hasta ${luminary}° con el Sol o la Luna y ${other}° en los demás casos (${sextile.luminary}° y ${sextile.other}° en los sextiles).`,
    housesNote:
      "El Medio Cielo es el punto medio de los dos Medio Cielos; el Ascendente y las cúspides de las casas son los puntos medios de los puntos que se corresponden en las dos cartas.",
    housesFromAscendant:
      "El Ascendente es el punto medio de los dos Ascendentes (tomado del lado del Medio Cielo), y las casas se cuentan desde él, como en una carta natal.",
    wholeSignFallback:
      "Al menos una de las dos cartas usa aquí casas de signo entero, porque su sistema de casas no está definido en esa latitud, así que la carta compuesta también.",
    noHouses: (bothTimesKnown: boolean) =>
      bothTimesKnown
        ? "Las casas de la carta compuesta necesitan los dos lugares de nacimiento."
        : "Las casas de la carta compuesta necesitan las dos horas de nacimiento.",
  },
} as const satisfies Record<Language, unknown>;
