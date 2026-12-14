import type { Language } from "@/lib/language";
import { ELEMENT_QUALITIES, MODALITY_QUALITIES } from "@/lib/glossary";
import {
  BALANCE_WEIGHTS,
  dominant,
  ELEMENTS,
  LITTLE_SHARE,
  missing,
  MODALITIES,
  type Balance,
  type Element,
  type Modality,
} from "@/lib/natal/balance";
import type { Hemisphere } from "@/lib/natal/overview";

/**
 * Copy for the birth chart's "At a glance" panel (#203). What the chart ruler, a stellium, the
 * hemispheres, the elements and the modalities mean is in the glossary, which the panel links to.
 * Lines are worded without "you", so they read the same for the reader's chart and someone else's.
 * Element and modality names, as labels, come from lib/balance-copy.ts.
 */
export const chartCopy = {
  en: {
    title: "At a glance",
    intro: "What stands out in this chart before the details below.",
    bigThree: "The Big Three",
    chartRuler: "Chart ruler",
    balance: "Elements and modalities",
    emphasis: "Emphasis",
    needsBirthTime: "The Ascendant, the chart ruler and the hemispheres need a birth time.",
    /** "Mars, ruler of Aries rising, in Leo in the 10th house." */
    ruler: (planet: string, rising: string, sign: string, house?: string) =>
      `${planet}, ruler of ${rising} rising, in ${sign}${house ? ` in the ${house} house` : ""}.`,
    /** "Modern co-ruler: Pluto, in Libra in the 11th house." */
    coRuler: (planet: string, sign: string, house?: string) =>
      `Modern co-ruler: ${planet}, in ${sign}${house ? ` in the ${house} house` : ""}.`,
    balanceNote: `How the chart’s weight falls: the Sun and Moon count ${BALANCE_WEIGHTS.luminary}, the Ascendant ${BALANCE_WEIGHTS.ascendant} (only with a birth time) and the other planets 1.`,
    /** "Most of the weight is in air signs, for curiosity and connection, and in cardinal signs, for a push to start things." */
    mostWeight: (
      elements: Element[],
      elementQualities: string[],
      modalities: Modality[],
      modalityQualities: string[]
    ) =>
      `Most of the weight is in ${join(elements, "and")} signs, for ${join(elementQualities, "and")}, and in ${join(
        modalities,
        "and"
      )} signs, for ${join(modalityQualities, "and")}.`,
    /** "Nothing falls in air signs." */
    nothingIn: (keys: (Element | Modality)[]) => `Nothing falls in ${join(keys, "or")} signs.`,
    /** "Little weight in earth: 1 of 14." */
    littleIn: (key: Element | Modality, count: string, total: string) =>
      `Little weight in ${key}: ${count} of ${total}.`,
    /** "Stellium in Capricorn: Sun, Mercury and Venus." */
    stelliumInSign: (sign: string, planets: string[]) => `Stellium in ${sign}: ${join(planets, "and")}.`,
    stelliumInHouse: (house: string, planets: string[]) => `Stellium in the ${house} house: ${join(planets, "and")}.`,
    noStellium: (houses: boolean) =>
      houses ? "No sign or house holds three or more planets." : "No sign holds three or more planets.",
    /** "8 of 10 planets above the horizon (houses 7 to 12)." */
    hemisphere: (half: Hemisphere, count: string, total: string) =>
      `${count} of ${total} planets ${
        {
          above: "above the horizon (houses 7 to 12)",
          below: "below the horizon (houses 1 to 6)",
          east: "on the eastern side, the Ascendant’s (houses 10 to 3)",
          west: "on the western side (houses 4 to 9)",
        }[half]
      }.`,
    noHemisphere: "The planets are spread fairly evenly across the chart’s halves.",
  },
  es: {
    title: "De un vistazo",
    intro: "Lo que destaca en esta carta antes de los detalles de abajo.",
    bigThree: "Sol, Luna y Ascendente",
    chartRuler: "Regente de la carta",
    balance: "Elementos y modalidades",
    emphasis: "Énfasis",
    needsBirthTime: "El Ascendente, el regente de la carta y los hemisferios requieren una hora de nacimiento.",
    ruler: (planet: string, rising: string, sign: string, house?: string) =>
      `${planet}, regente del Ascendente en ${rising}, en ${sign}${house ? `, en la casa ${house}` : ""}.`,
    coRuler: (planet: string, sign: string, house?: string) =>
      `Corregente moderno: ${planet}, en ${sign}${house ? `, en la casa ${house}` : ""}.`,
    balanceNote: `Cómo se reparte el peso de la carta: el Sol y la Luna cuentan ${BALANCE_WEIGHTS.luminary}, el Ascendente ${BALANCE_WEIGHTS.ascendant} (solo con hora de nacimiento) y los demás planetas 1.`,
    mostWeight: (
      elements: Element[],
      elementQualities: string[],
      modalities: Modality[],
      modalityQualities: string[]
    ) =>
      `La mayor parte del peso está en signos de ${join(elements.map(spanish), "y")}, que aportan ${join(
        elementQualities,
        "y"
      )}, y en signos ${join(modalities.map(spanish), "y")}, que aportan ${join(modalityQualities, "y")}.`,
    nothingIn: (keys: (Element | Modality)[]) =>
      `No hay nada en signos ${keys.some(isElement) ? "de " : ""}${join(keys.map(spanish), "ni")}.`,
    littleIn: (key: Element | Modality, count: string, total: string) =>
      `Poco peso en ${isElement(key) ? "" : "signos "}${spanish(key)}: ${count} de ${total}.`,
    stelliumInSign: (sign: string, planets: string[]) => `Stellium en ${sign}: ${join(planets, "y")}.`,
    stelliumInHouse: (house: string, planets: string[]) => `Stellium en la casa ${house}: ${join(planets, "y")}.`,
    noStellium: (houses: boolean) =>
      houses ? "Ningún signo ni casa reúne tres o más planetas." : "Ningún signo reúne tres o más planetas.",
    hemisphere: (half: Hemisphere, count: string, total: string) =>
      `${count} de ${total} planetas ${
        {
          above: "por encima del horizonte (casas 7 a 12)",
          below: "por debajo del horizonte (casas 1 a 6)",
          east: "en el lado oriental, el del Ascendente (casas 10 a 3)",
          west: "en el lado occidental (casas 4 a 9)",
        }[half]
      }.`,
    noHemisphere: "Los planetas se reparten de forma bastante pareja entre las mitades de la carta.",
  },
} as const satisfies Record<Language, unknown>;

