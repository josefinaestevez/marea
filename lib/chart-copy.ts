import type { Language } from "@/lib/language";
import { ELEMENT_QUALITIES, MODALITY_QUALITIES } from "@/lib/glossary";
import {
  BALANCE_WEIGHTS,
  dominant,
  ELEMENTS,
  LITTLE_SHARE,
  PLENTY_SHARE,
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
    needsPlace:
      "The Ascendant, the chart ruler and the hemispheres need the birthplace’s coordinates as well as the time.",
    /** "Mars, ruler of Aries rising, in Leo in the 10th house." */
    ruler: (planet: string, rising: string, sign: string, house?: string) =>
      `${planet}, ruler of ${rising} rising, in ${sign}${house ? ` in the ${house} house` : ""}.`,
    /** "Modern co-ruler: Pluto, in Libra in the 11th house." */
    coRuler: (planet: string, sign: string, house?: string) =>
      `Modern co-ruler: ${planet}, in ${sign}${house ? ` in the ${house} house` : ""}.`,
    balanceNote: `How the chart’s weight falls: the Sun and Moon count ${BALANCE_WEIGHTS.luminary}, the Ascendant ${BALANCE_WEIGHTS.ascendant} (only with a birth time) and the other planets 1.`,
    /** "Most of the weight is in air signs, for curiosity and connection, and in cardinal signs, for a push to start things." */
    mostWeight: (elements: Lean<Element> | null, modalities: Lean<Modality> | null) =>
      `Most of the weight is in ${[elements, modalities]
        .flatMap((lean) => (lean ? [`${join(lean.keys, "and")} signs, for ${join(lean.qualities, "and")}`] : []))
        .join(", and in ")}.`,
    evenlySpread: "The weight is spread fairly evenly across the elements and modalities.",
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
    /** "8 of 10 planets above the horizon." */
    hemisphere: (half: Hemisphere, count: string, total: string) =>
      `${count} of ${total} planets ${
        {
          above: "above the horizon",
          below: "below the horizon",
          east: "on the eastern side, the Ascendant’s",
          west: "on the western side",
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
    needsPlace:
      "El Ascendente, el regente de la carta y los hemisferios requieren, además de la hora, las coordenadas del lugar de nacimiento.",
    ruler: (planet: string, rising: string, sign: string, house?: string) =>
      `${planet}, regente del Ascendente en ${rising}, en ${sign}${house ? `, en la casa ${house}` : ""}.`,
    coRuler: (planet: string, sign: string, house?: string) =>
      `Corregente moderno: ${planet}, en ${sign}${house ? `, en la casa ${house}` : ""}.`,
    balanceNote: `Cómo se reparte el peso de la carta: el Sol y la Luna cuentan ${BALANCE_WEIGHTS.luminary}, el Ascendente ${BALANCE_WEIGHTS.ascendant} (solo con hora de nacimiento) y los demás planetas 1.`,
    mostWeight: (elements: Lean<Element> | null, modalities: Lean<Modality> | null) =>
      `La mayor parte del peso está en ${[
        ...(elements
          ? [`signos de ${join(elements.keys.map(spanish), "y")}, que aportan ${join(elements.qualities, "y")}`]
          : []),
        ...(modalities
          ? [`signos ${join(modalities.keys.map(spanish), "y")}, que aportan ${join(modalities.qualities, "y")}`]
          : []),
      ].join(", y en ")}.`,
    evenlySpread: "El peso se reparte de forma bastante pareja entre los elementos y las modalidades.",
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
          above: "por encima del horizonte",
          below: "por debajo del horizonte",
          east: "en el lado oriental, el del Ascendente",
          west: "en el lado occidental",
        }[half]
      }.`,
    noHemisphere: "Los planetas se reparten de forma bastante pareja entre las mitades de la carta.",
  },
} as const satisfies Record<Language, unknown>;

/** The elements or modalities that most of a chart's weight leans toward, with what they bring. */
export interface Lean<K extends Element | Modality> {
  keys: K[];
  qualities: string[];
}

/**
 * The composed lines under the balance: where most of the weight is and what that brings, then any
 * element or modality with nothing or little in it. A group leans only when its top keys hold at least
 * PLENTY_SHARE of the weight and aren't all tied.
 */
export function balanceLines(balance: Balance, language: Language, locale: string): string[] {
  const t = chartCopy[language];
  const number = (n: number) => n.toLocaleString(locale);
  const lean = <K extends Element | Modality>(
    counts: Record<K, number>,
    order: readonly K[],
    qualities: Record<K, Record<Language, string>>
  ): Lean<K> | null => {
    const keys = dominant(counts, order);
    if (!keys.length || keys.length === order.length || counts[keys[0]] / balance.total < PLENTY_SHARE) return null;
    return { keys, qualities: keys.map((key) => qualities[key][language]) };
  };
  const low = <K extends Element | Modality>(counts: Record<K, number>, order: readonly K[]) => {
    const none = missing(counts, order);
    const little = order.filter((key) => counts[key] > 0 && counts[key] / balance.total <= LITTLE_SHARE);
    return [
      ...(none.length ? [t.nothingIn(none)] : []),
      ...little.map((key) => t.littleIn(key, number(counts[key]), number(balance.total))),
    ];
  };
  const elements = lean(balance.elements, ELEMENTS, ELEMENT_QUALITIES);
  const modalities = lean(balance.modalities, MODALITIES, MODALITY_QUALITIES);
  return [
    elements || modalities ? t.mostWeight(elements, modalities) : t.evenlySpread,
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
