import { GLOSSARY } from "@/lib/glossary";
import type { Language } from "@/lib/language";
import { KEY_ASPECTS, type AspectPattern, type PatternShared } from "@/lib/natal/aspect-patterns";
import type { Element, Modality } from "@/lib/natal/balance";
import { names } from "@/lib/page-copy";
import type { Planet } from "@/types";

/**
 * Copy for the birth chart's key aspects and aspect patterns (#205), also shown for a solar return's own
 * chart. No "you", so it reads the same for the reader's chart and someone else's. What each pattern is
 * lives in the glossary; the lines here name the planets and what they share.
 */

const join = (items: string[], and: string) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "the Sun", "Mars"; "el Sol", "Marte". */
const planet: Record<Language, (planet: Planet) => string> = {
  en: (p) => (p === "Sun" || p === "Moon" ? `the ${p}` : p),
  es: (p) => (p === "Sun" ? "el Sol" : p === "Moon" ? "la Luna" : names.es(p)),
};

const ELEMENT: Record<Language, Record<Element, string>> = {
  en: { fire: "fire signs", earth: "earth signs", air: "air signs", water: "water signs" },
  es: { fire: "signos de fuego", earth: "signos de tierra", air: "signos de aire", water: "signos de agua" },
};

const MODALITY: Record<Language, Record<Modality, string>> = {
  en: { cardinal: "cardinal signs", fixed: "fixed signs", mutable: "mutable signs" },
  es: { cardinal: "signos cardinales", fixed: "signos fijos", mutable: "signos mutables" },
};

/** " in water signs", " in Gemini"; empty when the planets share nothing. */
function where(shared: PatternShared | undefined, language: Language): string {
  if (!shared) return "";
  const place =
    shared.kind === "sign"
      ? names[language](shared.sign)
      : shared.kind === "element"
        ? ELEMENT[language][shared.element]
        : MODALITY[language][shared.modality];
  return ` ${language === "en" ? "in" : "en"} ${place}`;
}

/** The pattern's line, naming its planets and what they share. */
function line(pattern: AspectPattern, language: Language): string {
  const p = planet[language];
  const shared = where(pattern.shared, language);
  const en = language === "en";
  switch (pattern.type) {
    case "T-square": {
      const [a, b] = pattern.opposition.map(p);
      const apex = p(pattern.apex);
      return en
        ? `${capitalize(a)} and ${b} oppose each other and both square ${apex}${shared && `, all${shared}`}. ${capitalize(apex)} is the focal point, where the pull between the other two tends to look for an outlet.`
        : `${capitalize(a)} y ${b} están en oposición y ambos en cuadratura con ${apex}${shared && `, todos${shared}`}. ${capitalize(apex)} es el punto focal, donde la tensión entre los otros dos suele buscar una salida.`;
    }
    case "grand trine": {
      const list = join(pattern.planets.map(p), en ? "and" : "y");
      return en
        ? `${capitalize(list)} trine one another${shared}: a closed loop of ease, a natural gift that can also be taken for granted.`
        : `${capitalize(list)} forman trígonos entre sí${shared}: un circuito cerrado de facilidad, un don natural que también puede darse por sentado.`;
    }
    case "grand cross": {
      const [[a, b], [c, d]] = pattern.oppositions.map((pair) => pair.map(p));
      return en
        ? `${capitalize(a)} opposes ${b} and ${c} opposes ${d}, and each squares the other pair${shared && `, all${shared}`}: four pulls that keep one another in check, demanding but steady.`
        : `${capitalize(a)} está en oposición con ${b} y ${c} con ${d}, y cada uno en cuadratura con la otra pareja${shared && `, todos${shared}`}: cuatro fuerzas que se contienen entre sí, exigentes pero estables.`;
    }
    case "stellium": {
      const list = join(pattern.planets.map(p), en ? "and" : "y");
      return en
        ? `${capitalize(list)} meet${shared}, so their themes work as one concentrated group rather than apart.`
        : `${capitalize(list)} se reúnen${shared}, de modo que sus temas funcionan como un solo grupo concentrado.`;
    }
  }
}

export const aspectPatternsCopy = {
  en: {
    keyTitle: "Key aspects",
    keyNote: `At most the ${KEY_ASPECTS} strongest, weighing the planets involved, the kind of aspect and how close to exact it is. Aspects among Uranus, Neptune and Pluto are left out: a whole generation shares them.`,
    patternsTitle: "Aspect patterns",
    allTitle: "All aspects",
    /** The pattern's name, as the glossary gives it. */
    name: (pattern: AspectPattern) => GLOSSARY[pattern.type].en.name,
    line: (pattern: AspectPattern) => line(pattern, "en"),
  },
  es: {
    keyTitle: "Aspectos clave",
    keyNote: `Como mucho los ${KEY_ASPECTS} más fuertes, según los planetas implicados, el tipo de aspecto y lo cerca que está de ser exacto. Se dejan fuera los aspectos entre Urano, Neptuno y Plutón: los comparte toda una generación.`,
    patternsTitle: "Patrones de aspectos",
    allTitle: "Todos los aspectos",
    name: (pattern: AspectPattern) => GLOSSARY[pattern.type].es.name,
    line: (pattern: AspectPattern) => line(pattern, "es"),
  },
} as const satisfies Record<Language, unknown>;