/**
 * The composed lines under the balance: where most of the weight is and what that brings, then any
 * element or modality with nothing or little in it.
 */
export function balanceLines(balance: Balance, language: Language, locale: string): string[] {
  const t = chartCopy[language];
  const elements = dominant(balance.elements, ELEMENTS);
  const modalities = dominant(balance.modalities, MODALITIES);
  const number = (n: number) => n.toLocaleString(locale);
  const low = <K extends Element | Modality>(counts: Record<K, number>, order: readonly K[]) => {
    const none = missing(counts, order);
    const little = order.filter((key) => counts[key] > 0 && counts[key] / balance.total <= LITTLE_SHARE);
    return [
      ...(none.length ? [t.nothingIn(none)] : []),
      ...little.map((key) => t.littleIn(key, number(counts[key]), number(balance.total))),
    ];
  };
  return [
    // Nothing dominates only in an empty balance, which a chart never has.
    ...(elements.length && modalities.length
      ? [
          t.mostWeight(
            elements,
            elements.map((element) => ELEMENT_QUALITIES[element][language]),
            modalities,
            modalities.map((modality) => MODALITY_QUALITIES[modality][language])
          ),
        ]
      : []),
    ...low(balance.elements, ELEMENTS),
    ...low(balance.modalities, MODALITIES),
  ];
}

/** Elements by their noun, modalities as the plural adjective after "signos". */
const SPANISH: Record<Element | Modality, string> = {
  fire: "fuego",
  earth: "tierra",
  air: "aire",
  water: "agua",
  cardinal: "cardinales",
  fixed: "fijos",
  mutable: "mutables",
};
const spanish = (key: Element | Modality) => SPANISH[key];
const isElement = (key: Element | Modality): key is Element => ["fire", "earth", "air", "water"].includes(key);

/** "a, b and c". */
function join(items: readonly string[], and: string): string {
  return items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`;
}
