import type { Language } from "./language";
import type { AspectType, Planet, TransitIntensity, ZodiacSign } from "@/types";

import { APP_NAME } from "@/lib/brand";
const en = {
  language: "Language",
  home: `${APP_NAME} — home`,
  transits: "Transits",
  mainNav: "Main",
  /** The phone header's menu button. */
  menu: "Menu",
  /** The toast area's name and its close button, for the confirmations after an action (#356). */
  notifications: "Notifications",
  dismiss: "Dismiss",
  siteDescription:
    "Read today’s transits, your birth chart, your solar return and how two charts meet, explained in plain language.",
  /**
   * Each reading page's search title and description (#248); the title is followed by the full app name. The home's
   * title follows the full app name instead (#412), and `imageTitle` is the line under the name on a reading page's
   * share image (#414).
   */
  meta: {
    home: { title: "your birth chart and transits, explained" },
    transits: {
      title: "Today’s transits to your birth chart",
      imageTitle: "Today’s transits",
      description:
        "See which planets in today’s sky are touching your birth chart, strongest first, and what each one may stir up. Free, in plain language.",
    },
    chart: {
      title: "Free birth chart: where each planet was when you were born",
      imageTitle: "Free birth chart",
      description:
        "See your Sun, Moon and rising sign, your planets, houses and key aspects, in plain language. Free, no account needed.",
    },
    solarReturn: {
      title: "Solar return chart: your year, birthday to birthday",
      imageTitle: "Solar return chart",
      description:
        "Cast your solar return for any year and place, and see the themes of the year read against your birth chart. Free, in plain language.",
    },
    synastry: {
      title: "Synastry: compare two birth charts",
      imageTitle: "Synastry",
      description:
        "Compare two birth charts: the key contacts between them, where things flow and where they rub, and the composite chart. Free, in plain language.",
    },
  },
  heroStart: "What’s moving",
  heroEnd: "in your sky",
  /** The home page's intro, which a guest sees once on each device before the readings (#366). */
  homeIntro: {
    eyebrow: "Astrology in plain words",
    lead: `${APP_NAME} reads the planets against the moment you were born and tells you what they mean, without jargon: your chart, your day, your year and your relationships.`,
    start: "Start",
    fine: "Free, and no account needed.",
  },
  /**
   * A guest's own sky (#374): after Start, their birth details once, then the readings with a line each for them.
   * The details stay in this tab's memory, so the page says so and offers an account to keep them.
   */
  homeSky: {
    skipLead: "Or go straight to a reading:",
    detailsTitle: "First, your birth details",
    detailsIntro:
      "We cast your sky once and every reading opens with it. Your details stay in this tab: if you reload, they’re gone.",
    submit: "See my sky",
    loading: "Casting your sky…",
    title: "Your sky",
    sun: "Sun",
    moon: "Moon",
    ascendant: "Ascendant",
    noAscendant: "Add a birth time to see it",
    bigThreeLabel: "Your Sun, Moon and Ascendant",
    loadError: "We couldn’t cast your sky just now.",
    transits: (label: string) => `Strongest right now: ${label}.`,
    transitsQuiet: "A quiet sky for you today.",
    chart: "Every planet the moment you were born, and what each one says about you.",
    solarReturn: (days: number) =>
      days === 0
        ? "Happy birthday: your new year starts today."
        : `${days} ${days === 1 ? "day" : "days"} to your birthday.`,
    synastry: "Add someone close to you and see how your charts meet.",
    keepTitle: "Keep your sky",
    keepBody:
      "Right now your details live only in this tab, and reloading clears them. Create a free account and add them once: every visit opens with them, and your readings stay in a journal only you can see.",
    keepLink: "Create a free account",
    change: "Change my details",
    forget: "Forget my details",
  },
  /** A signed-in reader's home (#366): today for them, the readings, and their journal. */
  homeDay: {
    title: "Your day",
    loading: "Opening your day…",
    detailsError: "We couldn’t load your saved details just now.",
    todayTitle: "Today in your sky",
    todayIntro: "The three transits that weigh most for you right now.",
    quiet: "A quiet sky for you today: no transit stands out.",
    seeAll: "See all your transits",
    /** The transits card's line (#381): what the list above leaves out, how many are active and the next to peak. */
    transits: (count: number, next?: { label: string; date: string | null }) =>
      `${count} ${count === 1 ? "transit is" : "transits are"} active for you today.` +
      (next ? ` Next to turn exact: ${next.label}, ${next.date === null ? "today" : `on ${next.date}`}.` : ""),
    noDetailsTitle: "Add your birth details",
    noDetailsBody:
      "Save them once and this page opens on your day: your strongest transits and a line for each reading.",
    noDetailsLink: "Add my details",
    journalTitle: "From your journal",
    journalEmpty: "Nothing saved yet. The readings you save show up here.",
    journalError: "We couldn’t load your journal just now.",
    journalLink: "Open my journal",
  },
  /** Above the readings, after Start or on a later visit. */
  chooseTitle: "Where would you like to start?",
  chooseIntro: "Each reading starts from your birth date, time and place.",
  readingsLabel: "Readings",
  readings: {
    transits: {
      eyebrow: "Today",
      title: "Your transits",
      description: "What today’s sky is stirring up in your birth chart, strongest first.",
    },
    chart: {
      eyebrow: "Who you are",
      title: "Your birth chart",
      description: "The sky the moment you were born, planet by planet.",
    },
    solarReturn: {
      eyebrow: "Your year",
      title: "Your solar return",
      description: "The themes of the year from one birthday to the next, read against your birth chart.",
    },
    synastry: {
      eyebrow: "Two people",
      title: "Synastry",
      description: "Two birth charts side by side: where you click and where you clash.",
    },
  },
  /** The one note under the home page's cards, by sign-in state (#358). */
  homeNote: {
    /** Without Supabase there are no accounts, so no journal to offer. */
    noAccounts: "No account needed.",
    guest:
      "You don’t need to create an account. But with one, you could keep your readings in a journal only you can see.",
    guestLink: "Create account",
    signedIn: "Everything you save stays in your journal, which only you can see.",
    signedInLink: "Open my journal",
  },
  birthChart: "Birth chart",
  solarReturn: "Solar return",
  synastry: "Synastry",
  chartIntro: "Enter your birth details to cast your birth chart: where every planet was when you were born.",
  solarReturnIntro:
    "Enter your birth details to cast your solar return: the chart for the moment the Sun comes back to where it was when you were born.",
  title: "Your transits for today",
  intro: "Enter your birth details to see what’s active in your sky right now.",
  calculating: "Calculating your planetary transits…",
  computing: "Computing positions for today and your birth date.",
  errorTitle: "Something went wrong",
  transitError: "We couldn’t read your sky just now.",
  notFoundTitle: "Page not found",
  notFoundBody: "This page may have moved, or the link may be incorrect.",
  backHome: "Back to home",
  pageError: "We couldn’t load this page. Please try again.",
  retryPage: "Try again",
  datedTitle: (date: string) => `Your transits for ${date}`,
  noTransits: "A quiet sky. Nothing is pressing on this chart.",
  transitCount: (count: string, single: boolean) => `${count} active transit${single ? "" : "s"}`,
  sort: "Most important first",
  mainThemes: "Main themes",
  moreTransits: (count: string, single: boolean) => `${count} more transit${single ? "" : "s"}`,
  moreTitle: "More transits",
  natalPositions: "Your natal positions",
  transitWheel: {
    label:
      "Two-chart wheel: the birth chart inside, the sky of this reading in the outer ring, and the transits between them. The same details are listed below.",
    legend:
      "Inside: the birth chart, Sun to Saturn, with its houses, Ascendant (AC) and Midheaven (MC). Outer ring, in blue: where the planets are for this reading. Lines in the middle: the transits.",
    legendNoAngles:
      "0° Aries is on the left. Inside: the birth chart, Sun to Saturn. Outer ring, in blue: where the planets are for this reading. Lines in the middle: the transits.",
    approximateMoon: "Without a birth time, the natal Moon’s place is approximate.",
  },
  precise: "Calculated using real ephemeris data. All positions are precise.",
  approximate:
    "Calculated using real ephemeris data. Without a birth time we assume local noon, so results marked ≈ (the natal Moon and transits to it) are approximate.",
  birthDate: "Birth date",
  birthTime: "Birth time",
  optional: "(optional)",
  birthTimeHint: "Without it the reading is less accurate: no rising sign or houses. An approximate time is fine.",
  clearBirthTime: "Clear time",
  birthPlace: "Birth place",
  placeCredit: "Places from",
  placeHint: "Start typing, then pick a result so we can detect the timezone.",
  showTransits: "Show my transits",
  showChart: "Show my birth chart",
  showSolarReturn: "Show my solar return",
  shortCalculating: "Calculating…",
  placePlaceholder: "e.g. New York, NY",
  searching: "Searching for places…",
  matchingPlaces: "Matching places",
  noPlaces: "No places found. Try a different spelling.",
  placeFailed: "Place search failed. Please try again.",
  placeBusy: "Place search is busy. Please try again in a moment.",
  placeRetryAfter: (delay: string) => `Place search is busy. Please try again in ${delay}.`,
  fieldError: {
    birthDate: "Enter a valid birth date.",
    birthTime: "Enter a time between 00:00 and 23:59.",
    birthPlace: "Search for your birth place and select a result again.",
  },
  birthDateRange: {
    tooEarly: "The birth date must be January 1, 1800 or later.",
    future: "The birth date can’t be later than today at the birthplace.",
  },
  birthPlaceError: {
    noTimezone: "We couldn’t find this place’s timezone. Pick a nearby place, or leave the birth time blank.",
    notChosen: "Type the birth place, then pick it from the list.",
  },
  birthDetailsCheckFailed: "We couldn’t check the birth details. Please try again.",
  solarReturnErrors: {
    year: (birthYear: number, latestYear: number) =>
      `The year must be a whole year between ${birthYear + 1} and ${latestYear}.`,
    placePair: "Send both the latitude and the longitude of the return place.",
    placeRange: "The return place’s coordinates are not valid.",
  },
  areaOfLife: "Area of life",
  houseLabel: (house: string) => `${house} house`,
  inHouse: (house: string, theme: string) => `In the ${house} house: ${theme}.`,
  // For someone else's details: the same texts without "your"/"my".
  other: {
    title: "Transits for today",
    intro: "Enter their birth details to see what’s active in their sky right now.",
    chartIntro: "Enter their birth details to cast their birth chart: where every planet was when they were born.",
    solarReturnIntro:
      "Enter their birth details to cast their solar return: the chart for the moment the Sun comes back to where it was when they were born.",
    calculating: "Calculating planetary transits…",
    computing: "Computing positions for today and the birth date.",
    transitError: "We couldn’t read this sky just now.",
    datedTitle: (date: string) => `Transits for ${date}`,
    natalPositions: "Natal positions",
    showTransits: "Show transits",
    showChart: "Show birth chart",
    showSolarReturn: "Show solar return",
  },
};

