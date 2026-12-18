import type { Language } from "@/lib/language";

/**
 * Copy for Transits' "Your energy for the day", once "The day at a glance" (#290; lib/transits/glance.ts picks what it says). Planet names come in
 * already translated; what a planet stands for comes from PLANET_ROLES in lib/glossary.ts. "The day" rather than
 * "today", as a saved reading in the journal shows it too. Tendencies, never verdicts.
 */

/** "The Sun", "Saturn"; "El Sol", "La Luna", "Saturno". */
const the = (planet: string, language: Language) => {
  if (language === "en") return planet === "Sun" || planet === "Moon" ? `The ${planet}` : planet;
  return planet === "Sol" ? "El Sol" : planet === "Luna" ? "La Luna" : planet;
};

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const transitGlanceCopy = {
  en: {
    /** Named for whose reading it is (#362); "the day", not "today", since saved readings show it too. */
    title: (self: boolean) => (self ? "Your energy for the day" : "The day’s energy"),
    intro: "What stands out across the day’s transits.",
    weight: "Where the weight falls",
    /** "Saturn is in 2 of the day's transits, bringing structure, commitment and responsibility." */
    lead: (planet: string, roles: string, count: string, n: number) =>
      n === 1
        ? `${the(planet, "en")} has the day’s strongest transit, bringing ${roles}.`
        : `${the(planet, "en")} is in ${count} of the day’s transits, bringing ${roles}.`,
    /** "Your natal Sun is touched by 3 transits, so identity, vitality and purpose may be in focus." */
    focus: (planet: string, roles: string, count: string, forSelf: boolean) =>
      `${forSelf ? "Your" : "This person’s"} natal ${planet} is touched by ${count} transits, so ${roles} may be in focus.`,
    tones: "Easy or tense",
    mostly: {
      easy: "Mostly easy: more angles that flow than ones that rub.",
      tense: "Mostly tense: more angles that rub than ones that flow, which can show what needs adjusting.",
      even: "An even mix of angles that flow and angles that rub.",
    },
    easy: (count: string, n: number) => `${count} easy (${plural(n, "a trine or sextile", "trines and sextiles")})`,
    tense: (count: string, n: number) =>
      `${count} tense (${plural(n, "a square or opposition", "squares and oppositions")})`,
    meeting: (count: string, n: number) => `${count} ${plural(n, "conjunction", "conjunctions")}`,
    motion: "Building and fading",
    building: (count: string) => `${count} building, getting closer to exact`,
    fading: (count: string) => `${count} fading, moving away from exact`,
    /** "Next to peak: Mars square natal Moon, on Dec 18." */
    next: (label: string, when: string) => `Next to peak: ${label}, ${when}.`,
    pace: "Slow and quick",
    slow: (count: string, n: number) =>
      `${count} slow ${plural(n, "transit", "transits")} (Jupiter and beyond): themes for weeks or longer`,
    quick: (count: string, n: number) =>
      `${count} quick ${plural(n, "one", "ones")} (the Moon to Mars), which ${plural(n, "comes and goes", "come and go")} within hours to a few weeks`,
    /** "Moving retrograde: Mercury and Saturn, so their transits may linger or come back." */
    retrogradeLabel: "Moving retrograde",
    retrograde: (list: string, n: number) =>
      `: ${list}, so ${plural(n, "its transits", "their transits")} may linger or come back.`,
  },
  es: {
    title: (self: boolean) => (self ? "Tu energía del día" : "La energía del día"),
    intro: "Lo que destaca entre los tránsitos del día.",
    weight: "Dónde recae el peso",
    lead: (planet: string, roles: string, count: string, n: number) =>
      n === 1
        ? `${the(planet, "es")} tiene el tránsito más fuerte del día, con ${roles}.`
        : `${the(planet, "es")} aparece en ${count} de los tránsitos del día, con ${roles}.`,
    focus: (planet: string, roles: string, count: string, forSelf: boolean) =>
      `${forSelf ? "Tu" : planet === "Luna" ? "La" : "El"} ${planet} natal${forSelf ? "" : " de esta persona"} recibe ${count} tránsitos, así que el foco puede estar en ${roles}.`,
    tones: "Fluido o tenso",
    mostly: {
      easy: "Sobre todo fluido: más ángulos que fluyen que ángulos que rozan.",
      tense:
        "Sobre todo tenso: más ángulos que rozan que ángulos que fluyen, y eso puede mostrar qué necesita un ajuste.",
      even: "Una mezcla pareja de ángulos que fluyen y ángulos que rozan.",
    },
    easy: (count: string, n: number) =>
      `${count} ${plural(n, "fluido (un trígono o un sextil)", "fluidos (trígonos y sextiles)")}`,
    tense: (count: string, n: number) =>
      `${count} ${plural(n, "tenso (una cuadratura o una oposición)", "tensos (cuadraturas y oposiciones)")}`,
    meeting: (count: string, n: number) => `${count} ${plural(n, "conjunción", "conjunciones")}`,
    motion: "Se acercan y se alejan",
    building: (count: string, n: number) =>
      `${count} ${plural(n, "se acerca a ser exacto", "se acercan a ser exactos")}`,
    fading: (count: string, n: number) => `${count} ${plural(n, "se aleja de ser exacto", "se alejan de ser exactos")}`,
    next: (label: string, when: string) => `El próximo en ser exacto: ${label}, ${when}.`,
    pace: "Lentos y rápidos",
    slow: (count: string, n: number) =>
      `${count} ${plural(n, "tránsito lento", "tránsitos lentos")} (de Júpiter en adelante): temas de semanas o más`,
    quick: (count: string, n: number) =>
      `${count} ${plural(n, "rápido", "rápidos")} (de la Luna a Marte), que ${plural(n, "va y viene", "van y vienen")} en horas o pocas semanas`,
    retrogradeLabel: "En movimiento retrógrado",
    retrograde: (list: string) => `: ${list}, así que sus tránsitos pueden prolongarse o repetirse.`,
  },
} satisfies Record<Language, unknown>;
