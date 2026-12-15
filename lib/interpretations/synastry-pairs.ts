/**
 * Personal synastry texts (#200): for the pairs among the personal planets, a text written for two
 * people, with each one's role built in (whose Sun, whose Moon). Shown instead of the shared core
 * (planet-pairs.ts) when one exists. Browser-safe.
 */
import { PLANET_ROLES } from "@/lib/glossary";
import type { Language } from "@/lib/language";
import { names } from "@/lib/page-copy";
import { synastryCopy } from "@/lib/synastry-copy";
import type { Planet, SynastryAngleContact, SynastryAspect } from "@/types";
import { orderedPair, pairCoreText, pairKey, pairTone, type PairKey, type PairTexts } from "./planet-pairs";

/**
 * A text for two people: `low` owns the pair's first planet in PAIR_PLANETS order and `high` the second
 * (for Sun-Moon, `low` is the Sun's owner). For a same-planet pair the two are interchangeable.
 */
type PersonalText = (low: string, high: string) => string;

/** The planets these texts cover: Sun, Moon, Mercury, Venus and Mars, the 15 pairs among them. */
export const PERSONAL_PLANETS: readonly Planet[] = ["Sun", "Moon", "Mercury", "Venus", "Mars"];

export const SYNASTRY_PAIRS: Partial<Record<PairKey, Record<Language, PairTexts<PersonalText>>>> = {
  "Sun-Sun": {
    en: {
      flowing: (a, b) =>
        `${a} and ${b} may see something of themselves in each other: similar aims and a similar spark, which can make it easy to cheer each other on.`,
      tense: (a, b) =>
        `${a} and ${b} may both want the spotlight, or steer in different directions. Making room for each one’s way of shining can turn rivalry into respect.`,
    },
    es: {
      flowing: (a, b) =>
        `${a} y ${b} pueden reconocerse: metas parecidas y una chispa parecida, que facilitan alentarse mutuamente.`,
      tense: (a, b) =>
        `${a} y ${b} pueden querer a la vez el protagonismo o tirar hacia rumbos distintos. Dejar espacio a la forma de brillar de cada cual puede convertir la rivalidad en respeto.`,
    },
  },
  "Sun-Moon": {
    en: {
      flowing: (sun, moon) =>
        `${sun}’s sense of purpose and ${moon}’s emotional needs tend to fit: ${sun} may light the way, and ${moon} may offer a place that feels like home.`,
      tense: (sun, moon) =>
        `What ${sun} is driven toward and what ${moon} needs to feel safe can pull apart. Noticing both, without ranking them, can make the bond wiser.`,
    },
    es: {
      flowing: (sun, moon) =>
        `El propósito de ${sun} y las necesidades emocionales de ${moon} suelen encajar: ${sun} puede marcar el rumbo, y ${moon} ofrecer un lugar que se siente como hogar.`,
      tense: (sun, moon) =>
        `Hacia donde quiere avanzar ${sun} y lo que ${moon} necesita para sentirse a salvo pueden tirar en direcciones distintas. Atender a las dos cosas, sin jerarquizarlas, puede hacer más sabio el vínculo.`,
    },
  },
  "Sun-Mercury": {
    en: {
      flowing: (sun, mercury) =>
        `${mercury} may put into words what ${sun} is reaching for, and ${sun} may give ${mercury}’s ideas a direction worth following.`,
      tense: (sun, mercury) =>
        `${mercury}’s questions and opinions may land on ${sun} as a challenge. Kept curious rather than critical, they can sharpen what ${sun} is aiming for.`,
    },
    es: {
      flowing: (sun, mercury) =>
        `${mercury} puede poner en palabras lo que ${sun} busca, y ${sun} puede dar a las ideas de ${mercury} un rumbo que vale la pena seguir.`,
      tense: (sun, mercury) =>
        `Las preguntas y opiniones de ${mercury} pueden sonarle a ${sun} como un desafío. Desde la curiosidad y no desde la crítica, pueden afinar lo que ${sun} persigue.`,
    },
  },
  "Sun-Venus": {
    en: {
      flowing: (sun, venus) =>
        `${venus} may warmly appreciate who ${sun} is, and ${sun} may bring out ${venus}’s ease and charm: affection that comes naturally.`,
      tense: (sun, venus) =>
        `What ${venus} enjoys and values may not always match what ${sun} is after. Small gestures of appreciation can bridge different tastes.`,
    },
    es: {
      flowing: (sun, venus) =>
        `${venus} puede apreciar con calidez quién es ${sun}, y ${sun} puede despertar la soltura y el encanto de ${venus}: un afecto que surge con naturalidad.`,
      tense: (sun, venus) =>
        `Lo que ${venus} disfruta y valora no siempre coincide con lo que busca ${sun}. Pequeños gestos de aprecio pueden tender puentes entre gustos distintos.`,
    },
  },
  "Sun-Mars": {
    en: {
      flowing: (sun, mars) =>
        `${mars} may fuel ${sun}’s plans with drive and courage, and ${sun} may give ${mars}’s energy a purpose: a pairing that likes to get things moving.`,
      tense: (sun, mars) =>
        `${mars}’s drive can feel to ${sun} like pressure or competition, and sparks may fly. Put into shared goals, that heat can push both forward.`,
    },
    es: {
      flowing: (sun, mars) =>
        `${mars} puede impulsar los planes de ${sun} con empuje y valentía, y ${sun} puede dar un propósito a la energía de ${mars}: una combinación a la que le gusta poner las cosas en marcha.`,
      tense: (sun, mars) =>
        `El empuje de ${mars} puede vivirse en ${sun} como presión o competencia, y pueden saltar chispas. Puesto al servicio de metas compartidas, ese calor puede hacer avanzar a las dos partes.`,
    },
  },
  "Moon-Moon": {
    en: {
      flowing: (a, b) =>
        `${a} and ${b} may feel at home with each other’s moods and rhythms: comfort that needs few words.`,
      tense: (a, b) =>
        `${a} and ${b} may need different things to feel safe, or react to the same moment in different ways. Asking rather than assuming helps each feel cared for.`,
    },
    es: {
      flowing: (a, b) =>
        `${a} y ${b} pueden sentirse en casa con los estados de ánimo y los ritmos de la otra persona: un bienestar que necesita pocas palabras.`,
      tense: (a, b) =>
        `${a} y ${b} pueden necesitar cosas distintas para sentirse a salvo, o reaccionar de forma distinta ante un mismo momento. Preguntar en vez de suponer ayuda a que cada cual reciba el cuidado que necesita.`,
    },
  },
  "Moon-Mercury": {
    en: {
      flowing: (moon, mercury) =>
        `${mercury} may find words for what ${moon} feels, and ${moon} may help ${mercury} hear what lies beneath the words: talk that comforts.`,
      tense: (moon, mercury) =>
        `${mercury}’s logic may meet ${moon}’s feelings at the wrong moment, and a remark may land harder than meant. Listening first can keep the conversation kind.`,
    },
    es: {
      flowing: (moon, mercury) =>
        `${mercury} puede encontrar palabras para lo que siente ${moon}, y ${moon} puede ayudar a ${mercury} a escuchar lo que hay detrás de las palabras: conversaciones que reconfortan.`,
      tense: (moon, mercury) =>
        `La lógica de ${mercury} puede toparse con las emociones de ${moon} en mal momento, y un comentario puede doler más de lo que pretendía. Escuchar primero ayuda a que la conversación siga siendo amable.`,
    },
  },
  "Moon-Venus": {
    en: {
      flowing: (moon, venus) =>
        `${venus} may offer the gentleness ${moon} needs, and ${moon} may return it with care: a tender, easy kind of affection.`,
      tense: (moon, venus) =>
        `${venus} may show affection in ways ${moon} doesn’t quite feel, or ${moon}’s moods may cloud ${venus}’s enjoyment. Saying what helps can close the gap.`,
    },
    es: {
      flowing: (moon, venus) =>
        `${venus} puede ofrecer la delicadeza que ${moon} necesita, y ${moon} puede devolverla con cuidado: un afecto tierno y sencillo.`,
      tense: (moon, venus) =>
        `${venus} puede mostrar el afecto de maneras que ${moon} no termina de sentir, o los estados de ánimo de ${moon} pueden nublar el disfrute de ${venus}. Decir qué ayuda puede acortar la distancia.`,
    },
  },
  "Moon-Mars": {
    en: {
      flowing: (moon, mars) =>
        `${mars} may stand up for ${moon} and bring warmth and initiative, and ${moon} may soften ${mars}’s edges: protective, lively energy.`,
      tense: (moon, mars) =>
        `${mars}’s directness can hit ${moon}’s feelings hard, and ${moon}’s reactions can stir ${mars} up. Slowing down before answering can turn heat into honesty.`,
    },
    es: {
      flowing: (moon, mars) =>
        `${mars} puede salir en defensa de ${moon} y aportar calidez e iniciativa, y ${moon} puede suavizar las aristas de ${mars}: una energía protectora y viva.`,
      tense: (moon, mars) =>
        `La franqueza de ${mars} puede golpear con fuerza las emociones de ${moon}, y las reacciones de ${moon} pueden encender a ${mars}. Tomarse un momento antes de responder puede convertir ese calor en sinceridad.`,
    },
  },
  "Mercury-Mercury": {
    en: {
      flowing: (a, b) =>
        `${a} and ${b} may think along similar lines: conversations that flow, jokes that land and ideas that grow when shared.`,
      tense: (a, b) =>
        `${a} and ${b} may reason in different ways and talk past each other, or dig in on the same point. Curiosity about the other’s logic can turn debate into discovery.`,
    },
    es: {
      flowing: (a, b) =>
        `${a} y ${b} pueden pensar en la misma línea: conversaciones que fluyen, bromas que se entienden e ideas que crecen al compartirlas.`,
      tense: (a, b) =>
        `${a} y ${b} pueden razonar de formas distintas y no llegar a entenderse, o aferrarse al mismo punto. La curiosidad por la lógica de la otra persona puede convertir el debate en descubrimiento.`,
    },
  },
  "Mercury-Venus": {
    en: {
      flowing: (mercury, venus) =>
        `${mercury} may know how to say the kind thing to ${venus}, and ${venus} may enjoy ${mercury}’s mind: easy, pleasant talk and shared tastes.`,
      tense: (mercury, venus) =>
        `${mercury}’s frankness may jar with ${venus}’s wish for harmony, or ${venus} may smooth over what ${mercury} wants to discuss. Kind honesty serves both.`,
    },
    es: {
      flowing: (mercury, venus) =>
        `${mercury} puede saber decirle a ${venus} lo amable, y ${venus} puede disfrutar de la mente de ${mercury}: conversaciones agradables y gustos compartidos.`,
      tense: (mercury, venus) =>
        `La franqueza de ${mercury} puede chocar con el deseo de armonía de ${venus}, o ${venus} puede suavizar lo que ${mercury} quiere hablar. Una sinceridad amable sirve a las dos partes.`,
    },
  },
  "Mercury-Mars": {
    en: {
      flowing: (mercury, mars) =>
        `${mars} may turn ${mercury}’s ideas into action, and ${mercury} may help ${mars} think before charging ahead: a quick, decisive team.`,
      tense: (mercury, mars) =>
        `${mars} may hear ${mercury}’s words as a challenge, and ${mercury} may find ${mars} too blunt. Arguments can heat up fast; taking turns can keep them useful.`,
    },
    es: {
      flowing: (mercury, mars) =>
        `${mars} puede convertir en acción las ideas de ${mercury}, y ${mercury} puede ayudar a ${mars} a pensar antes de lanzarse: un equipo ágil y resolutivo.`,
      tense: (mercury, mars) =>
        `${mars} puede oír las palabras de ${mercury} como un desafío, y ${mercury} puede encontrar demasiada brusquedad en ${mars}. Las discusiones pueden calentarse rápido; respetar los turnos ayuda a que sean útiles.`,
    },
  },
  "Venus-Venus": {
    en: {
      flowing: (a, b) =>
        `${a} and ${b} may enjoy the same things and show affection in similar ways: shared pleasures and an easy sense of being appreciated.`,
      tense: (a, b) =>
        `${a} and ${b} may value different things or show affection in different ways. Learning the other’s idea of a kind gesture can make both feel valued.`,
    },
    es: {
      flowing: (a, b) =>
        `${a} y ${b} pueden disfrutar de las mismas cosas y mostrar el afecto de forma parecida: placeres compartidos y un aprecio que fluye sin esfuerzo.`,
      tense: (a, b) =>
        `${a} y ${b} pueden valorar cosas distintas o mostrar el afecto de maneras diferentes. Aprender qué gesto amable espera la otra persona puede hacer que el aprecio llegue a las dos partes.`,
    },
  },
  "Venus-Mars": {
    en: {
      flowing: (venus, mars) =>
        `${mars} may go after what ${venus} enjoys, and ${venus} may welcome ${mars}’s warmth and boldness: attraction, or simply a lively, playful energy.`,
      tense: (venus, mars) =>
        `${mars} may move faster or more bluntly than ${venus} likes, and ${venus} may feel pushed while ${mars} feels held back. The pull between them can also be exciting.`,
    },
    es: {
      flowing: (venus, mars) =>
        `${mars} puede ir tras lo que ${venus} disfruta, y ${venus} puede acoger la calidez y el atrevimiento de ${mars}: atracción, o sencillamente una energía viva y juguetona.`,
      tense: (venus, mars) =>
        `${mars} puede ir más rápido o con más brusquedad de lo que ${venus} desea, y ${venus} puede sentir presión mientras ${mars} siente freno. La tensión entre las dos partes también puede resultar estimulante.`,
    },
  },
  "Mars-Mars": {
    en: {
      flowing: (a, b) =>
        `${a} and ${b} may share a pace and a way of going after things: energy that builds when both push in the same direction.`,
      tense: (a, b) =>
        `${a} and ${b} may both want to lead, or go about things in clashing ways, and tempers can flare. Friendly competition can turn the heat into momentum.`,
    },
    es: {
      flowing: (a, b) =>
        `${a} y ${b} pueden compartir un ritmo y una forma de ir tras las cosas: una energía que crece cuando empujan en la misma dirección.`,
      tense: (a, b) =>
        `${a} y ${b} pueden querer llevar la iniciativa a la vez, o actuar de formas que chocan, y los ánimos pueden encenderse. Una competencia amistosa puede convertir ese calor en impulso.`,
    },
  },
};

