import type { Language } from "@/lib/language";
import { COMPARISON_ORBS } from "@/lib/natal/orbs";
import { EMPHASIS, type ThemeSource } from "@/lib/solar-return-themes";
import { ANGULAR_ORB, type ReturnAngle } from "@/lib/solar-return-glance";

/** "a, b and c". */
const join = (items: readonly string[], and: string) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`;

// The orbs the aspects note states, from the calculation itself so the two can't drift apart.
const { luminary, other } = COMPARISON_ORBS.conjunction;
const sextile = COMPARISON_ORBS.sextile;

type ThemeSourceCopy = Record<Exclude<ThemeSource, "ruler">, string> & { ruler: (planet: string) => string };

/** Copy for the Solar return page: the year and place the chart is cast for, and what it shows. */
export const solarReturnCopy = {
  en: {
    title: (forSelf: boolean) => (forSelf ? "Your solar return" : "Solar return"),
    intro: (forSelf: boolean) =>
      `A solar return is the chart for the exact moment the Sun comes back to where it was at ${
        forSelf ? "your" : "their"
      } birth. It is read as a picture of the year that starts on that birthday, and it changes with where ${
        forSelf ? "you are" : "they are"
      } that day.`,
    loading: "Casting the solar return…",
    error: "We couldn't calculate this solar return right now.",
    retry: "Try again",
    year: "Year",
    place: "Place",
    birthplace: "birthplace",
    changePlace: "Change place",
    useBirthplace: "Use the birthplace",
    placeLabel: "Place of the solar return",
    placeHelp: "Where the person is on their birthday. Search for a place and pick a result.",
    momentLabel: "Moment of the return",
    noHouses: "The angles and houses need a place. Choose where the person is on their birthday to see them.",
    approximate:
      "Without a birth time the return moment is only close, so the angles and houses may be off by several hours of the day.",
    wheelLabel:
      "Chart wheel of the solar return: planets, signs, houses and aspects. The same details are listed below.",
    wheelLabelNoHouses:
      "Chart wheel of the solar return: planets, signs and aspects. The same details are listed below.",
    compare: {
      title: "The year against the birth chart",
      intro: (forSelf: boolean) =>
        `A solar return is usually read in light of ${forSelf ? "your" : "the"} birth chart: where the year's chart falls among its houses, and the aspects the year's planets make to the birth planets.`,
      wheelLabel:
        "Two-chart wheel: the birth chart inside, the solar return in the outer ring, and the aspects between them. The same details are listed below.",
      wheelLegend:
        "Inside: the birth chart, with its houses, Ascendant (AC) and Midheaven (MC). Outer ring, in purple: the solar return, with dashed lines for its own AC and MC. Lines in the middle: aspects between the two charts.",
      wheelLegendNoHouses:
        "0° Aries is on the left. Inside: the birth chart. Outer ring, in purple: the solar return. Lines in the middle: aspects between the two charts.",
      wheelLegendReturnAngles:
        "0° Aries is on the left. Inside: the birth chart. Outer ring, in purple: the solar return, with dashed lines for its Ascendant (AC) and Midheaven (MC). Lines in the middle: aspects between the two charts.",
      view: "Show",
      thisYear: "This year",
      against: (forSelf: boolean) => (forSelf ? "Against my birth chart" : "Against the birth chart"),
      highlights: "Highlights",
      focus: "The year's focus",
      focusApproximate:
        "Without a birth time the return moment is only close, so this house is uncertain: it could be another one.",
      focusText: (house: string, theme: string) =>
        `The year's focus: in the year's own chart, the Sun falls in the ${house} house (${theme}). It is often read as where the year puts its weight.`,
      ascendantIn: (house: string, theme: string) =>
        `The year's Ascendant falls in the ${house} house of the birth chart (${theme}): the area of life the year opens onto.`,
      keyContacts: "Key contacts",
      keyContactsNote:
        "The strongest contacts between the year's chart and the birth chart, a place to start a reading. The Sun and Moon count most, then Venus and Mars, then the other planets; a conjunction counts more than a sextile, and a tight aspect more than a wide one. A year's planet on a birth Ascendant, Descendant, Midheaven or IC counts as much as one on the birth Sun. A contact with a Moon calculated without a birth time counts half, since that Moon is approximate. The year's Sun is left out, since it comes back to the same degree every year, and so are contacts between Uranus, Neptune and Pluto, which move so slowly that they repeat for years.",
      angleTag: "Angle",
      birthAngles: { ascendant: "birth Ascendant", midheaven: "birth Midheaven" },
      /** The angle opposite: a planet opposite the Ascendant is on the Descendant, opposite the Midheaven on the IC. */
      oppositeAngles: { ascendant: "birth Descendant", midheaven: "birth IC" },
      onOpposite: (angle: string) => `on the ${angle}`,
      onAngles: "On the birth chart's angles",
      onAnglesNote:
        "The year's planets close to the birth Ascendant, Descendant, Midheaven or IC, which classic readings of a solar return look at first.",
      noAngleContacts: "None of the year's planets is close to the birth chart's angles.",
      themes: "Themes that repeat",
      themesNote:
        "Areas of life the year points at in more than one way. A solar return is classically read through repetition: what comes up twice is usually read as carrying more of the year's weight.",
      noThemes: "No area of life comes up more than once this year.",
      themeLine: (house: string, theme: string, sources: string[]) => `${house} (${theme}): ${join(sources, "and")}.`,
      themeSources: {
        focus: "the year's focus (the Sun's house in the year's chart)",
        ascendant: "where the year's Ascendant falls in the birth chart",
        emphasis: `a birth house with ${EMPHASIS} or more of the year's planets`,
        ruler: (planet: string) => `where the year's chart ruler, ${planet}, falls in the year's chart`,
      } satisfies ThemeSourceCopy,
      inNatalHouses: "Where the year falls in the birth chart",
      inNatalHousesNote: `The year's angles and planets, grouped by the birth chart house they fall in: the areas of life the year touches, and what each brings there. A house with ${EMPHASIS} or more of them is emphasised.`,
      emphasisTag: "Emphasised",
      ascendant: "Ascendant",
      midheaven: "Midheaven",
      // Without a time the time is what's missing (the forms always send a place's coordinates); with one, the place.
      noNatalHouses: (timeKnown: boolean) =>
        `The birth chart's houses need a ${timeKnown ? "birthplace" : "birth time"}. With it, this shows which areas of life the year's chart falls in.`,
      allAspects: (count: number) => `All ${count} aspects to the birth chart`,
      returnPlanet: (planet: string) => `Year's ${planet}`,
      natalPlanet: (planet: string) => `birth ${planet}`,
      noAspects: "No close aspects between the two charts.",
      aspectsNote: `Tightest first. Orbs up to ${luminary}° when the Sun or Moon is involved and ${other}° otherwise (${sextile.luminary}° and ${sextile.other}° for sextiles). The Sun to itself is left out: in a solar return it is always exact.`,
    },
    summary: {
      button: "Describe this year in plain words",
      unavailable: "Couldn't put this year into words right now. Try again in a minute.",
      title: "Your year in plain words",
      loading: "Putting your year into words…",
      disclaimer:
        "Written by an AI, inspired by your solar return. A prompt for reflection, not a forecast of what will happen.",
      other: {
        button: "Describe this year in plain words",
        unavailable: "Couldn't put this year into words right now. Try again in a minute.",
        title: "This year in plain words",
        loading: "Putting this year into words…",
        disclaimer:
          "Written by an AI, inspired by this solar return. A prompt for reflection, not a forecast of what will happen.",
      },
    },
    glance: {
      title: "The year at a glance",
      intro: "The markers a solar return is classically read by, before the details below.",
      ascendant: "The year's Ascendant",
      /** "Capricorn rising this year". */
      ascendantHeading: (sign: string) => `${sign} rising this year`,
      ascendantLead: (forSelf: boolean) =>
        `In a solar return the Ascendant is read as the tone of the year: the way ${
          forSelf ? "you" : "they"
        } may meet what it brings. Read the text below for these twelve months, not for a lifetime.`,
      ruler: "Ruler of the year",
      /** "Saturn, ruler of Capricorn rising, in Aries in the year's 4th house: …" */
      rulerText: (planet: string, rising: string, sign: string, house: string, theme: string) =>
        `${planet}, ruler of ${rising} rising, in ${sign} in the year's ${house} house: much of the year's energy may go to the area of ${theme}.`,
      angular: "Angular planets",
      angles: {
        ascendant: "Ascendant",
        descendant: "Descendant",
        midheaven: "Midheaven",
        ic: "IC",
      } satisfies Record<ReturnAngle, string>,
      /** "Saturn in the 4th house, 0.2° from the IC: structure, commitment and responsibility." */
      angularText: (planet: string, house: string, role: string, near?: { angle: string; orb: string }) =>
        `${planet} in the ${house} house${near ? `, ${near.orb}° from the ${near.angle}` : ""}: ${role}.`,
      angularNote: `A planet counts as on an angle up to ${ANGULAR_ORB}° away, even from the house before it.`,
      noAngular: "No planet sits in the 1st, 4th, 7th or 10th house or close to an angle this year.",
      houses: "Where the year leans",
      sunHouse: (house: string, theme: string) => `Sun in the ${house} house: the year's focus, on ${theme}.`,
      moonHouse: (house: string, theme: string) =>
        `Moon in the ${house} house: the year's emotional focus, on ${theme}.`,
      sunMoonHouse: (house: string, theme: string) =>
        `Sun and Moon both in the ${house} house: the year's focus and its emotional focus meet in ${theme}.`,
      /** "Sun, Mercury and Jupiter in the 6th house: extra weight on daily work, routines and health." */
      emphasised: (planets: string[], house: string, theme: string) =>
        `${join(planets, "and")} in the ${house} house: extra weight on ${theme}.`,
      balance: "The year's elements and modalities",
      needsPlace: "The year's Ascendant, its ruler, the angular planets and the houses need a place for the return.",
      needsBirthTime:
        "Without a birth time the return moment may be off by up to half a day, which turns the whole chart, so the year's Ascendant, its ruler, the angular planets and the houses are left out here.",
    },
  },
  es: {
    title: (forSelf: boolean) => (forSelf ? "Tu revolución solar" : "Revolución solar"),
    intro: (forSelf: boolean) =>
      `La revolución solar es la carta del momento exacto en que el Sol vuelve a donde estaba en ${
        forSelf ? "tu" : "su"
      } nacimiento. Se lee como una imagen del año que empieza en ese cumpleaños, y cambia según dónde ${
        forSelf ? "estés" : "esté"
      } ese día.`,
    loading: "Calculando la revolución solar…",
    error: "No hemos podido calcular esta revolución solar en este momento.",
    retry: "Volver a intentar",
    year: "Año",
    place: "Lugar",
    birthplace: "lugar de nacimiento",
    changePlace: "Cambiar lugar",
    useBirthplace: "Usar el lugar de nacimiento",
    placeLabel: "Lugar de la revolución solar",
    placeHelp: "Donde está la persona el día de su cumpleaños. Busca un lugar y elige un resultado.",
    momentLabel: "Momento del retorno",
    noHouses:
      "Los ángulos y las casas necesitan un lugar. Elige dónde está la persona el día de su cumpleaños para verlos.",
    approximate:
      "Sin hora de nacimiento, el momento del retorno es solo aproximado, así que los ángulos y las casas pueden desviarse varias horas del día.",
    wheelLabel:
      "Rueda de la revolución solar con planetas, signos, casas y aspectos. Debajo se detallan los mismos datos.",
    wheelLabelNoHouses:
      "Rueda de la revolución solar con planetas, signos y aspectos. Debajo se detallan los mismos datos.",
    compare: {
      title: "El año frente a la carta natal",
      intro: (forSelf: boolean) =>
        `La revolución solar suele leerse a la luz de ${forSelf ? "tu" : "la"} carta natal: en qué casas cae la carta del año y qué aspectos forman sus planetas con los planetas natales.`,
      wheelLabel:
        "Rueda doble: la carta natal dentro, la revolución solar en el anillo exterior y los aspectos entre ambas. Debajo se detallan los mismos datos.",
      wheelLegend:
        "Dentro: la carta natal, con sus casas, Ascendente (AC) y Medio Cielo (MC). En el anillo exterior, en violeta: la revolución solar, con líneas punteadas para su propio AC y MC. Las líneas del centro son los aspectos entre las dos cartas.",
      wheelLegendNoHouses:
        "A la izquierda está 0° de Aries. Dentro: la carta natal. En el anillo exterior, en violeta: la revolución solar. Las líneas del centro son los aspectos entre las dos cartas.",
      wheelLegendReturnAngles:
        "A la izquierda está 0° de Aries. Dentro: la carta natal. En el anillo exterior, en violeta: la revolución solar, con líneas punteadas para su Ascendente (AC) y su Medio Cielo (MC). Las líneas del centro son los aspectos entre las dos cartas.",
      view: "Mostrar",
      thisYear: "Este año",
      against: (forSelf: boolean) => (forSelf ? "Frente a mi carta natal" : "Frente a la carta natal"),
      highlights: "Lo más destacado",
      focus: "El foco del año",
      focusApproximate:
        "Sin hora de nacimiento, el momento del retorno es solo aproximado, así que esta casa es incierta: podría ser otra.",
      focusText: (house: string, theme: string) =>
        `El foco del año: en la propia carta del año, el Sol cae en la casa ${house} (${theme}). Suele leerse como el lugar donde el año pone su peso.`,
      ascendantIn: (house: string, theme: string) =>
        `El Ascendente del año cae en la casa ${house} de la carta natal (${theme}): el área de la vida hacia la que se abre el año.`,
      keyContacts: "Contactos clave",
      keyContactsNote:
        "Los contactos más fuertes entre la carta del año y la carta natal, un punto de partida para la lectura. El Sol y la Luna cuentan más, luego Venus y Marte, y después los demás planetas; una conjunción cuenta más que un sextil, y un aspecto exacto más que uno amplio. Un planeta del año sobre el Ascendente, el Descendente, el Medio Cielo o el Fondo del Cielo natales cuenta tanto como uno sobre el Sol natal. Un contacto con una Luna calculada sin hora de nacimiento cuenta la mitad, porque esa Luna es aproximada. Quedan fuera el Sol del año, que vuelve cada año al mismo grado, y los contactos entre Urano, Neptuno y Plutón, que se mueven tan despacio que se repiten durante años.",
      angleTag: "Ángulo",
      birthAngles: { ascendant: "Ascendente natal", midheaven: "Medio Cielo natal" },
      oppositeAngles: { ascendant: "Descendente natal", midheaven: "Fondo del Cielo (IC) natal" },
      onOpposite: (angle: string) => `en el ${angle}`,
      onAngles: "En los ángulos de la carta natal",
      onAnglesNote:
        "Los planetas del año cercanos al Ascendente, el Descendente, el Medio Cielo o el Fondo del Cielo natales, lo primero que miran las lecturas clásicas de una revolución solar.",
      noAngleContacts: "Ningún planeta del año está cerca de los ángulos de la carta natal.",
      themes: "Temas que se repiten",
      themesNote:
        "Áreas de la vida a las que el año apunta de más de una manera. La revolución solar se lee tradicionalmente a través de las repeticiones: lo que aparece dos veces suele leerse como lo que más pesa en el año.",
      noThemes: "Este año ningún área de la vida aparece más de una vez.",
      themeLine: (house: string, theme: string, sources: string[]) => `${house} (${theme}): ${join(sources, "y")}.`,
      themeSources: {
        focus: "el foco del año (la casa del Sol en la carta del año)",
        ascendant: "donde cae el Ascendente del año en la carta natal",
        emphasis: `una casa natal con ${EMPHASIS} o más planetas del año`,
        ruler: (planet: string) => `donde cae el regente de la carta del año, ${planet}, en la carta del año`,
      } satisfies ThemeSourceCopy,
      inNatalHouses: "Dónde cae el año en la carta natal",
      inNatalHousesNote: `Los ángulos y los planetas del año, agrupados según la casa natal en la que caen: las áreas de la vida que toca el año y lo que aporta cada uno. Una casa con ${EMPHASIS} o más está destacada.`,
      emphasisTag: "Destacada",
      ascendant: "Ascendente",
      midheaven: "Medio Cielo",
      noNatalHouses: (timeKnown: boolean) =>
        `Las casas de la carta natal requieren ${timeKnown ? "un lugar de nacimiento. Con él" : "una hora de nacimiento. Con ella"}, aquí se ve en qué áreas de la vida cae la carta del año.`,
      allAspects: (count: number) => `Los ${count} aspectos con la carta natal`,
      returnPlanet: (planet: string) => `${planet} del año`,
      natalPlanet: (planet: string) => `${planet} natal`,
      noAspects: "No hay aspectos cercanos entre las dos cartas.",
      aspectsNote: `Primero los más exactos. Orbes de hasta ${luminary}° con el Sol o la Luna y de ${other}° en los demás casos (${sextile.luminary}° y ${sextile.other}° en los sextiles). Se omite el Sol consigo mismo: en una revolución solar siempre es exacto.`,
    },
    summary: {
      button: "Describir este año en palabras sencillas",
      unavailable: "No hemos podido poner este año en palabras. Inténtalo de nuevo en un minuto.",
      title: "Tu año en palabras sencillas",
      loading: "Poniendo tu año en palabras…",
      disclaimer:
        "Escrito por una IA, inspirado en tu revolución solar. Una invitación a reflexionar, no un pronóstico de lo que va a pasar.",
      other: {
        button: "Describir este año en palabras sencillas",
        unavailable: "No hemos podido poner este año en palabras. Inténtalo de nuevo en un minuto.",
        title: "Este año en palabras sencillas",
        loading: "Poniendo este año en palabras…",
        disclaimer:
          "Escrito por una IA, inspirado en esta revolución solar. Una invitación a reflexionar, no un pronóstico de lo que va a pasar.",
      },
    },
    glance: {
      title: "El año de un vistazo",
      intro: "Las claves con las que se lee tradicionalmente una revolución solar, antes de los detalles de abajo.",
      ascendant: "El Ascendente del año",
      ascendantHeading: (sign: string) => `Ascendente en ${sign} este año`,
      ascendantLead: (forSelf: boolean) =>
        `En la revolución solar, el Ascendente se lee como el tono del año: la manera en que ${
          forSelf ? "quizá recibas" : "quizá reciba"
        } lo que traiga. Lee el texto de abajo pensando en estos doce meses, no en toda la vida.`,
      ruler: "Regente del año",
      rulerText: (planet: string, rising: string, sign: string, house: string, theme: string) =>
        `${planet}, regente del Ascendente en ${rising}, en ${sign}, en la casa ${house} del año: buena parte de la energía del año puede ir al área de ${theme}.`,
      angular: "Planetas angulares",
      angles: {
        ascendant: "Ascendente",
        descendant: "Descendente",
        midheaven: "Medio Cielo",
        ic: "Fondo del Cielo (IC)",
      } satisfies Record<ReturnAngle, string>,
      angularText: (planet: string, house: string, role: string, near?: { angle: string; orb: string }) =>
        `${planet} en la casa ${house}${near ? `, a ${near.orb}° del ${near.angle}` : ""}: ${role}.`,
      angularNote: `Un planeta cuenta como sobre un ángulo hasta a ${ANGULAR_ORB}°, aunque esté en la casa anterior.`,
      noAngular: "Este año ningún planeta está en las casas 1.ª, 4.ª, 7.ª o 10.ª ni cerca de un ángulo.",
      houses: "Hacia dónde se inclina el año",
      sunHouse: (house: string, theme: string) => `Sol en la casa ${house}: el foco del año, en ${theme}.`,
      moonHouse: (house: string, theme: string) => `Luna en la casa ${house}: el foco emocional del año, en ${theme}.`,
      sunMoonHouse: (house: string, theme: string) =>
        `Sol y Luna en la casa ${house}: el foco del año y su foco emocional coinciden en ${theme}.`,
      emphasised: (planets: string[], house: string, theme: string) =>
        `${join(planets, "y")} en la casa ${house}: un peso añadido en ${theme}.`,
      balance: "Elementos y modalidades del año",
      needsPlace:
        "El Ascendente del año, su regente, los planetas angulares y las casas requieren un lugar para la revolución.",
      needsBirthTime:
        "Sin hora de nacimiento, el momento del retorno puede desviarse hasta medio día, lo que gira toda la carta, así que aquí se omiten el Ascendente del año, su regente, los planetas angulares y las casas.",
    },
  },
} as const satisfies Record<Language, unknown>;
