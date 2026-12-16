import { GLOSSARY, type GlossaryTerm } from "@/lib/glossary";
import type { Language } from "@/lib/language";
import type { ReadingPage } from "@/lib/structured-data";
import { translations } from "@/lib/translations";

/**
 * Text, a few words linked to a glossary term, or words that depend on whether the reader is signed in (#328): the
 * server renders the guest's, and a signed-in reader sees theirs once the page knows.
 */
export type AboutSegment = string | { term: GlossaryTerm; text: string } | { guest: string; signedIn: string };

export interface AboutCopy {
  title: string;
  paragraphs: AboutSegment[][];
}

const free = {
  en: {
    guest:
      "It’s free and needs no account. Birth details are used only to calculate the reading, and nothing is saved unless you save it to your journal.",
    // Your own details are kept as soon as you enter them, so "nothing is saved" isn't true when signed in (#328).
    signedIn:
      "It’s free. Birth details are used only to calculate the reading. Your own are kept with your account once you enter them, someone else’s only if you choose to keep them, and readings only when you save them to your journal.",
  },
  es: {
    guest:
      "Es gratis y no hace falta cuenta. Los datos de nacimiento solo se usan para calcular la lectura, y no se guarda nada salvo que lo guardes en tu diario.",
    signedIn:
      "Es gratis. Los datos de nacimiento solo se usan para calcular la lectura. Los tuyos se guardan en tu cuenta al introducirlos, los de otra persona solo si eliges guardarlos, y las lecturas solo si las guardas en tu diario.",
  },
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
          " Each planet stands for an area of life, and each kind of ",
          { term: "aspect", text: "aspect" },
          " has its own tone.",
        ],
        [
          "You’ll see what’s active in the sky today against the birth chart, strongest first, each with a note on what it may stir up, and one question to reflect on for the day. The fast planets come and go within days; the slow ones mark longer seasons.",
        ],
        [
          "A birth time helps but isn’t required: without one, transits to the natal Moon are approximate (",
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
          "You’ll see the Sun, Moon and rising sign, each planet’s sign and ",
          { term: "house", text: "house" },
          ", and the key ",
          { term: "aspect", text: "aspects" },
          " between the planets, drawn on a chart wheel and explained in plain language.",
        ],
        [
          "The birth time sets the ",
          { term: "ascendant", text: "rising sign" },
          " and the houses. Without it, you still see the planets and their aspects, but not the houses or angles, and the Moon is approximate. ",
          free.en,
        ],
      ],
    },
    solarReturn: {
      title: "About the solar return",
      paragraphs: [
        [GLOSSARY["solar return"].en.definition, " ", GLOSSARY["solar return"].en.why],
        [
          "Choose the year and where the birthday is spent, since the chart changes with the place. You’ll see the year at a glance, the planets on its ",
          { term: "angular", text: "angles" },
          ", where they fall in the houses, and how the year’s chart meets the birth chart.",
        ],
        [
          "These need a birth time: without one, the year’s Ascendant, its angular planets and the houses are left out. ",
          free.en,
        ],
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
          "Birth times help but aren’t required: without one, that person’s Moon is approximate and their houses are left out. ",
          { guest: "It’s free and needs no account.", signedIn: "It’s free." },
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
          " Cada planeta representa un área de la vida, y cada tipo de ",
          { term: "aspect", text: "aspecto" },
          " tiene su propio tono.",
        ],
        [
          "Verás qué está activo hoy en el cielo frente a la carta natal, de más a menos intenso, con una nota sobre lo que puede remover cada tránsito y una pregunta del día para reflexionar. Los planetas rápidos van y vienen en días; los lentos marcan temporadas más largas.",
        ],
        [
          "La hora de nacimiento ayuda, pero no es obligatoria: sin ella, los tránsitos a la Luna natal son aproximados (",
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
          "Verás el Sol, la Luna y el Ascendente, el signo y la ",
          { term: "house", text: "casa" },
          " de cada planeta, y los ",
          { term: "aspect", text: "aspectos" },
          " clave entre los planetas, en una rueda y con explicaciones claras.",
        ],
        [
          "La hora de nacimiento fija el ",
          { term: "ascendant", text: "Ascendente" },
          " y las casas. Sin ella, se ven igualmente los planetas y sus aspectos, pero no las casas ni los ángulos, y la Luna es aproximada. ",
          free.es,
        ],
      ],
    },
    solarReturn: {
      title: "Sobre la revolución solar",
      paragraphs: [
        [GLOSSARY["solar return"].es.definition, " ", GLOSSARY["solar return"].es.why],
        [
          "Elige el año y dónde se pasa el cumpleaños, porque la carta cambia con el lugar. Verás el año de un vistazo, los planetas en sus ",
          { term: "angular", text: "ángulos" },
          ", en qué casas caen y cómo se encuentra la carta del año con la carta natal.",
        ],
        [
          "Esto necesita la hora de nacimiento: sin ella, no se muestran el Ascendente del año, sus planetas angulares ni las casas. ",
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
          "Las horas de nacimiento ayudan, pero no son obligatorias: si falta la de una persona, su Luna es aproximada y sus casas no se muestran. ",
          { guest: "Es gratis y no hace falta cuenta.", signedIn: "Es gratis." },
        ],
      ],
    },
  },
};
