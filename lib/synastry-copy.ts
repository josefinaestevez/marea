import { MEANING_TOGGLE } from "@/lib/aspect-meaning-copy";
import type { Language } from "@/lib/language";
import { COMPARISON_ORBS } from "@josefinaestevez/astrology";
import { ordinal } from "@/lib/natal/interpretations";
import { FOCUS_HOUSE, RELATIONSHIP_HOUSES } from "@/lib/synastry-overlay";
import type { SynastryTheme } from "@/types";

// The orbs the aspects note states, from the calculation itself so the two can't drift apart.
const { luminary, other } = COMPARISON_ORBS.conjunction;
const sextile = COMPARISON_ORBS.sextile;

/** "1st, 5th, 7th and 8th": the items, the last joined with `and`. */
const listOf = (items: string[], and: string) => `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`;

type ThemeCopy = Record<SynastryTheme, { title: string; description: string }>;

/** Copy for the Synastry page (#21): two people's birth charts compared. */
export const synastryCopy = {
  en: {
    title: "Synastry",
    /** Above the results, where the intro folds away as on the other readings. */
    introTitle: "What is synastry?",
    /** Follows the glossary's definition of synastry (lib/glossary.ts), which isn't restated here. */
    intro:
      "Here it shows where things may flow, where they may rub and what the two might talk about: dynamics to explore, never a verdict on the relationship.",
    privacy:
      "The birth details are used only to calculate this comparison. Nothing is saved unless you save it to your journal, which also adds anyone you named and typed in to your saved people. Nothing is shared with the other person.",
    person: (index: number) => (index === 0 ? "First person" : "Second person"),
    fallbackName: (index: number) => (index === 0 ? "Person 1" : "Person 2"),
    name: "Name",
    nameHint: "Tells the two charts apart. If you save the comparison, this person is saved under this name.",
    /** For the reader's own details saved without a name, which the reading can't call "Me" (#317). */
    yourName: "Your name",
    yourNameHint: (fallback: string) =>
      `So the reading can call you by name. It’s saved to your details when you compare, so we only ask once; left empty, the reading says “${fallback}”.`,
    /** A guest's own details from Your sky (#383): kept for this visit only, like the details. */
    yourNameGuestHint: (fallback: string) => `So the reading can call you by name. Left empty, it says “${fallback}”.`,
    yourDetails: "Your details",
    /** After a comparison is saved, for the people typed in rather than picked. */
    peopleAdded: (names: string[]) =>
      names.length === 1
        ? `${names[0]} was added to your saved people, so you can pick them next time.`
        : `${names.join(" and ")} were added to your saved people, so you can pick them next time.`,
    personNotAdded: (name: string, reason: "duplicate" | "full" | "failed") =>
      ({
        duplicate: `${name} wasn’t added to your saved people: you already saved someone with that name.`,
        full: `${name} wasn’t added to your saved people: you’ve saved the most people an account can hold.`,
        failed: `Couldn’t add ${name} to your saved people.`,
      })[reason],
    retryAdd: "Try again",
    continue: "Use these details",
    compare: "Compare",
    change: (name: string) => `Change ${name}`,
    changeLabel: "Change",
    comparing: "The two people compared",
    upNext: "Next, the other person’s details.",
    loading: "Comparing the two charts…",
    error: "We couldn’t compare these charts right now.",
    rejected: (name: string) => `${name}’s birth details need a change before the charts can be compared.`,
    savedRejected: (name: string) =>
      `These are ${name}’s saved details. A change here is used for this comparison only; to keep it, edit ${name} in your account.`,
    retry: "Try again",
    resultsTitle: (a: string, b: string) => `${a} and ${b}`,
    swap: "Swap inside and outside",
    wheelLabel: (a: string, b: string) =>
      `Two-chart wheel: ${a}’s chart inside, ${b}’s in the outer ring, and the aspects between them. The same details are listed below.`,
    wheelLegend: (a: string, b: string) =>
      `Inside: ${a}’s chart, with its houses, Ascendant (AC) and Midheaven (MC). Outer ring, in blue: ${b}’s chart. Lines in the middle: aspects between the two charts.`,
    wheelLegendOuterAngles: (a: string, b: string) =>
      `0° Aries is on the left. Inside: ${a}’s chart. Outer ring, in blue: ${b}’s chart, with dashed lines for ${b}’s Ascendant (AC) and Midheaven (MC). Lines in the middle: aspects between the two charts.`,
    wheelLegendNoHouses: (a: string, b: string) =>
      `0° Aries is on the left. Inside: ${a}’s chart. Outer ring, in blue: ${b}’s chart. Lines in the middle: aspects between the two charts.`,
    keyContactsTitle: "Key contacts",
    meaningToggle: MEANING_TOGGLE.en,
    keyContactsNote: "The strongest contacts between the two charts, a place to start a reading.",
    keyContactsMethodToggle: "How these are picked",
    keyContactsMethod:
      "The Sun and Moon count most, then Venus and Mars, then the other planets; a conjunction counts more than a sextile, and a tight aspect more than a wide one. A contact with a Moon calculated without a birth time counts half, since that Moon is approximate. A planet on the other person’s Ascendant or Midheaven counts as much as one on their Sun. Contacts between Uranus, Neptune and Pluto are left out: people born a few years apart share them.",
    /** The fold for the themes, the houses and the composite, as Go deeper on the other readings. */
    deeper: "Go deeper: aspects by theme, houses and the composite chart",
    deeperHint: "Every close contact between the two charts, with the orbs astrologers use.",
    themesTitle: "How the two charts meet",
    /** The toggle over the themes list (#351), as All aspects on the other readings. */
    allAspects: (count: number) => `All ${count} aspects, by theme`,
    themesNote: `Aspects between one person’s planets and the other’s, grouped by theme, tightest first. The themes are a rough guide: one contact can be read more than one way. Orbs up to ${luminary}° when the Sun or Moon is involved and ${other}° otherwise (${sextile.luminary}° and ${sextile.other}° for sextiles).`,
    themes: {
      attraction: {
        title: "Attraction",
        description: "Where the two may draw each other in: warmth, affection and desire, in any kind of bond.",
      },
      communication: {
        title: "Communication",
        description: "How the two may talk, think together and understand each other.",
      },
      support: {
        title: "Support",
        description: "Where things may flow easily and each can lean on the other.",
      },
      friction: {
        title: "Friction",
        description: "Where the two may rub against each other: tension that can also help both grow.",
      },
    } satisfies ThemeCopy,
    noneInTheme: "No close contacts here.",
    noAspects: "No close aspects between the two charts.",
    approximate:
      "Without a birth time the Moon can be several degrees off, so contacts with that Moon are approximate.",
    planetOf: (name: string, planet: string) => `${name}’s ${planet}`,
    /** A planet on the other's angle (#312): "Leo’s Neptune may bring dreams, empathy and idealism to Ana’s IC, which speaks of home, family and roots." */
    angleMeaning: (planet: string, role: string, to: string, angle: string, theme: string) =>
      `${planet} may bring ${role} to ${to}’s ${angle}, which speaks of ${theme}.`,
    /** What each angle speaks of, worded for anyone, keyed by the angle a planet stands on. */
    angleThemes: {
      ascendant: "first impressions and how someone meets the world",
      descendant: "close partnerships and one-to-one bonds",
      midheaven: "public life, reputation and direction",
      ic: "home, family and roots",
    },
    housesTitle: "In each other’s houses",
    housesNote: `Each person’s planets in the other’s houses: the areas of the other’s life they touch, and what each brings there. A house with ${FOCUS_HOUSE} or more of them is a focus; the ${listOf(
      RELATIONSHIP_HOUSES.map((house) => ordinal(house, "en")),
      "and"
    )} houses are read as touching the bond most directly.`,
    focusTag: "Focus",
    relationshipTag: "Bond house",
    angleTag: "Angle",
    angles: { ascendant: "Ascendant", midheaven: "Midheaven" },
    /** The angle opposite: a planet opposite the Ascendant is on the Descendant, opposite the Midheaven on the IC. */
    oppositeAngles: { ascendant: "Descendant", midheaven: "IC" },
    angleOf: (name: string, angle: string) => `${name}’s ${angle}`,
    onOpposite: (name: string, angle: string) => `on ${name}’s ${angle}`,
    onAnglesOf: (a: string, b: string) => `${a}’s planets on ${b}’s Ascendant and Midheaven`,
    /** The toggle over each angle list (#353). */
    allAngleContacts: (count: number) => (count === 1 ? "1 contact" : `All ${count} contacts`),
    noAngleContacts: (a: string, b: string) => `None of ${a}’s planets is close to ${b}’s Ascendant or Midheaven.`,
    inHousesOf: (a: string, b: string) => `${a}’s planets in ${b}’s houses`,
    // Without a time the time is what's missing (the forms always send a place's coordinates); with one, the place.
    noHouses: (name: string, timeKnown: boolean) =>
      timeKnown ? `${name}’s houses need a birthplace.` : `${name}’s houses need a birth time.`,
  },
  es: {
    title: "Sinastría",
    introTitle: "¿Qué es la sinastría?",
    intro:
      "Aquí muestra dónde puede fluir, dónde puede haber roces y de qué podrían hablar las dos personas: dinámicas que explorar, nunca un veredicto sobre la relación.",
    privacy:
      "Los datos de nacimiento solo se usan para calcular esta comparación. No se guarda nada salvo que la guardes en tu diario, lo que también añade a tus personas guardadas a quien hayas escrito a mano con nombre. Nada se comparte con la otra persona.",
    person: (index: number) => (index === 0 ? "Primera persona" : "Segunda persona"),
    fallbackName: (index: number) => (index === 0 ? "Persona 1" : "Persona 2"),
    name: "Nombre",
    nameHint: "Distingue las dos cartas. Si guardas la comparación, esta persona se guarda con este nombre.",
    yourName: "Tu nombre",
    yourNameHint: (fallback: string) =>
      `Para que la lectura te llame por tu nombre. Se guarda en tus datos al comparar, así que solo te lo pedimos una vez; si lo dejas vacío, la lectura dirá “${fallback}”.`,
    yourNameGuestHint: (fallback: string) =>
      `Para que la lectura te llame por tu nombre. Si lo dejas vacío, dirá “${fallback}”.`,
    yourDetails: "Tus datos",
    peopleAdded: (names: string[]) =>
      names.length === 1
        ? `${names[0]} se añadió a tus personas guardadas, para que puedas elegirla la próxima vez.`
        : `${names.join(" y ")} se añadieron a tus personas guardadas, para que puedas elegirlas la próxima vez.`,
    personNotAdded: (name: string, reason: "duplicate" | "full" | "failed") =>
      ({
        duplicate: `${name} no se añadió a tus personas guardadas: ya guardaste a alguien con ese nombre.`,
        full: `${name} no se añadió a tus personas guardadas: ya has guardado el máximo de personas por cuenta.`,
        failed: `No hemos podido añadir a ${name} a tus personas guardadas.`,
      })[reason],
    retryAdd: "Intentar de nuevo",
    continue: "Usar estos datos",
    compare: "Comparar",
    change: (name: string) => `Cambiar ${name}`,
    changeLabel: "Cambiar",
    comparing: "Las dos personas comparadas",
    upNext: "Después, los datos de la otra persona.",
    loading: "Comparando las dos cartas…",
    error: "No hemos podido comparar estas cartas en este momento.",
    rejected: (name: string) => `Hay que cambiar los datos de nacimiento de ${name} antes de comparar las cartas.`,
    savedRejected: (name: string) =>
      `Son los datos guardados de ${name}. Un cambio aquí solo se usa para esta comparación; para conservarlo, edita a ${name} en tu cuenta.`,
    retry: "Volver a intentar",
    resultsTitle: (a: string, b: string) => `${a} y ${b}`,
    swap: "Intercambiar dentro y fuera",
    wheelLabel: (a: string, b: string) =>
      `Rueda doble: la carta de ${a} dentro, la de ${b} en el anillo exterior y los aspectos entre ambas. Debajo se detallan los mismos datos.`,
    wheelLegend: (a: string, b: string) =>
      `Dentro: la carta de ${a}, con sus casas, Ascendente (AC) y Medio Cielo (MC). En el anillo exterior, en azul: la carta de ${b}. Las líneas del centro son los aspectos entre las dos cartas.`,
    wheelLegendOuterAngles: (a: string, b: string) =>
      `A la izquierda está 0° de Aries. Dentro: la carta de ${a}. En el anillo exterior, en azul: la carta de ${b}, con líneas punteadas para su Ascendente (AC) y su Medio Cielo (MC). Las líneas del centro son los aspectos entre las dos cartas.`,
    wheelLegendNoHouses: (a: string, b: string) =>
      `A la izquierda está 0° de Aries. Dentro: la carta de ${a}. En el anillo exterior, en azul: la carta de ${b}. Las líneas del centro son los aspectos entre las dos cartas.`,
    keyContactsTitle: "Contactos clave",
    meaningToggle: MEANING_TOGGLE.es,
    keyContactsNote: "Los contactos más fuertes entre las dos cartas, un punto de partida para la lectura.",
    keyContactsMethodToggle: "Cómo se eligen",
    keyContactsMethod:
      "El Sol y la Luna cuentan más, luego Venus y Marte, y después los demás planetas; una conjunción cuenta más que un sextil, y un aspecto exacto más que uno amplio. Un contacto con una Luna calculada sin hora de nacimiento cuenta la mitad, porque esa Luna es aproximada. Un planeta sobre el Ascendente o el Medio Cielo de la otra persona cuenta tanto como uno sobre su Sol. Quedan fuera los contactos entre Urano, Neptuno y Plutón: los comparten las personas nacidas con pocos años de diferencia.",
    deeper: "Para profundizar: aspectos por tema, casas y carta compuesta",
    deeperHint: "Todos los contactos cercanos entre las dos cartas, con los orbes que usan los astrólogos.",
    themesTitle: "Cómo se encuentran las dos cartas",
    allAspects: (count: number) => `Los ${count} aspectos, por tema`,
    themesNote: `Aspectos entre los planetas de una persona y los de la otra, agrupados por tema, primero los más exactos. Los temas son una guía orientativa: un mismo contacto puede leerse de más de una manera. Orbes de hasta ${luminary}° con el Sol o la Luna y de ${other}° en los demás casos (${sextile.luminary}° y ${sextile.other}° en los sextiles).`,
    themes: {
      attraction: {
        title: "Atracción",
        description: "Donde las dos personas pueden acercarse: calidez, cariño y deseo, en cualquier tipo de vínculo.",
      },
      communication: {
        title: "Comunicación",
        description: "Cómo pueden hablar, pensar juntas y entenderse.",
      },
      support: {
        title: "Apoyo",
        description: "Donde las cosas pueden fluir con facilidad y cada una puede apoyarse en la otra.",
      },
      friction: {
        title: "Fricción",
        description: "Donde puede haber roces: una tensión que también puede ayudar a crecer a las dos.",
      },
    } satisfies ThemeCopy,
    noneInTheme: "No hay contactos cercanos aquí.",
    noAspects: "No hay aspectos cercanos entre las dos cartas.",
    approximate:
      "Sin hora de nacimiento, la Luna puede desviarse varios grados, así que los contactos con esa Luna son aproximados.",
    planetOf: (name: string, planet: string) => `${planet} de ${name}`,
    angleMeaning: (planet: string, role: string, to: string, angle: string, theme: string) =>
      `${planet} puede llevar ${role} al ${angle} de ${to}, que habla de ${theme}.`,
    angleThemes: {
      ascendant: "la primera impresión y la forma de recibir al mundo",
      descendant: "la pareja y los vínculos de uno a uno",
      midheaven: "la vida pública, la reputación y el rumbo",
      ic: "el hogar, la familia y las raíces",
    },
    housesTitle: "En las casas de la otra persona",
    housesNote: `Los planetas de cada persona en las casas de la otra: las áreas de la vida de la otra que tocan y lo que aporta cada uno. Una casa con ${FOCUS_HOUSE} o más es un foco; las casas ${listOf(RELATIONSHIP_HOUSES.map(String), "y")} se leen como las que tocan el vínculo más de cerca.`,
    focusTag: "Foco",
    relationshipTag: "Casa del vínculo",
    angleTag: "Ángulo",
    angles: { ascendant: "Ascendente", midheaven: "Medio Cielo" },
    oppositeAngles: { ascendant: "Descendente", midheaven: "Fondo del Cielo (IC)" },
    angleOf: (name: string, angle: string) => `${angle} de ${name}`,
    onOpposite: (name: string, angle: string) => `en el ${angle} de ${name}`,
    onAnglesOf: (a: string, b: string) => `Planetas de ${a} en el Ascendente y el Medio Cielo de ${b}`,
    allAngleContacts: (count: number) => (count === 1 ? "1 contacto" : `Los ${count} contactos`),
    noAngleContacts: (a: string, b: string) =>
      `Ningún planeta de ${a} está cerca del Ascendente ni del Medio Cielo de ${b}.`,
    inHousesOf: (a: string, b: string) => `Planetas de ${a} en las casas de ${b}`,
    noHouses: (name: string, timeKnown: boolean) =>
      timeKnown
        ? `Las casas de ${name} necesitan un lugar de nacimiento.`
        : `Las casas de ${name} necesitan una hora de nacimiento.`,
  },
} as const satisfies Record<Language, unknown>;
