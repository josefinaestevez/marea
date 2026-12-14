import type { Language } from "@/lib/language";
import type { Element } from "@/lib/natal/balance";
import type { ZodiacSign } from "@/types";

/**
 * Copy for "Start here", the plain-language opening of the birth chart and the solar return: two or
 * three takeaways and a question to reflect on, before the full chart (lib/start-here.ts picks them).
 * The sign phrases carry no "you"/tú, so the same tables serve the reader's chart and someone else's;
 * the sentences around them change with whose chart it is. Tendencies, never verdicts.
 */

/** What may move someone at heart, by Sun sign: gerund phrases in English, infinitives in Spanish. */
export const SUN_GIST: Record<ZodiacSign, Record<Language, string>> = {
  Aries: { en: "starting things and meeting a challenge head-on", es: "empezar cosas y afrontar los retos de frente" },
  Taurus: {
    en: "building something steady, real and worth keeping",
    es: "construir algo estable, real y que merezca la pena conservar",
  },
  Gemini: {
    en: "learning, talking and following whatever sparks curiosity",
    es: "aprender, conversar y seguir lo que despierta la curiosidad",
  },
  Cancer: {
    en: "caring for the people and places that feel like home",
    es: "cuidar de las personas y los lugares que se sienten como hogar",
  },
  Leo: { en: "creating, playing and sharing warmth", es: "crear, jugar y compartir calidez" },
  Virgo: { en: "making things work better and being useful", es: "mejorar cómo funcionan las cosas y ser de ayuda" },
  Libra: {
    en: "seeking balance, fairness and beauty with others",
    es: "buscar el equilibrio, la justicia y la belleza en el trato con los demás",
  },
  Scorpio: { en: "going deep and getting to the truth of things", es: "ir a fondo y llegar a la verdad de las cosas" },
  Sagittarius: {
    en: "exploring, finding meaning and widening horizons",
    es: "explorar, buscar sentido y ampliar horizontes",
  },
  Capricorn: { en: "working steadily toward goals that last", es: "trabajar con constancia por metas que perduren" },
  Aquarius: {
    en: "thinking independently and imagining what could change",
    es: "pensar con libertad e imaginar lo que podría cambiar",
  },
  Pisces: {
    en: "imagining, empathising and feeling part of something larger",
    es: "imaginar, ponerse en el lugar del otro y sentirse parte de algo más grande",
  },
};

/** What may help someone feel at ease, by Moon sign: noun phrases. */
export const MOON_NEED: Record<ZodiacSign, Record<Language, string>> = {
  Aries: { en: "room to act and to speak up", es: "espacio para actuar y hablar claro" },
  Taurus: { en: "comfort, routine and time to settle", es: "comodidad, rutina y tiempo para asentarse" },
  Gemini: { en: "conversation and something new to think about", es: "conversación y algo nuevo en qué pensar" },
  Cancer: { en: "closeness and a safe place to come back to", es: "cercanía y un lugar seguro al que volver" },
  Leo: { en: "warmth and a little appreciation", es: "calidez y un poco de reconocimiento" },
  Virgo: {
    en: "order, a useful task and things done properly",
    es: "orden, algo útil que hacer y las cosas bien hechas",
  },
  Libra: { en: "harmony and good company", es: "armonía y buena compañía" },
  Scorpio: { en: "trust, privacy and honest depth", es: "confianza, intimidad y sinceridad de verdad" },
  Sagittarius: {
    en: "freedom, space and something to look forward to",
    es: "libertad, espacio y algo que esperar con ilusión",
  },
  Capricorn: {
    en: "a plan, a goal and a sense of control",
    es: "un plan, una meta y la sensación de llevar las riendas",
  },
  Aquarius: {
    en: "space of one's own and friends who respect it",
    es: "un espacio propio y amistades que lo respeten",
  },
  Pisces: { en: "quiet, imagination and time to recharge", es: "calma, imaginación y tiempo para recargarse" },
};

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
    promptTitle: "A question to sit with",
    /** "At heart, you may be drawn to starting things and meeting a challenge head-on." */
    sun: (gist: string, forSelf: boolean) => `At heart, ${forSelf ? "you" : "they"} may be drawn to ${gist}.`,
    moon: (need: string, forSelf: boolean) => `To feel at ease, ${forSelf ? "you" : "they"} may need ${need}.`,
    /** "At first, you may come across directly and boldly." */
    rising: (style: string, forSelf: boolean) => `At first, ${forSelf ? "you" : "they"} may come across ${style}.`,
    /** Label: "Leaning toward fire". */
    leanLabel: (element: string) => `Leaning toward ${element.toLowerCase()}`,
    /** "The chart leans toward fire signs, for spirit and drive." */
    lean: (element: string, quality: string, year: boolean) =>
      `${year ? "The year" : "The chart"} leans toward ${element.toLowerCase()} signs, for ${quality}.`,
    /** Solar return: "Sun in the 6th house". */
    sunHouseLabel: (house: string) => `Sun in the ${house} house`,
    moonHouseLabel: (house: string) => `Moon in the ${house} house`,
    /** "This year's focus may fall on daily work, routines and health." */
    yearFocus: (theme: string) => `This year's focus may fall on ${theme}.`,
    yearFeelings: (theme: string) => `Feelings may gather around ${theme}.`,
    /** "You may meet this year gently and imaginatively." */
    yearTone: (style: string, forSelf: boolean) => `${forSelf ? "You" : "They"} may meet this year ${style}.`,
    /** Without the year's houses: "Moon in Leo this year". */
    yearMoonLabel: (sign: string) => `Moon in ${sign} this year`,
    yearMoon: (need: string, forSelf: boolean) => `This year, ${forSelf ? "you" : "they"} may need ${need}.`,
    yearPrompt: (theme: string) =>
      `Looking a year ahead, what would you like to have grown in ${theme}, and what is one first step?`,
    yearPromptNoHouses: "What would you like this year to bring, and what are you ready to leave behind?",
    deeper: "Go deeper: planets, houses and aspects",
    deeperHint: "The full chart, with the degrees, dignities and orbs astrologers use.",
  },
  es: {
    title: "Para empezar",
    chartIntro: "Lo esencial de la carta, en palabras sencillas. Los detalles están más abajo.",
    returnIntro: "Lo esencial del año, en palabras sencillas. Los detalles están más abajo.",
    promptTitle: "Una pregunta para pensar",
    sun: (gist: string, forSelf: boolean) => `En el fondo, quizá ${forSelf ? "te" : "le"} mueva ${gist}.`,
    moon: (need: string, forSelf: boolean) =>
      `Para ${forSelf ? "sentirte" : "sentirse"} bien, quizá ${forSelf ? "necesites" : "necesite"} ${need}.`,
    rising: (style: string, forSelf: boolean) =>
      `Al principio, quizá ${forSelf ? "te muestres" : "se muestre"} con un estilo ${style}.`,
    leanLabel: (element: string) => `Predomina el ${element.toLowerCase()}`,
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
    deeper: "Para profundizar: planetas, casas y aspectos",
    deeperHint: "La carta completa, con los grados, las dignidades y los orbes que usan los astrólogos.",
  },
} satisfies Record<Language, unknown>;

export function chartPrompt(lean: Element | null, language: Language): string {
  return CHART_PROMPTS[language][lean ?? "even"];
}
