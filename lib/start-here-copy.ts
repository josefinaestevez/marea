import type { Language } from "@/lib/language";
import type { Element } from "@josefinaestevez/astrology";

/**
 * Copy for "Start here", the plain-language opening of the transits, and for the parts of it the birth chart's and the
 * solar return's At a glance took in (#339, #347): the year's Moon without houses and the question to reflect on
 * (lib/start-here.ts picks them). The sign phrases (MOON_NEED and the others in lib/glossary.ts) carry no "you"/tú,
 * so the same tables serve the reader's chart and someone else's;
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
    dayIntro: "The day’s main transits in plain words. The details are further down.",
    promptTitle: "A question to sit with",
    /** Without the year's houses: "Moon in Leo this year". */
    yearMoonLabel: (sign: string) => `Moon in ${sign} this year`,
    yearMoon: (need: string, forSelf: boolean) => `This year, ${forSelf ? "you" : "they"} may need ${need}.`,
    yearPrompt: (theme: string) =>
      `Looking a year ahead, what would you like to have grown in the area of ${theme}, and what is one first step?`,
    yearPromptNoHouses: "What would you like this year to bring, and what are you ready to leave behind?",
    deeper: (houses: boolean) => (houses ? "Go deeper: planets, houses and aspects" : "Go deeper: planets and aspects"),
    deeperHint: "The full chart, with the degrees, dignities and orbs astrologers use.",
  },
  es: {
    title: "Para empezar",
    dayIntro: "Los tránsitos principales del día, en palabras sencillas. Los detalles están más abajo.",
    promptTitle: "Una pregunta para pensar",
    yearMoonLabel: (sign: string) => `Luna en ${sign} este año`,
    yearMoon: (need: string, forSelf: boolean) => `Este año quizá ${forSelf ? "necesites" : "necesite"} ${need}.`,
    yearPrompt: (theme: string) =>
      `Dentro de un año, ¿qué te gustaría que hubiera crecido en el área de ${theme}, y cuál sería un primer paso?`,
    yearPromptNoHouses: "¿Qué te gustaría que trajera este año, y qué te gustaría dejar atrás?",
    deeper: (houses: boolean) => `Para profundizar: planetas${houses ? ", casas" : ""} y aspectos`,
    deeperHint: "La carta completa, con los grados, las dignidades y los orbes que usan los astrólogos.",
  },
} satisfies Record<Language, unknown>;

export function chartPrompt(lean: Element | null, language: Language): string {
  return CHART_PROMPTS[language][lean ?? "even"];
}