export const pageCopy: Record<Language, typeof en> = {
  en,
  es: {
    language: "Idioma",
    home: `${APP_NAME} — inicio`,
    transits: "Tránsitos",
    mainNav: "Principal",
    menu: "Menú",
    notifications: "Avisos",
    dismiss: "Cerrar",
    siteDescription:
      "Lee los tránsitos de hoy, tu carta natal, tu revolución solar y cómo se cruzan dos cartas, con explicaciones claras.",
    meta: {
      home: { title: "tu carta natal y tus tránsitos, explicados" },
      transits: {
        title: "Tus tránsitos de hoy sobre tu carta natal",
        imageTitle: "Tránsitos de hoy",
        description:
          "Mira qué planetas del cielo de hoy tocan tu carta natal, de más a menos intensos, y qué puede remover cada uno. Gratis y con explicaciones claras.",
      },
      chart: {
        title: "Carta natal gratis: dónde estaba cada planeta cuando naciste",
        imageTitle: "Carta natal gratis",
        description:
          "Descubre tu Sol, tu Luna y tu Ascendente, tus planetas, casas y aspectos clave, con explicaciones claras. Gratis y sin cuenta.",
      },
      solarReturn: {
        title: "Revolución solar: tu año, de cumpleaños a cumpleaños",
        imageTitle: "Revolución solar",
        description:
          "Calcula tu revolución solar para cualquier año y lugar, y mira los temas del año leídos junto a tu carta natal. Gratis y con explicaciones claras.",
      },
      synastry: {
        title: "Sinastría: compara dos cartas natales",
        imageTitle: "Sinastría",
        description:
          "Compara dos cartas natales: los contactos clave entre ellas, dónde hay sintonía y dónde hay roce, y la carta compuesta. Gratis y con explicaciones claras.",
      },
    },
    heroStart: "Qué se mueve",
    heroEnd: "en tu cielo",
    homeIntro: {
      eyebrow: "Astrología con palabras simples",
      lead: `${APP_NAME} lee los planetas junto al momento en que naciste y te cuenta qué significan, sin tecnicismos: tu carta, tu día, tu año y tus vínculos.`,
      start: "Empezar",
      fine: "Gratis y sin necesidad de cuenta.",
    },
    homeSky: {
      skipLead: "O ve directo a una lectura:",
      detailsTitle: "Primero, tus datos de nacimiento",
      detailsIntro:
        "Calculamos tu cielo una vez y cada lectura se abre con él. Tus datos quedan solo en esta pestaña: si recargas, se borran.",
      submit: "Ver mi cielo",
      loading: "Calculando tu cielo…",
      title: "Tu cielo",
      sun: "Sol",
      moon: "Luna",
      ascendant: "Ascendente",
      noAscendant: "Añade tu hora para verlo",
      bigThreeLabel: "Tu Sol, tu Luna y tu Ascendente",
      loadError: "No hemos podido calcular tu cielo ahora mismo.",
      transits: (label: string) => `Lo más fuerte ahora: ${label}.`,
      transitsQuiet: "Un cielo tranquilo para ti hoy.",
      chart: "Cada planeta en el momento en que naciste, y lo que cada uno dice de ti.",
      solarReturn: (days: number) =>
        days === 0
          ? "Feliz cumpleaños: tu nuevo año empieza hoy."
          : `Faltan ${days} ${days === 1 ? "día" : "días"} para tu cumpleaños.`,
      synastry: "Añade a alguien cercano y mira cómo se encuentran sus cartas.",
      keepTitle: "Guarda tu cielo",
      keepBody:
        "Ahora mismo tus datos viven solo en esta pestaña y al recargar se borran. Crea una cuenta gratuita y añádelos una vez: cada visita se abrirá con ellos, y tus lecturas quedarán en un diario que solo tú puedes ver.",
      keepLink: "Crear una cuenta gratuita",
      change: "Cambiar mis datos",
      forget: "Olvidar mis datos",
    },
    homeDay: {
      title: "Tu día",
      loading: "Abriendo tu día…",
      detailsError: "No hemos podido cargar tus datos guardados ahora mismo.",
      todayTitle: "Hoy en tu cielo",
      todayIntro: "Los tres tránsitos que más pesan para ti ahora mismo.",
      quiet: "Un cielo tranquilo para ti hoy: ningún tránsito destaca.",
      seeAll: "Ver todos tus tránsitos",
      transits: (count: number, next?: { label: string; date: string | null }) =>
        `Hoy tienes ${count} ${count === 1 ? "tránsito activo" : "tránsitos activos"}.` +
        (next
          ? ` El próximo en hacerse exacto: ${next.label}, ${next.date === null ? "hoy" : `el ${next.date}`}.`
          : ""),
      noDetailsTitle: "Añade tus datos de nacimiento",
      noDetailsBody:
        "Guárdalos una vez y esta página se abrirá con tu día: tus tránsitos más fuertes y una línea para cada lectura.",
      noDetailsLink: "Añadir mis datos",
      journalTitle: "De tu diario",
      journalEmpty: "Todavía no has guardado nada. Las lecturas que guardes aparecerán aquí.",
      journalError: "No hemos podido cargar tu diario ahora mismo.",
      journalLink: "Abrir mi diario",
    },
    chooseTitle: "¿Por dónde quieres empezar?",
    chooseIntro: "Cada lectura parte de tu fecha, hora y lugar de nacimiento.",
    readingsLabel: "Lecturas",
    readings: {
      transits: {
        eyebrow: "Hoy",
        title: "Tus tránsitos",
        description: "Lo que el cielo de hoy remueve en tu carta natal, de más a menos intenso.",
      },
      chart: {
        eyebrow: "Quién eres",
        title: "Tu carta natal",
        description: "El cielo del momento en que naciste, planeta a planeta.",
      },
      solarReturn: {
        eyebrow: "Tu año",
        title: "Tu revolución solar",
        description: "Los temas del año de un cumpleaños al siguiente, leídos junto a tu carta natal.",
      },
      synastry: {
        eyebrow: "Dos personas",
        title: "Sinastría",
        description: "Dos cartas natales lado a lado: dónde hay sintonía y dónde hay roce.",
      },
    },
    homeNote: {
      noAccounts: "No necesitas cuenta.",
      guest:
        "No necesitas crear una cuenta. Pero con una, podrías guardar tus lecturas en un diario visible solo para ti.",
      guestLink: "Crear cuenta",
      signedIn: "Todo lo que guardes queda en tu diario, que solo tú puedes ver.",
      signedInLink: "Abrir mi diario",
    },
    birthChart: "Carta natal",
    solarReturn: "Revolución solar",
    synastry: "Sinastría",
    solarReturnIntro:
      "Introduce tus datos de nacimiento para calcular tu revolución solar: la carta del momento en que el Sol vuelve a donde estaba cuando naciste.",
    chartIntro:
      "Introduce tus datos de nacimiento para calcular tu carta natal: dónde estaba cada planeta cuando naciste.",
    title: "Tus tránsitos de hoy",
    intro: "Introduce tus datos de nacimiento para ver qué está pasando en tu cielo ahora.",
    calculating: "Calculando tus tránsitos planetarios…",
    computing: "Calculando las posiciones de hoy y las de tu fecha de nacimiento.",
    errorTitle: "Se ha producido un error",
    transitError: "No hemos podido leer tu cielo ahora.",
    notFoundTitle: "Página no encontrada",
    notFoundBody: "Es posible que la página se haya movido o que el enlace no sea correcto.",
    backHome: "Volver al inicio",
    pageError: "No hemos podido cargar esta página. Inténtalo de nuevo.",
    retryPage: "Volver a intentar",
    datedTitle: (date: string) => `Tus tránsitos del ${date}`,
    noTransits: "Cielo en calma. Nada aprieta en esta carta.",
    transitCount: (count: string, single: boolean) => `${count} ${single ? "tránsito activo" : "tránsitos activos"}`,
    sort: "Lo más importante primero",
    mainThemes: "Lo principal",
    moreTransits: (count: string, single: boolean) => `${count} ${single ? "tránsito más" : "tránsitos más"}`,
    moreTitle: "Más tránsitos",
    natalPositions: "Tus posiciones natales",
    transitWheel: {
      label:
        "Rueda doble: la carta natal dentro, el cielo de esta lectura en el anillo exterior y los tránsitos entre ambos. Debajo se detallan los mismos datos.",
      legend:
        "Dentro: la carta natal, del Sol a Saturno, con sus casas, Ascendente (AC) y Medio Cielo (MC). En el anillo exterior, en azul: dónde están los planetas en esta lectura. Las líneas del centro son los tránsitos.",
      legendNoAngles:
        "A la izquierda está 0° de Aries. Dentro: la carta natal, del Sol a Saturno. En el anillo exterior, en azul: dónde están los planetas en esta lectura. Las líneas del centro son los tránsitos.",
      approximateMoon: "Sin hora de nacimiento, la posición de la Luna natal es aproximada.",
    },
    precise: "Calculado con datos reales de efemérides. Todas las posiciones son precisas.",
    approximate:
      "Calculado con datos reales de efemérides. Sin una hora de nacimiento usamos el mediodía local, así que los resultados marcados con ≈ (la Luna natal y sus tránsitos) son aproximados.",
    birthDate: "Fecha de nacimiento",
    birthTime: "Hora de nacimiento",
    optional: "(opcional)",
    birthTimeHint: "Sin ella la lectura es menos precisa: no hay Ascendente ni casas. Una hora aproximada sirve.",
    clearBirthTime: "Quitar hora",
    birthPlace: "Lugar de nacimiento",
    placeCredit: "Lugares de",
    placeHint: "Empieza a escribir y elige un resultado para que podamos detectar la zona horaria.",
    showTransits: "Mostrar mis tránsitos",
    showChart: "Mostrar mi carta natal",
    showSolarReturn: "Mostrar mi revolución solar",
    shortCalculating: "Calculando…",
    placePlaceholder: "p. ej., Buenos Aires",
    searching: "Buscando lugares…",
    matchingPlaces: "Lugares encontrados",
    noPlaces: "No hemos encontrado lugares. Prueba con otra forma de escribir el nombre.",
    placeFailed: "No hemos podido buscar lugares. Inténtalo de nuevo.",
    placeBusy: "La búsqueda de lugares no está disponible en este momento. Inténtalo de nuevo en un momento.",
    placeRetryAfter: (delay: string) => `La búsqueda de lugares está ocupada. Inténtalo de nuevo en ${delay}.`,
    fieldError: {
      birthDate: "Introduce una fecha de nacimiento válida.",
      birthTime: "Introduce una hora entre las 00:00 y las 23:59.",
      birthPlace: "Busca tu lugar de nacimiento y vuelve a elegir un resultado.",
    },
    birthDateRange: {
      tooEarly: "La fecha de nacimiento debe ser el 1 de enero de 1800 o posterior.",
      future: "La fecha de nacimiento no puede ser posterior a hoy en el lugar de nacimiento.",
    },
    birthPlaceError: {
      noTimezone:
        "No hemos encontrado la zona horaria de este lugar. Elige un lugar cercano o deja la hora de nacimiento en blanco.",
      notChosen: "Escribe el lugar de nacimiento y elígelo de la lista.",
    },
    birthDetailsCheckFailed: "No hemos podido verificar los datos de nacimiento. Inténtalo de nuevo.",
    solarReturnErrors: {
      year: (birthYear: number, latestYear: number) =>
        `El año debe ser un año completo entre ${birthYear + 1} y ${latestYear}.`,
      placePair: "Envía la latitud y la longitud del lugar de la revolución solar.",
      placeRange: "Las coordenadas del lugar de la revolución solar no son válidas.",
    },
    areaOfLife: "Área de la vida",
    houseLabel: (house: string) => `Casa ${house}`,
    inHouse: (house: string, theme: string) => `En la casa ${house}: ${theme}.`,
    other: {
      title: "Tránsitos de hoy",
      intro: "Introduce sus datos de nacimiento para ver qué está pasando en su cielo ahora.",
      chartIntro:
        "Introduce sus datos de nacimiento para calcular su carta natal: dónde estaba cada planeta cuando nació.",
      solarReturnIntro:
        "Introduce sus datos de nacimiento para calcular su revolución solar: la carta del momento en que el Sol vuelve a donde estaba cuando nació.",
      calculating: "Calculando los tránsitos planetarios…",
      computing: "Calculando las posiciones de hoy y las de la fecha de nacimiento.",
      transitError: "No hemos podido leer este cielo ahora.",
      datedTitle: (date: string) => `Tránsitos del ${date}`,
      natalPositions: "Posiciones natales",
      showTransits: "Mostrar tránsitos",
      showChart: "Mostrar carta natal",
      showSolarReturn: "Mostrar revolución solar",
    },
  },
};

