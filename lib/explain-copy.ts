import type { Language } from "@/lib/language";
import { ordinal } from "@/lib/natal/interpretations";
import type { AspectType, Planet } from "@/types";

import { APP_NAME } from "@/lib/brand";
/**
 * Static "What this means" framing for each section of a reading (#23), in English and Spanish. What a
 * term means comes from lib/glossary.ts (the single source), passed in by lib/explain.ts as points or
 * values; this module only says what each section shows and how its parts fit together.
 *
 * Texts use `[shown text](glossary term)` for glossary links (parsed by lib/explain.ts). Values
 * passed in (`v`) are already marked up. `self` says whose details these are: the reader's own
 * ("you", tú) or someone else's (neutral), as in lib/readings/wording.ts.
 */

/** The three parts every explanation has, plus optional points (one per term) shown under "how". */
export interface ExplanationText {
  what: string;
  how: string;
  points?: string[];
  why: string;
}

export interface TransitVars {
  /** The moving planet, linked, with an article where the language needs one ("the Sun", "Mars"). */
  theTransit: string;
  theNatal: string;
  /** The natal planet's name, without an article or link (the link is on `theNatal`). */
  natal: string;
  /** The aspect with its article: "a [square](square)", "una [cuadratura](square)". */
  anAspect: string;
  orb: string;
  intensity: string;
  /** The glossary's why for transits, worded for whose details these are. */
  transitWhy: string;
  /** Whether the card places the transit in a birth house (a birth time is known). */
  hasHouse: boolean;
  points: string[];
}

export interface PlanetsVars {
  /** Whether the planets have houses (a birth time was given). */
  hasHouses: boolean;
  /** A solar return's planets (#347): where they were when the Sun came back, read for the year. */
  year: boolean;
  points: string[];
}

export interface AngleVars {
  ascendant: string;
  midheaven: string;
  points: string[];
}

export interface HouseVars {
  system: string;
  houseWhy: string;
}

