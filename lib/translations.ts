import type { HouseSystem, NodeType, Planet, Transit, TransitIntensity, TransitTiming } from "@/types";

import type { Language } from "./language";
import { names } from "./page-copy";
import { generateTransitDescription } from "./transits/interpretations";
import { spanishTransitDescription } from "./transits/spanish";
import { APP_NAME } from "@/lib/brand";
export type { Language } from "./language";

export interface Translations {
  /** Footer link to the tip jar. */
  supportLink: string;
  /** Accessible name of the footer's Instagram icon (#431). */
  instagramLink: string;
  /** While it's checked whether a signed-in reader's own results open, before anything is calculated (#287). */
  opening: string;
  howToRead: {
    title: string;
    intro: string;
    aspects: string;
    orb: string;
    intensity: string;
  };
  terms: {
    toggle: string;
    natal: string;
    orb: string;
  };
  transitCard: {
    label: (transit: Transit) => string;
    description: (transit: Transit) => string;
    natalPlanet: (planet: Planet) => string;
    intensity: Record<TransitIntensity, string>;
    /** "Building", "Fading". */
    motion: Record<TransitTiming["motion"], string>;
    /** When it's exact; `when` is a date ("Dec 18") or, today, a time ("today at 3:40 PM"). */
    exact: (when: string, past: boolean) => string;
    /** When it came closest, for a pass that turns back before exact. */
    closest: (when: string, past: boolean) => string;
    until: (date: string) => string;
    today: (time: string) => string;
    on: (date: string) => string;
    station: (planet: Planet, direction: NonNullable<TransitTiming["station"]>) => string;
    /** Screen-reader text for the ℞ beside a retrograde transiting planet. */
    retrograde: string;
  };
  /** Visually hidden heading above the transit cards. */
  transitList: { title: string };
  chart: {
    openChart: string;
    title: string;
    loading: string;
    error: string;
    retry: string;
    wheelLabel: string;
    wheelLabelNoHouses: string;
    wheelLegend: string;
    wheelLegendNoHouses: string;
    planets: string;
    angles: string;
    ascendant: string;
    midheaven: string;
    houses: string;
    house: string;
    cusp: string;
    aspects: string;
    noAspects: string;
    orbsNote: string;
    retrograde: string;
    houseNote: string;
    fallbackNote: string;
    /** The closed expander that holds the intro (#293). */
    introTitle: string;
    intro: string;
    nodesNote: string;
    /** The wheel / table switch above the chart and the table it shows (#294). */
    layout: {
      label: string;
      wheel: string;
      table: string;
      placements: string;
      planet: string;
      position: string;
      house: string;
      /** Screen-reader text for the ℞ column's heading. */
      motion: string;
      aspectGrid: string;
      aspectGridNote: string;
      /** Where the readings of the placements and aspects are. */
      readingsNote: string;
    };
    settings: {
      title: string;
      hint: string;
      houseSystem: string;
      node: string;
      needsBirthTime: string;
      defaultOption: string;
      /** The house system in the summary line, e.g. "Placidus houses"; {system} is its label. */
      houses: string;
      /** The node in the summary line. */
      nodes: Record<NodeType, string>;
      kept: string;
    };
    houseSystems: Record<HouseSystem, { label: string; description: string }>;
    nodeTypes: Record<NodeType, { label: string; description: string }>;
    /** For someone else's details. */
    other: { title: string; loading: string; intro: string };
  };
}