type Name =
  | Planet
  | ZodiacSign
  | AspectType
  | TransitIntensity
  | "North Node"
  | "South Node"
  | "ascendant"
  | "midheaven"
  | "house"
  | "retrograde"
  | "lunar nodes"
  | "true node"
  | "mean node";

const spanishNames: Record<Name, string> = {
  Sun: "Sol",
  Moon: "Luna",
  Mercury: "Mercurio",
  Venus: "Venus",
  Mars: "Marte",
  Jupiter: "Júpiter",
  Saturn: "Saturno",
  Uranus: "Urano",
  Neptune: "Neptuno",
  Pluto: "Plutón",
  Aries: "Aries",
  Taurus: "Tauro",
  Gemini: "Géminis",
  Cancer: "Cáncer",
  Leo: "Leo",
  Virgo: "Virgo",
  Libra: "Libra",
  Scorpio: "Escorpio",
  Sagittarius: "Sagitario",
  Capricorn: "Capricornio",
  Aquarius: "Acuario",
  Pisces: "Piscis",
  conjunction: "conjunción",
  sextile: "sextil",
  square: "cuadratura",
  trine: "trígono",
  opposition: "oposición",
  strong: "Fuerte",
  moderate: "Moderado",
  mild: "Leve",
  "North Node": "Nodo norte",
  "South Node": "Nodo sur",
  ascendant: "ascendente",
  midheaven: "medio cielo",
  house: "casa",
  retrograde: "retrógrado",
  "lunar nodes": "nodos lunares",
  "true node": "nodo verdadero",
  "mean node": "nodo medio",
};

export const names = {
  en: (name: Name) => name,
  es: (name: Name) => spanishNames[name],
};