const en = {
  toggle: "What this means",
  /** The toggle for a list explained as a whole, such as the planets (#306). */
  readList: "How to read this list",
  what: "What it is",
  how: "How to read it",
  why: "Why it matters",
  /** The wheel's toggle, a question like the reading intros' (#293). */
  wheelToggle: "What is a chart wheel?",
  roles: {
    today: "today",
    natal: "natal",
    aspect: "the aspect",
    planet: "the planet",
    sign: "the sign",
    house: "the house",
  },
  /** "the [Sun](Sun)", "[Mars](Mars)": the Sun and Moon take an article. */
  thePlanet: (planet: Planet, linked: string) => (planet === "Sun" || planet === "Moon" ? `the ${linked}` : linked),
  /** "a [square](square)", "an [opposition](opposition)". */
  anAspect: (aspect: AspectType, linked: string) => `${aspect === "opposition" ? "an" : "a"} ${linked}`,
  /** A house's name in running text, from its ordinal: "7th house". */
  houseName: (house: number) => `${ordinal(house, "en")} house`,
  orbPoint: (orb: string) => `Orb (${orb}°)`,
  rising: (sign: string) => `${sign} rising`,
  midheavenIn: (sign: string) => `Midheaven in ${sign}`,
  /** `moon` and `birthTime` are the glossary's texts on the Moon's speed and on a missing birth time. */
  approximate: (moon: string, birthTime: string) =>
    `Marked ≈: this involves the [natal](natal) [Moon](Moon), so it’s approximate. ${moon} ${birthTime} See [birth time accuracy](birth time accuracy).`,

  transit: (v: TransitVars, self: boolean): ExplanationText => ({
    what: `This card is a [transit](transit): ${v.theTransit} in today’s sky forms ${v.anAspect} with the spot where ${v.theNatal} was when ${self ? "you were" : "this person was"} born, ${self ? "your" : "their"} [natal](natal) ${v.natal}.`,
    how: `Read it as two parts of life meeting: the moving planet is what’s active today, and the natal planet is the part of ${self ? "you" : "this person"} it touches. The aspect says how they meet${v.hasHouse ? `, and the [house](house) the moving planet is passing through in ${self ? "your" : "this person’s"} birth chart says where in life it’s likely to show up` : ""}. The [orb](orb) is ${v.orb}°, and ${APP_NAME} rates it ${v.intensity}.`,
    points: v.points,
    why: `${v.transitWhy} Take this as a cue for what to notice, not as a forecast.`,
  }),

  natalPositions: (self: boolean, hasTransits: boolean): ExplanationText => ({
    what: self
      ? `These are your [natal](natal) positions: the sign each planet was in when you were born. They never change${hasTransits ? ", and every transit card above is measured against them" : ""}.`
      : `These are the [natal](natal) positions for these birth details: the sign each planet was in at birth. They never change${hasTransits ? ", and every transit card above is measured against them" : ""}.`,
    how: "Each row is a planet, its sign and its degree within that sign, from 0° to 29°. The planet is the part of life it stands for, and the sign the style it’s expressed in, shaped by the sign’s [element](elements) and [modality](modalities). Each planet and sign has its own entry in the glossary.",
    why: self
      ? "This is the fixed half of every transit: knowing where your planets sit shows why today’s sky touches some parts of your life and not others. The full birth chart adds houses and aspects."
      : "This is the fixed half of every transit: knowing where these planets sit shows why today’s sky touches some areas of life and not others. The full birth chart adds houses and aspects.",
  }),

  wheel: (hasHouses: boolean, self: boolean): ExplanationText => ({
    what: `The wheel is a map of the sky at the moment ${self ? "you were born, seen from your birthplace" : "this person was born, seen from their birthplace"}. The outer ring holds the twelve zodiac signs, the symbols inside are the planets and [lunar nodes](lunar nodes), and the lines across the middle are [aspects](aspect) between planets.${
      hasHouses
        ? " The inner numbers are the twelve [houses](house), and AC and MC mark the [Ascendant](ascendant) and the [Midheaven](midheaven)."
        : " Without houses, the wheel shows only the signs, planets and aspects."
    }`,
    how: `${
      hasHouses
        ? "The horizontal line is the horizon: the Ascendant, on the left, is where the sky met the eastern horizon, planets above the line were above the horizon and planets below it were below. The houses count counter-clockwise from the Ascendant."
        : "The signs run counter-clockwise, with 0° [Aries](Aries) on the left. Planets close together were close in the sky, and the colored lines join planets that form an aspect."
    } You don’t need to read it all at once: the lists below give the same details in words.`,
    why: `It’s ${self ? "your" : "the"} whole chart at a glance: clusters of planets show where energy gathers, and the lines show which parts of ${self ? "you" : "the chart"} talk to each other.`,
  }),

  planets: (v: PlanetsVars, self: boolean): ExplanationText => ({
    what: `${
      v.year
        ? `Each row shows where a planet was at the moment of ${self ? "your" : "this"} solar return: its sign and degree${v.hasHouses ? ", and its house in the year’s chart" : ""}. The line under it puts them into one sentence for the year.`
        : `Each row shows where a planet was when ${self ? "you were" : "this person was"} born: its sign and degree${v.hasHouses ? ", and its house" : ""}. The line under it puts them into one sentence.`
    } The last two rows are the [lunar nodes](lunar nodes): points, not planets, always exactly opposite each other.`,
    how: `Read each row in layers: the planet says what part of life is involved, the sign how it’s expressed${v.hasHouses ? ", and the house where in life it tends to show up" : ""}. Each planet and sign has its own entry in the glossary. A planet close to either node is listed among the aspects as a [conjunction](conjunction).`,
    points: v.points,
    why: v.year
      ? `Together, planet, sign${v.hasHouses ? " and house" : ""} make one sentence about the year ahead: a tendency for these twelve months, not a forecast.`
      : `Together, planet, sign${v.hasHouses ? " and house" : ""} make one sentence about ${self ? "you" : "this person"}: a tendency to explore, not a rule about who ${self ? "you must" : "they must"} be.`,
  }),

  angles: (v: AngleVars, self: boolean): ExplanationText => ({
    what: `These are ${self ? "your" : "this"} chart’s two main angles: the [Ascendant](ascendant), or rising sign, in ${v.ascendant}, and the [Midheaven](midheaven) in ${v.midheaven}.`,
    how: "Each angle has a meaning of its own, and the sign it falls in colors it:",
    points: v.points,
    why: `They’re the most time-sensitive part of the chart, so they’re what sets ${self ? "your" : "this"} chart apart from others born the same day, and they need an accurate [birth time](birth time accuracy).`,
  }),

  houses: (v: HouseVars, self: boolean): ExplanationText => ({
    what: `This table lists the twelve [houses](house) of ${self ? "your" : "this"} chart, from the [1st](house-1) to the [12th](house-12). Each row shows a house, the sign and degree where it starts (its cusp) and its area of life.`,
    how: `${v.houseWhy} The sign on a cusp adds its style to that area, and a house without planets isn’t empty of meaning, just less in focus. This chart uses ${v.system} houses; see [house systems](house systems) for the others.`,
    why: `Houses turn the chart from “what kind of energy” into “where in ${self ? "your" : "this person’s"} life”. They depend on an accurate [birth time](birth time accuracy).`,
  }),

  aspects: (count: number, points: string[], self: boolean): ExplanationText => ({
    what: `Each row is an [aspect](aspect) in ${self ? "your" : "this"} chart: two planets and the angle between them.${count === 0 ? " None fall within the allowed orbs in this chart, which is rare but nothing to worry about." : ""}`,
    how: "Read each one as a conversation between two parts of life: the planets say which, the aspect says how.",
    points,
    why: "Aspects are where a chart comes alive: they connect its separate parts into one picture, showing which work together easily and which pull against each other.",
  }),
};

