import type { Language } from "@/lib/language";
import { PLANET_ROLES, SIGN_STYLES } from "@/lib/glossary";
import { houseTheme, ordinal } from "@/lib/natal/interpretations";
import type { Dignity, DignityKind } from "@/lib/natal/dignity";
import type { Placement } from "@/lib/natal/overview";
import { names } from "@/lib/page-copy";

/**
 * Copy for a placement's line and dignity in the birth chart's list of planets (#204). The line is
 * composed from the planet's role, the sign's style and the house's area of life (lib/glossary.ts,
 * lib/natal/interpretations.ts), so ~34 phrases per language cover every placement. What a dignity is
 * lives in the glossary entry `dignity`.
 */
export const placementCopy = {
  en: {
    /** "Venus in Aries in the 5th house: affection, …, expressed directly and boldly, in the area of creativity, …" */
    line: (planet: string, sign: string, role: string, style: string, house?: { label: string; theme: string }) =>
      `${planet} in ${sign}${house ? ` in the ${house.label} house` : ""}: ${role}, expressed ${style}${house ? `, in the area of ${house.theme}` : ""}.`,
    /** In a solar return (#207): "This year's Venus in Aries in the 5th house: …" */
    yearPlanet: (planet: string) => `This year's ${planet}`,
    dignityLabel: "Dignity",
    dignities: {
      domicile: "Domicile",
      exaltation: "Exaltation",
      detriment: "Detriment",
      fall: "Fall",
    } satisfies Record<DignityKind, string>,
    modern: { domicile: "Modern domicile", detriment: "Modern detriment" },
  },
  es: {
    /** "Venus en Aries en la casa 5.ª: afecto, …, con un estilo directo y audaz, en el área de creatividad, …" */
    line: (planet: string, sign: string, role: string, style: string, house?: { label: string; theme: string }) =>
      `${planet} en ${sign}${house ? ` en la casa ${house.label}` : ""}: ${role}, con un estilo ${style}${house ? `, en el área de ${house.theme}` : ""}.`,
    /** "Venus del año en Aries en la casa 5.ª: …" */
    yearPlanet: (planet: string) => `${planet} del año`,
    dignityLabel: "Dignidad",
    dignities: {
      domicile: "Domicilio",
      exaltation: "Exaltación",
      detriment: "Exilio",
      fall: "Caída",
    } satisfies Record<DignityKind, string>,
    modern: { domicile: "Domicilio moderno", detriment: "Exilio moderno" },
  },
};

/**
 * One line for a placement: planet, sign and, with a birth time, house. `forSelf` false words the
 * house's area of life for someone else's chart (no "you"/tú); `year` frames it as a solar return's
 * (#207). Written so the synastry overlays can reuse it too.
 */
export function placementLine(
  { planet, sign, house }: Placement,
  language: Language,
  forSelf = true,
  year = false
): string {
  const name = names[language];
  const copy = placementCopy[language];
  return copy.line(
    year ? copy.yearPlanet(name(planet)) : name(planet),
    name(sign),
    PLANET_ROLES[planet][language],
    SIGN_STYLES[sign][language],
    house === undefined ? undefined : { label: ordinal(house, language), theme: houseTheme(house, language, forSelf) }
  );
}

/** The tag for a dignity, e.g. "Domicile", or "Modern domicile" for Pluto in Scorpio. */
export function dignityLabel({ kind, modern }: Dignity, language: Language): string {
  const copy = placementCopy[language];
  return (modern && (kind === "domicile" || kind === "detriment") && copy.modern[kind]) || copy.dignities[kind];
}
