import type { Language } from "@/lib/language";

/**
 * Copy for the jump-to bar on long readings (#313). These are the short names on the phone's chips; the list beside
 * a reading on a wide screen shows each section's own heading instead, so only sections without one (the wheel or
 * table) use these there too.
 */
export type JumpSection =
  | "wheel"
  | "table"
  | "glance"
  | "day"
  | "transits"
  | "natal"
  | "planets"
  | "angles"
  | "houses"
  | "aspects"
  | "compare"
  | "highlights"
  | "birthAngles"
  | "natalHouses"
  | "keyContacts"
  | "balance"
  | "themes"
  | "composite";

export const jumpToCopy: Record<Language, { label: string; sections: Record<JumpSection, string> }> = {
  en: {
    label: "On this page",
    sections: {
      wheel: "Wheel",
      table: "Table",
      glance: "At a glance",
      day: "The day",
      transits: "Transits",
      natal: "Birth chart",
      planets: "Planets",
      angles: "Rising sign",
      houses: "Houses",
      aspects: "Aspects",
      compare: "Both wheels",
      highlights: "Highlights",
      birthAngles: "Angles",
      natalHouses: "Houses",
      keyContacts: "Key contacts",
      balance: "Balance",
      themes: "Themes",
      composite: "Composite",
    },
  },
  es: {
    label: "En esta página",
    sections: {
      wheel: "Rueda",
      table: "Tabla",
      glance: "De un vistazo",
      day: "El día",
      transits: "Tránsitos",
      natal: "Carta natal",
      planets: "Planetas",
      angles: "Ascendente",
      houses: "Casas",
      aspects: "Aspectos",
      compare: "Las dos ruedas",
      highlights: "Lo destacado",
      birthAngles: "Ángulos",
      natalHouses: "Casas",
      keyContacts: "Contactos clave",
      balance: "Equilibrio",
      themes: "Temas",
      composite: "Compuesta",
    },
  },
};