/**
 * What a contact between two people can mean: the personal text for its pair when there is one, worded
 * with their names, otherwise the shared core text (the aspect line above it already names both).
 */
export function synastryPairText(
  contact: Pick<SynastryAspect, "planetA" | "planetB" | "aspect">,
  nameA: string,
  nameB: string,
  language: Language
): string | undefined {
  const { planetA, planetB, aspect } = contact;
  const tone = pairTone(aspect.type, planetA, planetB);
  const personal = SYNASTRY_PAIRS[pairKey(planetA, planetB)]?.[language][tone];
  if (personal) {
    // The first person's planet is the pair's first one, or the pair is one planet twice.
    const aFirst = orderedPair(planetA, planetB)[0] === planetA;
    return aFirst ? personal(nameA, nameB) : personal(nameB, nameA);
  }
  return pairCoreText(planetA, planetB, tone, language);
}

/**
 * What a planet on the other person's Ascendant or Midheaven can mean (#312), composed from what the planet brings
 * (PLANET_ROLES) and what the angle it stands on speaks of: a conjunction is on the angle itself, an opposition on the
 * angle across (the Descendant or the IC). Worded around the angle, not a house, so it holds in any house system.
 * `from` owns the planet; `to` owns the angle.
 */
export function synastryAngleText(
  { planet, angle, aspect }: Pick<SynastryAngleContact, "planet" | "angle" | "aspect">,
  from: string,
  to: string,
  language: Language
): string {
  const t = synastryCopy[language];
  const across = aspect.type === "opposition";
  const point = angle === "ascendant" ? (across ? "descendant" : "ascendant") : across ? "ic" : "midheaven";
  return t.angleMeaning(
    t.planetOf(from, names[language](planet)),
    PLANET_ROLES[planet][language],
    to,
    across ? t.oppositeAngles[angle] : t.angles[angle],
    t.angleThemes[point]
  );
}
