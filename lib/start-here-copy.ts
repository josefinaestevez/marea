import type { Language } from "@/lib/language";
import type { Element } from "@/lib/natal/balance";

/**
 * Copy for "Start here", the plain-language opening of the birth chart, the solar return and the transits: two or
 * three takeaways and a question to reflect on, before the full chart (lib/start-here.ts picks them).
 * The sign phrases (SUN_GIST and MOON_NEED, in lib/glossary.ts) carry no "you"/tú, so the same tables serve the reader's chart and someone else's;
 * the sentences around them change with whose chart it is. Tendencies, never verdicts.
 */

/** A question for the reader's own birth chart, by the element it leans toward. */
const CHART_PROMPTS: Record<Language, Record<Element | "even", string>> = {
  en: {
    fire: "Where could your enthusiasm have more room this month, and where might it need a rest?",
    earth: "What steady habit or skill of yours deserves more credit than you give it?",
    air: "Which idea or conversation keeps coming back to you, and what is it asking of you?",
    water: "What feeling have you been carrying quietly, and who could you share it with?",
    even: "Which part of this reading felt most like you, and which felt least?",
  },
  es: {
    fire: "¿Dónde podría tener más espacio tu entusiasmo este mes, y dónde le vendría bien un descanso?",
    earth: "¿Qué hábito o habilidad constante tuya merece más reconocimiento del que le das?",
    air: "¿Qué idea o conversación vuelve una y otra vez a tu cabeza, y qué te está pidiendo?",
    water: "¿Qué emoción llevas guardando en silencio, y con quién podrías compartirla?",
    even: "¿Qué parte de esta lectura sentiste más tuya, y cuál menos?",
  },
};

export const startHereCopy = {
  en: {
    title: "Start here",
    chartIntro: "The heart of the chart in plain words. The details are further down.",
    returnIntro: "The heart of the year in plain words. The details are further down.",
    dayIntro: "The day’s main transits in plain words. The details are further down.",
    promptTitle: "A question to sit with",
    /** "At heart, you may be drawn to starting things and meeting a challenge head-on." */
    sun: (gist: string, forSelf: boolean) => `At heart, ${forSelf ? "you" : "they"} may be drawn to ${gist}.`,
    moon: (need: string, forSelf: boolean) => `To feel at ease, ${forSelf ? "you" : "they"} may need ${need}.`,
    /** "At first, you may come across directly and boldly." */
    rising: (style: string, forSelf: boolean) => `At first, ${forSelf ? "you" : "they"} may come across ${style}.`,
    /** Label: "Leaning toward fire". */
    leanLabel: (element: Element) => `Leaning toward ${element}`,
    /** "The chart leans toward fire signs, for spirit and drive." */
    lean: (element: string, quality: string, year: boolean) =>
      `${year ? "The year" : "The chart"} leans toward ${element.toLowerCase()} signs, for ${quality}.`,
    /** Solar return: "Sun in the 6th house". */
    sunHouseLabel: (house: string) => `Sun in the ${house} house`,
    moonHouseLabel: (house: string) => `Moon in the ${house} house`,
    /** "This year's focus may fall on daily work, routines and health." */
    yearFocus: (theme: string) => `This year’s focus may fall on ${theme}.`,
    yearFeelings: (theme: string) => `Feelings may gather around ${theme}.`,
    /** "You may meet this year gently and imaginatively." */
    yearTone: (style: string, forSelf: boolean) => `${forSelf ? "You" : "They"} may meet this year ${style}.`,
    /** Without the year's houses: "Moon in Leo this year". */
    yearMoonLabel: (sign: string) => `Moon in ${sign} this year`,
    yearMoon: (need: string, forSelf: boolean) => `This year, ${forSelf ? "you" : "they"} may need ${need}.`,
    yearPrompt: (theme: string) =>
      `Looking a year ahead, what would you like to have grown in the area of ${theme}, and what is one first step?`,
    yearPromptNoHouses: "What would you like this year to bring, and what are you ready to leave behind?",
    deeper: (houses: boolean) => (houses ? "Go deeper: planets, houses and aspects" : "Go deeper: planets and aspects"),
    deeperHint: "The full chart, with the degrees, dignities and orbs astrologers use.",
    /** Opens a takeaway's longer reading; screen readers also hear its label. */
    readMore: "Read more",
  },
  es: {
    title: "Para empezar",
    chartIntro: "Lo esencial de la carta, en palabras sencillas. Los detalles están más abajo.",
    returnIntro: "Lo esencial del año, en palabras sencillas. Los detalles están más abajo.",
    dayIntro: "Los tránsitos principales del día, en palabras sencillas. Los detalles están más abajo.",
    promptTitle: "Una pregunta para pensar",
    sun: (gist: string, forSelf: boolean) => `En el fondo, quizá ${forSelf ? "te" : "le"} mueva ${gist}.`,
    moon: (need: string, forSelf: boolean) =>
      `Para ${forSelf ? "sentirte" : "sentirse"} bien, quizá ${forSelf ? "necesites" : "necesite"} ${need}.`,
    rising: (style: string, forSelf: boolean) =>
      `Al principio, quizá ${forSelf ? "te muestres" : "se muestre"} con un estilo ${style}.`,
    leanLabel: (element: Element) =>
      `Predomina ${{ fire: "el fuego", earth: "la tierra", air: "el aire", water: "el agua" }[element]}`,
    lean: (element: string, quality: string, year: boolean) =>
      `${year ? "El año" : "La carta"} se inclina hacia los signos de ${element.toLowerCase()}, con ${quality}.`,
    sunHouseLabel: (house: string) => `Sol en la casa ${house}`,
    moonHouseLabel: (house: string) => `Luna en la casa ${house}`,
    yearFocus: (theme: string) => `El foco de este año puede estar en ${theme}.`,
    yearFeelings: (theme: string) => `Las emociones pueden girar en torno a ${theme}.`,
    yearTone: (style: string, forSelf: boolean) =>
      `Quizá ${forSelf ? "recibas" : "reciba"} este año con un estilo ${style}.`,
    yearMoonLabel: (sign: string) => `Luna en ${sign} este año`,
    yearMoon: (need: string, forSelf: boolean) => `Este año quizá ${forSelf ? "necesites" : "necesite"} ${need}.`,
    yearPrompt: (theme: string) =>
      `Dentro de un año, ¿qué te gustaría que hubiera crecido en el área de ${theme}, y cuál sería un primer paso?`,
    yearPromptNoHouses: "¿Qué te gustaría que trajera este año, y qué te gustaría dejar atrás?",
    deeper: (houses: boolean) => `Para profundizar: planetas${houses ? ", casas" : ""} y aspectos`,
    deeperHint: "La carta completa, con los grados, las dignidades y los orbes que usan los astrólogos.",
    readMore: "Leer más",
  },
} satisfies Record<Language, unknown>;

export function chartPrompt(lean: Element | null, language: Language): string {
  return CHART_PROMPTS[language][lean ?? "even"];
}
