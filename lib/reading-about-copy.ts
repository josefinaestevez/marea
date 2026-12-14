import { GLOSSARY, type GlossaryTerm } from "@/lib/glossary";
import type { Language } from "@/lib/language";
import type { ReadingPage } from "@/lib/structured-data";
import { translations } from "@/lib/translations";

/** Text, or a few words linked to a glossary term. */
export type AboutSegment = string | { term: GlossaryTerm; text: string };

export interface AboutCopy {
  title: string;
  paragraphs: AboutSegment[][];
}

const free = {
  en: "It’s free and needs no account. Your birth details are used only to calculate the reading, and nothing is saved unless you save it to your journal.",
  es: "Es gratis y no necesitas cuenta. Tus datos de nacimiento solo se usan para calcular la lectura, y no se guarda nada salvo que lo guardes en tu diario.",
};

/**
 * The short section under each reading's form (#249): what the reading is, what it shows, whether it needs a birth
 * time, and that it's free and private. Server-rendered with the form, so the page says what it is before it's used.
 * Definitions come from the glossary (lib/glossary.ts) or the chart's own intro, not restated here.
 */
export const readingAboutCopy: Record<Language, Record<ReadingPage, AboutCopy>> = {
  en: {
    transits: {
      title: "About transits",
      paragraphs: [
        [
          GLOSSARY.transit.en.definition,
          " Each planet stands for an area of life, and the angle between the two, called an ",
          { term: "aspect", text: "aspect" },
          ", describes how they interact.",
        ],
        [
          "You’ll see what’s active in your sky today, strongest first, each with a note on what it may stir up, and a question to reflect on. The fast planets come and go within days; the slow ones mark longer seasons.",
        ],
        [
          "A birth time helps but isn’t required: without one, transits to your Moon are approximate (",
          { term: "birth time accuracy", text: "why the time matters" },
          "). ",
          free.en,
        ],
      ],
    },
    chart: {
      title: "About the birth chart",
      paragraphs: [
        [translations.en.chart.other.intro],
        [
          "You’ll see your Sun, Moon and rising sign, each planet’s sign and ",
          { term: "house", text: "house" },
          ", and the key ",
          { term: "aspect", text: "aspects" },
          " between your planets, drawn on a chart wheel and explained in plain language.",
        ],
        [
          "Your birth time sets the ",
          { term: "ascendant", text: "rising sign" },
          " and the houses. Without it, you still see your planets and their aspects, but not the houses or angles, and the Moon is approximate. ",
          free.en,
        ],
      ],
    },
    solarReturn: {
      title: "About the solar return",
      paragraphs: [
        [GLOSSARY["solar return"].en.definition, " ", GLOSSARY["solar return"].en.why],
        [
          "Choose the year and where you’ll spend your birthday, since the chart changes with the place. You’ll see the year at a glance, the planets on its ",
          { term: "angular", text: "angles" },
          ", where they fall in the houses, and how the year’s chart meets your birth chart.",
        ],
        ["A birth time makes the houses and angles reliable; without one, they may be well off. ", free.en],
      ],
    },
    synastry: {
      title: "About synastry",
      paragraphs: [
        [
          "You’ll see both charts on one ",
          { term: "bi-wheel", text: "wheel" },
          ", the key contacts between them, the aspects grouped by theme, each person’s planets in the other’s houses, and the ",
          { term: "composite", text: "composite chart" },
          " of the relationship itself. It works for any two people: partners, friends or family.",
        ],
        [
          "Birth times help but aren’t required: without one, that person’s Moon is approximate and their houses are left out. It’s free and needs no account.",
        ],
      ],
    },
  },
  es: {
    transits: {
      title: "Sobre los tránsitos",
      paragraphs: [
        [
          GLOSSARY.transit.es.definition,
          " Cada planeta representa un área de la vida, y el ángulo entre los dos, llamado ",
          { term: "aspect", text: "aspecto" },
          ", describe cómo se relacionan.",
        ],
        [
          "Verás qué está activo hoy en tu cielo, de más a menos intenso, con una nota sobre lo que puede remover cada tránsito y una pregunta para reflexionar. Los planetas rápidos van y vienen en días; los lentos marcan temporadas más largas.",
        ],
        [
          "La hora de nacimiento ayuda, pero no es obligatoria: sin ella, los tránsitos a tu Luna son aproximados (",
          { term: "birth time accuracy", text: "por qué importa la hora" },
          "). ",
          free.es,
        ],
      ],
    },
    chart: {
      title: "Sobre la carta natal",
      paragraphs: [
        [translations.es.chart.other.intro],
        [
          "Verás tu Sol, tu Luna y tu Ascendente, el signo y la ",
          { term: "house", text: "casa" },
          " de cada planeta, y los ",
          { term: "aspect", text: "aspectos" },
          " clave entre tus planetas, en una rueda y con explicaciones claras.",
        ],
        [
          "Tu hora de nacimiento fija el ",
          { term: "ascendant", text: "Ascendente" },
          " y las casas. Sin ella, verás igualmente tus planetas y sus aspectos, pero no las casas ni los ángulos, y la Luna será aproximada. ",
          free.es,
        ],
      ],
    },
    solarReturn: {
      title: "Sobre la revolución solar",
      paragraphs: [
        [GLOSSARY["solar return"].es.definition, " ", GLOSSARY["solar return"].es.why],
        [
          "Elige el año y dónde pasarás tu cumpleaños, porque la carta cambia con el lugar. Verás el año de un vistazo, los planetas en sus ",
          { term: "angular", text: "ángulos" },
          ", en qué casas caen y cómo se encuentra la carta del año con tu carta natal.",
        ],
        [
          "Con la hora de nacimiento, las casas y los ángulos son fiables; sin ella, pueden desviarse bastante. ",
          free.es,
        ],
      ],
    },
    synastry: {
      title: "Sobre la sinastría",
      paragraphs: [
        [
          "Verás las dos cartas en una misma ",
          { term: "bi-wheel", text: "rueda" },
          ", los contactos clave entre ellas, los aspectos agrupados por tema, los planetas de cada persona en las casas de la otra y la ",
          { term: "composite", text: "carta compuesta" },
          " de la relación. Sirve para cualquier par de personas: pareja, amistades o familia.",
        ],
        [
          "Las horas de nacimiento ayudan, pero no son obligatorias: sin ella, la Luna de esa persona es aproximada y sus casas no se muestran. Es gratis y no necesitas cuenta.",
        ],
      ],
    },
  },
};