type ExplainCopy = typeof en;

const es: ExplainCopy = {
  toggle: "Qué significa esto",
  readList: "Cómo leer esta lista",
  what: "Qué es",
  how: "Cómo leerlo",
  why: "Por qué importa",
  wheelToggle: "¿Qué es la rueda de la carta?",
  roles: {
    today: "hoy",
    natal: "natal",
    aspect: "el aspecto",
    planet: "el planeta",
    sign: "el signo",
    house: "la casa",
  },
  thePlanet: (planet, linked) => (planet === "Sun" ? `el ${linked}` : planet === "Moon" ? `la ${linked}` : linked),
  anAspect: (aspect, linked) => `${aspect === "trine" || aspect === "sextile" ? "un" : "una"} ${linked}`,
  houseName: (house) => `casa ${house}`,
  orbPoint: (orb) => `Orbe (${orb}°)`,
  rising: (sign) => `Ascendente en ${sign}`,
  midheavenIn: (sign) => `Medio Cielo en ${sign}`,
  approximate: (moon, birthTime) =>
    `Marcado con ≈: involucra la [Luna](Moon) [natal](natal), así que es aproximado. ${moon} ${birthTime} Más información en [precisión de la hora de nacimiento](birth time accuracy).`,

  transit: (v, self) => ({
    what: `Esta tarjeta muestra un [tránsito](transit): ${v.theTransit} en el cielo de hoy forma ${v.anAspect} con el punto donde estaba ${v.theNatal} cuando ${self ? "naciste, es decir, tu" : "nació esta persona, es decir, su"} ${v.natal} [natal](natal).`,
    how: `Léelo como dos áreas de la vida que se encuentran: el planeta en movimiento es lo que se activa hoy, y el planeta natal, la parte ${self ? "de ti" : "de esta persona"} que recibe el contacto. El aspecto indica cómo se encuentran${v.hasHouse ? `, y la [casa](house) de ${self ? "tu" : "su"} carta natal por la que pasa el planeta en movimiento, en qué área de la vida es más probable que se note` : ""}. El [orbe](orb) es de ${v.orb}°, y ${APP_NAME} lo considera ${v.intensity}.`,
    points: v.points,
    why: `${v.transitWhy} Tómalo como una pista de qué observar, no como un pronóstico.`,
  }),

  natalPositions: (self, hasTransits) => ({
    what: self
      ? `Estas son tus posiciones [natales](natal): el signo en el que estaba cada planeta cuando naciste. No cambian nunca${hasTransits ? ", y cada tarjeta de tránsito de arriba se mide en relación con ellas" : ""}.`
      : `Estas son las posiciones [natales](natal) de estos datos de nacimiento: el signo en el que estaba cada planeta al nacer. No cambian nunca${hasTransits ? ", y cada tarjeta de tránsito de arriba se mide en relación con ellas" : ""}.`,
    how: "Cada fila muestra un planeta, su signo y su grado dentro de ese signo, de 0° a 29°. El planeta es el área de la vida que representa y el signo, el estilo con que se expresa, marcado por su [elemento](elements) y su [modalidad](modalities). Cada planeta y cada signo tiene su propia entrada en el glosario.",
    why: self
      ? "Es la mitad fija de cada tránsito: saber dónde están tus planetas ayuda a ver por qué el cielo de hoy toca algunas áreas de tu vida y no otras. La carta natal completa suma las casas y los aspectos."
      : "Es la mitad fija de cada tránsito: saber dónde están estos planetas ayuda a ver por qué el cielo de hoy toca algunas áreas de la vida y no otras. La carta natal completa suma las casas y los aspectos.",
  }),

  wheel: (hasHouses, self) => ({
    what: `La rueda es un mapa del cielo en el momento en que ${self ? "naciste, visto desde tu lugar de nacimiento" : "nació esta persona, visto desde su lugar de nacimiento"}. El anillo exterior contiene los doce signos del zodíaco, los símbolos del interior son los planetas y los [nodos lunares](lunar nodes), y las líneas que cruzan el centro son los [aspectos](aspect) entre planetas.${
      hasHouses
        ? " Los números interiores son las doce [casas](house), y AC y MC marcan el [Ascendente](ascendant) y el [Medio Cielo](midheaven)."
        : " Sin casas, la rueda muestra solo los signos, los planetas y los aspectos."
    }`,
    how: `${
      hasHouses
        ? "La línea horizontal es el horizonte: el Ascendente, a la izquierda, es el punto del horizonte oriental; los planetas por encima de la línea estaban sobre el horizonte y los de abajo, por debajo. Las casas se cuentan en sentido antihorario desde el Ascendente."
        : "Los signos avanzan en sentido antihorario, con 0° de [Aries](Aries) a la izquierda. Los planetas cercanos entre sí estaban cerca en el cielo, y las líneas de colores unen los planetas que forman un aspecto."
    } No hace falta leerla toda de una vez: las listas de abajo dan los mismos datos en palabras.`,
    why: `Es ${self ? "toda tu carta" : "toda la carta"} de un vistazo: los grupos de planetas muestran dónde se concentra la energía y las líneas, qué partes ${self ? "de ti" : "de la carta"} dialogan entre sí.`,
  }),

  planets: (v, self) => ({
    what: `${
      v.year
        ? `Cada fila muestra dónde estaba un planeta en el momento de ${self ? "tu" : "esta"} revolución solar: su signo y su grado${v.hasHouses ? ", y su casa en la carta del año" : ""}. La línea de debajo lo reúne en una sola frase sobre el año.`
        : `Cada fila muestra dónde estaba un planeta cuando ${self ? "naciste" : "nació esta persona"}: su signo y su grado${v.hasHouses ? ", y su casa" : ""}. La línea de debajo lo reúne en una sola frase.`
    } Las dos últimas filas son los [nodos lunares](lunar nodes): puntos, no planetas, siempre exactamente opuestos.`,
    how: `Léela por capas: el planeta indica qué área de la vida entra en juego; el signo, cómo se expresa${v.hasHouses ? "; y la casa, en qué ámbito de la vida suele aparecer" : ""}. Cada planeta y cada signo tiene su propia entrada en el glosario. Un planeta cerca de cualquiera de los nodos aparece entre los aspectos como [conjunción](conjunction).`,
    points: v.points,
    why: v.year
      ? `Juntos, el planeta${v.hasHouses ? ", el signo y la casa" : " y el signo"} forman una frase sobre el año que empieza: una tendencia para estos doce meses, no un pronóstico.`
      : `Juntos, el planeta${v.hasHouses ? ", el signo y la casa" : " y el signo"} forman una frase sobre ${self ? "ti" : "esta persona"}: una tendencia para explorar, no una regla sobre quién ${self ? "tienes" : "tiene"} que ser.`,
  }),

  angles: (v, self) => ({
    what: `Son los dos ángulos principales de ${self ? "tu" : "esta"} carta: el [Ascendente](ascendant), o signo ascendente, en ${v.ascendant}, y el [Medio Cielo](midheaven) en ${v.midheaven}.`,
    how: "Cada ángulo tiene su propio significado, y el signo en el que cae lo tiñe:",
    points: v.points,
    why: `Son la parte de la carta más sensible a la hora, así que son lo que distingue ${self ? "tu" : "esta"} carta de la de otras personas nacidas el mismo día, y necesitan una [hora de nacimiento](birth time accuracy) precisa.`,
  }),

  houses: (v, self) => ({
    what: `Esta tabla muestra las doce [casas](house) de ${self ? "tu" : "esta"} carta, desde la [casa 1](house-1) hasta la [casa 12](house-12). Cada fila muestra una casa, el signo y el grado donde empieza (su cúspide) y su ámbito de la vida.`,
    how: `${v.houseWhy} El signo de una cúspide le suma su estilo a ese ámbito, y una casa sin planetas no está vacía de sentido: solo tiene menos protagonismo. Esta carta usa el sistema de casas ${v.system}; para los demás, consulta [sistemas de casas](house systems).`,
    why: `Las casas llevan la carta de «qué tipo de energía» a «en qué parte de ${self ? "tu" : "la"} vida». Dependen de una [hora de nacimiento](birth time accuracy) precisa.`,
  }),

  aspects: (count, points, self) => ({
    what: `Cada fila es un [aspecto](aspect) de ${self ? "tu" : "esta"} carta: dos planetas y el ángulo que forman.${count === 0 ? " En esta carta ninguno entra en los orbes admitidos, algo poco común pero sin importancia." : ""}`,
    how: "Lee cada uno como un diálogo entre dos áreas de la vida: los planetas dicen cuáles y el aspecto, cómo.",
    points,
    why: "En los aspectos la carta cobra vida: unen sus partes en una sola imagen y muestran cuáles colaboran con facilidad y cuáles tiran en direcciones opuestas.",
  }),
};

export const explainCopy: Record<Language, ExplainCopy> = { en, es };