export const translations: Record<Language, Translations> = {
  en: {
    supportLink: `Support ${APP_NAME}`,
    instagramLink: `${APP_NAME} on Instagram`,
    opening: "Loading…",
    howToRead: {
      title: "What are transits?",
      intro:
        "Each card is a transit: a planet in today’s sky forming an angle to a planet in your birth (natal) chart. Each planet stands for an area of life, and the angle describes how the two interact.",
      aspects: "The angles, called aspects:",
      orb: "The orb is how close the angle is to exact. Smaller orbs are felt more strongly.",
      intensity:
        "The most important come first, marked strong, moderate or mild: slower planets touching the more central parts of the chart, close to exact. Each card says whether it’s building or fading, and when it’s exact. Treat them as cues for what to notice, not as forecasts.",
    },
    terms: {
      toggle: "Glossary for this reading",
      natal: "natal",
      orb: "orb",
    },
    transitCard: {
      label: (transit) => transit.label,
      // Built here rather than read from `transit.description`, so readings saved before a copy change show the current line.
      description: ({ transitPlanet, aspect, natalPlanet }) =>
        generateTransitDescription(transitPlanet, natalPlanet, aspect.type),
      natalPlanet: (planet) => `natal ${planet}`,
      intensity: { strong: "Strong", moderate: "Moderate", mild: "Mild" },
      motion: { applying: "Building", separating: "Fading" },
      exact: (when, past) => `${past ? "was exact" : "exact"} ${when}`,
      closest: (when, past) => `${past ? "came closest" : "comes closest"} ${when}, without quite reaching exact`,
      until: (date) => `Lasts until ${date}`,
      today: (time) => `today at ${time}`,
      on: (date) => `on ${date}`,
      station: (planet, direction) =>
        `${planet} is turning ${direction === "direct" ? "direct" : "retrograde"} about now, so this transit lingers.`,
      retrograde: "retrograde",
    },
    transitList: { title: "Active transits" },
    chart: {
      openChart: "See your full birth chart",
      title: "Your birth chart",
      loading: "Casting your birth chart...",
      other: {
        title: "Birth chart",
        loading: "Casting the birth chart...",
        intro:
          "A birth (natal) chart is a map of the sky at the moment someone was born. Each planet stands for an area of life, its sign for the style it is expressed in, and its house for where in life it tends to show up.",
      },
      error: "We couldn’t calculate your birth chart right now.",
      retry: "Try again",
      wheelLabel: "Chart wheel of your planets, signs, houses and aspects. The same details are listed below.",
      wheelLabelNoHouses: "Chart wheel of your planets, signs and aspects. The same details are listed below.",
      wheelLegend:
        "AC is the Ascendant, MC the Midheaven, ☊ ☋ the North and South Nodes, ℞ a retrograde planet; the small number by each glyph is its degree in its sign, and the inner numbers are the houses.",
      wheelLegendNoHouses:
        "0° Aries is on the left; ☊ ☋ are the North and South Nodes, ℞ a retrograde planet, and the small number by each glyph is its degree in its sign.",
      planets: "Planets and nodes",
      angles: "Rising sign and Midheaven",
      ascendant: "Ascendant (rising sign)",
      midheaven: "Midheaven",
      houses: "Houses",
      house: "house",
      cusp: "starts at",
      aspects: "Aspects between your planets",
      noAspects: "None of your planets form a major aspect within the orbs used here.",
      orbsNote: "Orbs: 10° when the Sun or Moon is involved (7° for sextiles), otherwise 8° (6° for sextiles).",
      retrograde: "retrograde",
      houseNote: "Houses use the {system} system: {description}",
      fallbackNote:
        "{system} houses can’t be calculated this close to the poles, where some degrees of the zodiac never rise or set, so this chart uses Whole Sign houses: each sign is one house, starting with your rising sign.",
      nodesNote:
        "Conjunctions to the {node} lunar node (within 5°) are listed too; a planet on the South Node is opposite the North Node.",
      layout: {
        label: "Chart view",
        wheel: "Wheel",
        table: "Table",
        placements: "Placements",
        planet: "Planet",
        position: "Position",
        house: "House",
        motion: "Retrograde",
        aspectGrid: "Aspect grid",
        aspectGridNote:
          "Each square shows the aspect between the planet in its row and the planet in its column, with its orb in degrees.",
        readingsNote: "What each placement and aspect means is under Go deeper.",
      },
      settings: {
        title: "Chart settings",
        hint: "For readers who already use a particular house system or node. The defaults suit most people.",
        houseSystem: "House system",
        node: "Lunar node",
        needsBirthTime: "Needs a birth time.",
        defaultOption: "(default)",
        houses: "{system} houses",
        nodes: { true: "True node", mean: "Mean node" },
        kept: "Kept for your next charts on this device.",
      },
      houseSystems: {
        placidus: {
          label: "Placidus",
          description:
            "the most common choice in modern Western astrology, dividing the time each degree takes to rise.",
        },
        koch: {
          label: "Koch",
          description: "a time-based system like Placidus, built around your birthplace and the Midheaven.",
        },
        "whole-sign": {
          label: "Whole Sign",
          description: "each sign is one house, starting with your rising sign; the oldest system.",
        },
        equal: {
          label: "Equal",
          description: "twelve 30° houses measured from the exact Ascendant; the Midheaven floats free.",
        },
        porphyry: {
          label: "Porphyry",
          description: "each quarter between the Ascendant and Midheaven is split into three equal parts.",
        },
        regiomontanus: {
          label: "Regiomontanus",
          description: "divides the celestial equator into equal parts and projects them onto the zodiac.",
        },
      },
      nodeTypes: {
        true: { label: "True", description: "the exact node at your birth (default)" },
        mean: { label: "Mean", description: "the averaged node" },
      },
      introTitle: "What is a birth chart?",
      intro:
        "Your birth (natal) chart is a map of the sky at the moment you were born. Each planet stands for an area of life, its sign for the style it is expressed in, and its house for where in life it tends to show up.",
    },
  },
  es: {
    supportLink: `Apoya ${APP_NAME}`,
    instagramLink: `${APP_NAME} en Instagram`,
    opening: "Cargando…",
    howToRead: {
      title: "¿Qué son los tránsitos?",
      intro:
        "Cada tarjeta muestra un tránsito: un planeta en el cielo de hoy forma un ángulo con uno de tu carta natal. Cada planeta representa un área de la vida y el ángulo indica cómo se relacionan.",
      aspects: "Estos ángulos se llaman aspectos:",
      orb: "El orbe indica cuánto le falta al ángulo para ser exacto. Los orbes más pequeños suelen sentirse con más fuerza.",
      intensity:
        "Lo más importante va primero, marcado como fuerte, moderado o leve: planetas más lentos que tocan las partes más centrales de la carta, cerca de ser exactos. Cada tarjeta dice si el tránsito se acerca o se aleja, y cuándo es exacto. Tómalos como pistas para reflexionar, no como pronósticos.",
    },
    terms: { toggle: "Glosario de esta lectura", natal: "natal", orb: "orbe" },
    transitCard: {
      label: ({ transitPlanet, aspect, natalPlanet }) =>
        `${names.es(transitPlanet)} en ${names.es(aspect.type)} con ${names.es(natalPlanet)} natal`,
      description: ({ transitPlanet, aspect, natalPlanet }) =>
        spanishTransitDescription(transitPlanet, aspect.type, natalPlanet),
      natalPlanet: (planet) => `${names.es(planet)} natal`,
      intensity: { strong: names.es("strong"), moderate: names.es("moderate"), mild: names.es("mild") },
      motion: { applying: "Se acerca", separating: "Se aleja" },
      exact: (when, past) => `${past ? "fue exacto" : "exacto"} ${when}`,
      closest: (when, past) => `${past ? "estuvo más cerca" : "estará más cerca"} ${when}, sin llegar a ser exacto`,
      until: (date) => `Dura hasta el ${date}`,
      today: (time) => `hoy a las ${time}`,
      on: (date) => `el ${date}`,
      station: (planet, direction) =>
        `${names.es(planet)} ${direction === "direct" ? "está por retomar su marcha directa" : "está por volverse retrógrado"}, así que este tránsito se prolonga.`,
      retrograde: "retrógrado",
    },
    transitList: { title: "Tránsitos activos" },
    chart: {
      openChart: "Ver mi carta natal completa",
      title: "Tu carta natal",
      loading: "Calculando tu carta natal…",
      other: {
        title: "Carta natal",
        loading: "Calculando la carta natal…",
        intro:
          "Una carta natal es un mapa del cielo en el momento en que nació una persona. Cada planeta representa un área de la vida, su signo indica cómo se expresa y su casa, en qué parte de la vida suele manifestarse.",
      },
      error: "No hemos podido calcular tu carta natal en este momento.",
      retry: "Volver a intentar",
      wheelLabel: "Rueda con tus planetas, signos, casas y aspectos. Debajo se detallan los mismos datos.",
      wheelLabelNoHouses: "Rueda con tus planetas, signos y aspectos. Debajo se detallan los mismos datos.",
      wheelLegend:
        "AC es el Ascendente, MC el Medio Cielo, ☊ ☋ los nodos norte y sur, y ℞ indica un planeta retrógrado. El número pequeño junto a cada símbolo es su grado en el signo, y los números interiores son las casas.",
      wheelLegendNoHouses:
        "A la izquierda está 0° de Aries. ☊ ☋ son los nodos norte y sur, ℞ indica un planeta retrógrado, y el número pequeño junto a cada símbolo es su grado en el signo.",
      planets: "Planetas y nodos",
      angles: "Ascendente y Medio Cielo",
      ascendant: "Ascendente",
      midheaven: "Medio Cielo",
      houses: "Casas",
      house: "casa",
      cusp: "Empieza en",
      aspects: "Aspectos entre tus planetas",
      noAspects: "Ninguno de tus planetas forma un aspecto mayor dentro de los orbes usados aquí.",
      orbsNote:
        "Orbes: 10° si interviene el Sol o la Luna (7° para sextiles); en los demás casos, 8° (6° para sextiles).",
      retrograde: "retrógrado",
      houseNote: "Las casas usan el sistema {system}: {description}",
      fallbackNote:
        "No se pueden calcular casas con el sistema {system} tan cerca de los polos, donde algunos grados del zodíaco nunca salen ni se ponen. Usamos signos enteros: cada signo ocupa una casa, a partir de tu Ascendente.",
      introTitle: "¿Qué es una carta natal?",
      intro:
        "Tu carta natal es un mapa del cielo en el momento en que naciste. Cada planeta representa un área de la vida, su signo indica cómo se expresa y su casa, en qué parte de tu vida suele manifestarse.",
      nodesNote:
        "También se muestran las conjunciones con el nodo lunar {node} (dentro de 5°). Un planeta junto al nodo sur está en oposición al nodo norte.",
      layout: {
        label: "Vista de la carta",
        wheel: "Rueda",
        table: "Tabla",
        placements: "Posiciones",
        planet: "Planeta",
        position: "Posición",
        house: "Casa",
        motion: "Retrógrado",
        aspectGrid: "Cuadrícula de aspectos",
        aspectGridNote:
          "Cada casilla muestra el aspecto entre el planeta de su fila y el de su columna, con su orbe en grados.",
        readingsNote: "Lo que significa cada posición y cada aspecto está en «Para profundizar».",
      },
      settings: {
        title: "Configuración de la carta",
        hint: "Para quienes ya usan un sistema de casas o un nodo en particular. Las opciones predeterminadas sirven para la mayoría de las personas.",
        houseSystem: "Sistema de casas",
        node: "Nodo lunar",
        needsBirthTime: "Requiere una hora de nacimiento.",
        defaultOption: "(predeterminado)",
        houses: "{system}",
        nodes: { true: "Nodo verdadero", mean: "Nodo medio" },
        kept: "Se guardan en este dispositivo para tus próximas cartas.",
      },
      houseSystems: {
        placidus: {
          label: "Placidus",
          description:
            "el más común en la astrología occidental moderna. Divide el tiempo que tarda cada grado en ascender.",
        },
        koch: {
          label: "Koch",
          description:
            "un sistema basado en el tiempo, como Placidus, que toma como referencia tu lugar de nacimiento y el Medio Cielo.",
        },
        "whole-sign": {
          label: "Signos enteros",
          description: "cada signo ocupa una casa, empezando por tu Ascendente. Es el sistema más antiguo.",
        },
        equal: {
          label: "Casas iguales",
          description: "doce casas de 30° a partir del Ascendente exacto, con el Medio Cielo independiente.",
        },
        porphyry: {
          label: "Porfirio",
          description: "divide en tres partes iguales cada cuadrante entre el Ascendente y el Medio Cielo.",
        },
        regiomontanus: {
          label: "Regiomontano",
          description: "divide el ecuador celeste en partes iguales y las proyecta sobre el zodíaco.",
        },
      },
      nodeTypes: {
        true: { label: "Verdadero", description: "la posición exacta del nodo al nacer (opción predeterminada)" },
        mean: { label: "Medio", description: "la posición promedio del nodo" },
      },
    },
  },
};
