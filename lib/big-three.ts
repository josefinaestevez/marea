/**
 * A short, hand-written text for the Sun, Moon and Ascendant in each sign (#206), shown under the Big
 * Three in the birth chart's "At a glance" panel. Written once, never sent to a model. Each text is
 * worded for the reader ("you", tú) or, with `forSelf` false, for someone else's details ("they",
 * third person), as the rest of the chart is. Tendencies the reader may recognise, never a verdict.
 * The solar return reuses the Ascendant and Moon texts with its own "this year" lead-in (#207).
 * Browser-safe.
 */
import type { Language } from "@/lib/language";
import { toZodiacDegree } from "@/lib/natal/format";
import { ZODIAC_SIGNS } from "@/lib/zodiac";
import type { ChartView, ZodiacSign } from "@/types";

/** The three points, keyed as the panel labels them. */
export type BigThreePoint = "Sun" | "Moon" | "ascendant";

export const BIG_THREE_POINTS: readonly BigThreePoint[] = ["Sun", "Moon", "ascendant"];

/** English words that change with whose chart it is: "you" for the reader, "they" for someone else. */
interface EnglishWords {
  /** Subject: you / they. */
  you: string;
  You: string;
  /** Object: you / them. */
  them: string;
  your: string;
  Your: string;
  yourself: string;
}

/** Spanish words that change with whose chart it is: tú for the reader, third person for someone else. */
interface SpanishWords {
  /** te / le */
  te: string;
  /** Reflexive: te / se */
  se: string;
  /** tu / su */
  tu: string;
  Tu: string;
  /** The reader's form, or someone else's: p("sueles", "suele"). */
  p: (self: string, other: string) => string;
}

const WORDS = {
  en: (self: boolean): EnglishWords =>
    self
      ? { you: "you", You: "You", them: "you", your: "your", Your: "Your", yourself: "yourself" }
      : { you: "they", You: "They", them: "them", your: "their", Your: "Their", yourself: "themselves" },
  es: (self: boolean): SpanishWords => ({
    te: self ? "te" : "le",
    se: self ? "te" : "se",
    tu: self ? "tu" : "su",
    Tu: self ? "Tu" : "Su",
    p: (forReader, forOther) => (self ? forReader : forOther),
  }),
};

type SignTexts = Record<ZodiacSign, { en: (w: EnglishWords) => string; es: (w: SpanishWords) => string }>;

/** Purpose and what lights someone up. */
const SUN: SignTexts = {
  Aries: {
    en: (w) =>
      `${w.You} may feel most like ${w.yourself} when there is something to start or a challenge to meet, and acting on an impulse can come more naturally than waiting. Where does that directness serve ${w.them}, and where might a pause help?`,
    es: (w) =>
      `Empezar algo o aceptar un reto puede ser lo que más ${w.te} enciende, y actuar por impulso ${w.te} sale más natural que esperar. ¿Dónde ${w.te} sirve esa franqueza, y dónde podría ayudar${w.te} una pausa?`,
  },
  Taurus: {
    en: (w) =>
      `${w.You} may build ${w.your} sense of self slowly and steadily, around what feels solid, beautiful and worth keeping. Calm and patience can be real strengths; what happens when change asks ${w.them} to move faster than ${w.you} would like?`,
    es: (w) =>
      `${w.Tu} manera de ser suele construirse despacio y con constancia, alrededor de lo que se siente sólido, bonito y digno de conservar. La calma y la paciencia pueden ser fortalezas reales; ¿qué pasa cuando un cambio ${w.te} pide ir más deprisa de lo que ${w.p("quisieras", "quisiera")}?`,
  },
  Gemini: {
    en: (w) =>
      `Curiosity may be close to the center of who ${w.you} are: new ideas, conversations and the chance to learn a little of everything tend to give ${w.them} energy. Which threads are worth following further, and which are fine to let go?`,
    es: (w) =>
      `La curiosidad puede estar en el centro de ${w.p("quién eres", "quién es")}: las ideas nuevas, las conversaciones y la oportunidad de aprender un poco de todo suelen dar${w.te} energía. ¿Qué hilos merece la pena seguir más a fondo, y cuáles se pueden soltar?`,
  },
  Cancer: {
    en: (w) =>
      `Caring for the people and places that feel like home can be where ${w.you} find ${w.your} purpose, and ${w.you} may sense moods before anyone names them. Who looks after ${w.them} while ${w.you} look after others?`,
    es: (w) =>
      `Cuidar de las personas y los lugares que se sienten como hogar puede ser donde ${w.p("encuentras", "encuentra")} ${w.tu} propósito, y quizá ${w.p("percibes", "percibe")} los estados de ánimo antes de que nadie los nombre. ¿Quién ${w.te} cuida mientras ${w.p("cuidas", "cuida")} de los demás?`,
  },
  Leo: {
    en: (w) =>
      `${w.You} may come alive when ${w.you} can create, play and be seen for what ${w.you} bring, and warmth toward others often comes easily. What helps ${w.them} shine without needing the applause?`,
    es: (w) =>
      `Crear, jugar y que se vea lo que ${w.p("aportas", "aporta")} puede ser lo que más vida ${w.te} da, y la calidez con los demás suele salir${w.te} sin esfuerzo. ¿Qué ${w.te} ayuda a brillar sin necesitar el aplauso?`,
  },
  Virgo: {
    en: (w) =>
      `${w.You} may find meaning in being useful: noticing what could work better and quietly making it so. That eye for detail is a gift; can it be gentle with ${w.your} own efforts too?`,
    es: (w) =>
      `Ser de utilidad puede dar${w.te} sentido: notar qué podría funcionar mejor y mejorarlo sin hacer ruido. Ese ojo para el detalle es un don; ¿puede ser amable también con ${w.tu}s propios esfuerzos?`,
  },
  Libra: {
    en: (w) =>
      `${w.You} may feel most like ${w.yourself} in good company, weighing both sides and looking for what is fair and graceful. Keeping the peace can be a talent; where might ${w.your} own view deserve as much room as everyone else’s?`,
    es: (w) =>
      `Puede que ${w.p("te sientas", "se sienta")} más a gusto en buena compañía, sopesando las dos partes y buscando lo justo y lo armonioso. Mantener la paz puede ser un talento; ¿dónde merecería ${w.tu} propia opinión tanto espacio como la de los demás?`,
  },
  Scorpio: {
    en: (w) =>
      `${w.You} may be drawn to depth over surface, and to the parts of life most people would rather not look at. Intensity and loyalty can run strong; what helps ${w.them} trust enough to let others in?`,
    es: (w) =>
      `Puede que ${w.te} atraiga más la profundidad que la superficie, y las partes de la vida que mucha gente prefiere no mirar. La intensidad y la lealtad pueden ser fuertes; ¿qué ${w.te} ayuda a confiar lo suficiente para dejar entrar a otras personas?`,
  },
  Sagittarius: {
    en: (w) =>
      `${w.You} may feel most alive when exploring, whether that means travel, big questions or a new way of seeing things. Honesty and hope can carry ${w.them} far; what is ${w.your} next horizon?`,
    es: (w) =>
      `Explorar puede ser lo que más vida ${w.te} da, ya sea viajar, hacerse grandes preguntas o descubrir otra manera de ver las cosas. La sinceridad y la esperanza pueden llevar${w.te} lejos; ¿cuál es ${w.tu} próximo horizonte?`,
  },
  Capricorn: {
    en: (w) =>
      `${w.You} may find ${w.your} footing in long-term goals and steady effort, building something that lasts. Responsibility can come early; where is there room to rest, or to enjoy the climb as well as the summit?`,
    es: (w) =>
      `Los objetivos a largo plazo y el esfuerzo constante pueden ser donde ${w.p("encuentras", "encuentra")} ${w.tu} sitio, construyendo algo que dure. La responsabilidad puede llegar pronto; ¿dónde hay espacio para descansar, o para disfrutar del camino además de la cima?`,
  },
  Aquarius: {
    en: (w) =>
      `${w.You} may feel most like ${w.yourself} when thinking independently, among friends and causes that look ahead. An independent streak can sit alongside real care for the group; where do the two meet?`,
    es: (w) =>
      `Puede que ${w.p("te sientas", "se sienta")} más a gusto pensando por ${w.tu} cuenta, con amistades y causas que miran hacia delante. Un lado independiente puede convivir con un interés sincero por el grupo; ¿dónde se encuentran los dos?`,
  },
  Pisces: {
    en: (w) =>
      `${w.You} may sense more than ${w.you} can easily say, moved by imagination, compassion and the feeling that everything is connected. That openness is a gift; what helps ${w.them} keep ${w.your} own shape among other people?`,
    es: (w) =>
      `Puede que ${w.p("percibas", "perciba")} más de lo que es fácil decir, con mucha imaginación, compasión y la sensación de que todo está conectado. Esa apertura es un don; ¿qué ${w.te} ayuda a no perder${w.se} entre los demás?`,
  },
};

/** Emotional needs and what brings comfort. */
const MOON: SignTexts = {
  Aries: {
    en: (w) =>
      `Feelings may arrive fast and leave just as fast, and ${w.you} may need room to act on them rather than sit with them. What helps ${w.them} let off steam without burning bridges?`,
    es: (w) =>
      `Las emociones pueden llegar deprisa y marcharse igual de rápido, y quizá ${w.p("necesites", "necesite")} espacio para actuar en lugar de darles vueltas. ¿Qué ${w.te} ayuda a desahogar${w.se} sin quemar puentes?`,
  },
  Taurus: {
    en: (w) =>
      `${w.You} may feel safest with routine, good food, physical comfort and people who stay. Change can take time to settle; what small, steady things bring ${w.them} back to calm?`,
    es: (w) =>
      `Puede que ${w.p("te sientas", "se sienta")} más a salvo con la rutina, la buena comida, el bienestar físico y las personas que se quedan. Los cambios pueden tardar en asentarse; ¿qué pequeñas cosas constantes ${w.te} devuelven la calma?`,
  },
  Gemini: {
    en: (w) =>
      `Talking things through may be how ${w.you} make sense of what ${w.you} feel, and a restless mind can need variety to settle. Do ${w.you} sometimes think about a feeling instead of feeling it?`,
    es: (w) =>
      `Hablar de las cosas puede ser ${w.tu} manera de entender lo que ${w.p("sientes", "siente")}, y una mente inquieta puede necesitar variedad para calmarse. ¿A veces ${w.p("piensas", "piensa")} en una emoción en lugar de sentirla?`,
  },
  Cancer: {
    en: (w) =>
      `Home, family and a few close bonds may matter deeply, and ${w.you} may pick up on other people’s moods very easily. A safe place to retreat to can help; who and what makes ${w.them} feel at home?`,
    es: (w) =>
      `El hogar, la familia y unos pocos vínculos cercanos pueden importar${w.te} mucho, y quizá ${w.p("captas", "capta")} el ánimo de los demás con mucha facilidad. Tener un refugio puede ayudar; ¿con quién y dónde ${w.p("te sientes", "se siente")} en casa?`,
  },
  Leo: {
    en: (w) =>
      `${w.You} may need to feel appreciated and to give warmth openly, and a little play or creativity can lift ${w.your} mood. What helps ${w.them} feel valued on the days nobody is watching?`,
    es: (w) =>
      `Puede que ${w.p("necesites", "necesite")} sentir que se ${w.te} valora y dar cariño abiertamente, y un poco de juego o creatividad puede levantar${w.te} el ánimo. ¿Qué ${w.te} ayuda a sentir que ${w.p("importas", "importa")} los días en que nadie mira?`,
  },
  Virgo: {
    en: (w) =>
      `${w.You} may feel calmer when things are in order and ${w.you} can be useful, and worry can show up as a need to fix things. What would it be like to let a feeling stay untidy for a while?`,
    es: (w) =>
      `Puede que ${w.p("te sientas", "se sienta")} con más calma cuando las cosas están en orden y ${w.p("puedes", "puede")} ser de ayuda, y la preocupación puede aparecer como ganas de arreglarlo todo. ¿Cómo sería dejar que una emoción esté desordenada un rato?`,
  },
  Libra: {
    en: (w) =>
      `Harmony around ${w.them} may matter a lot to how ${w.you} feel inside, and ${w.you} may settle best in good company. When keeping the peace costs ${w.your} own needs, what would ${w.you} ask for?`,
    es: (w) =>
      `La armonía a ${w.tu} alrededor puede influir mucho en cómo ${w.p("te sientes", "se siente")} por dentro, y quizá ${w.p("encuentras", "encuentra")} la calma en buena compañía. Cuando mantener la paz cuesta ${w.tu}s propias necesidades, ¿qué ${w.p("pedirías", "pediría")}?`,
  },
  Scorpio: {
    en: (w) =>
      `Feelings may run deep and private, and trust may be given slowly but completely. What helps ${w.them} feel safe enough to show what is underneath?`,
    es: (w) =>
      `Las emociones pueden ser profundas y reservadas, y la confianza quizá se da despacio pero por completo. ¿Qué ${w.te} ayuda a sentir la seguridad suficiente para mostrar lo que hay debajo?`,
  },
  Sagittarius: {
    en: (w) =>
      `${w.You} may need space, movement and something to look forward to, and humor can be how ${w.you} get through hard days. Does optimism ever skip past a feeling that needs attention?`,
    es: (w) =>
      `Puede que ${w.p("necesites", "necesite")} espacio, movimiento y algo que esperar con ilusión, y el humor puede ser ${w.tu} manera de atravesar los días difíciles. ¿A veces el optimismo pasa por encima de una emoción que pide atención?`,
  },
  Capricorn: {
    en: (w) =>
      `${w.You} may hold feelings in and look after them quietly, finding comfort in being capable and in control. Who are the people ${w.you} can be less strong with?`,
    es: (w) =>
      `Quizá ${w.p("guardas", "guarda")} las emociones para ${w.p("ti", "sí")} y las ${w.p("cuidas", "cuida")} en silencio, y ${w.p("encuentras", "encuentra")} consuelo en sentir que todo está bajo control. ¿Con quién ${w.p("puedes", "puede")} permitir${w.se} no ser tan fuerte?`,
  },
  Aquarius: {
    en: (w) =>
      `${w.You} may need room to be ${w.yourself} and to step back from feelings to understand them, and friendship can be a real source of comfort. When does a little distance help, and when does it keep others out?`,
    es: (w) =>
      `Puede que ${w.p("necesites", "necesite")} espacio para ser ${w.p("tú", "quien es")} y tomar distancia de las emociones para entenderlas, y la amistad puede ser un consuelo real. ¿Cuándo ayuda un poco de distancia, y cuándo deja fuera a los demás?`,
  },
  Pisces: {
    en: (w) =>
      `${w.You} may absorb the feelings around ${w.them} easily, and need quiet, music or time alone to come back to ${w.yourself}. What helps ${w.them} tell ${w.your} own feelings from other people’s?`,
    es: (w) =>
      `Puede que ${w.p("absorbas", "absorba")} con facilidad las emociones de ${w.tu} alrededor, y ${w.p("necesites", "necesite")} silencio, música o tiempo a solas para reencontrar${w.se}. ¿Qué ${w.te} ayuda a distinguir lo que ${w.p("sientes", "siente")} de lo que sienten los demás?`,
  },
};

/** How someone meets the world and comes across at first. */
const ASCENDANT: SignTexts = {
  Aries: {
    en: (w) =>
      `${w.You} may meet the world head-on, coming across as direct, quick and ready to act. Others may see courage first; what happens when a situation calls for patience?`,
    es: (w) =>
      `Quizá ${w.p("afrontas", "afronta")} el mundo de frente, con una primera impresión directa, rápida y con ganas de actuar. Puede que los demás vean primero el valor; ¿qué pasa cuando una situación pide paciencia?`,
  },
  Taurus: {
    en: (w) =>
      `${w.You} may come across as calm, steady and unhurried, someone others find easy to be around. New situations may go better at ${w.your} own pace; what helps ${w.them} take that time?`,
    es: (w) =>
      `Quizá ${w.p("transmites", "transmite")} calma, constancia y una manera de hacer sin prisas que a los demás les resulta fácil de llevar. Las situaciones nuevas pueden ir mejor a ${w.tu} ritmo; ¿qué ${w.te} ayuda a dar${w.se} ese tiempo?`,
  },
  Gemini: {
    en: (w) =>
      `${w.You} may come across as quick, chatty and curious, meeting new people with questions and ideas. First impressions may be lively; what do people learn about ${w.them} once the conversation slows down?`,
    es: (w) =>
      `Quizá ${w.p("das", "da")} una primera impresión ágil, curiosa y con ganas de conversar, y ${w.p("recibes", "recibe")} a la gente nueva con preguntas e ideas. ¿Qué descubren los demás de ${w.p("ti", "esta persona")} cuando la conversación se calma?`,
  },
  Cancer: {
    en: (w) =>
      `${w.You} may meet the world with care and some caution: warm once ${w.you} feel safe, and protective of those close to ${w.them}. What helps ${w.them} feel at home somewhere new?`,
    es: (w) =>
      `Quizá ${w.p("te acercas", "se acerca")} al mundo con cariño y algo de cautela: con calidez cuando ${w.p("te sientes", "se siente")} a salvo, y con ganas de proteger a quien ${w.p("tienes", "tiene")} cerca. ¿Qué ${w.te} ayuda a sentir${w.se} en casa en un sitio nuevo?`,
  },
  Leo: {
    en: (w) =>
      `${w.You} may come across as warm, open and easy to notice, often lighting up a room without trying. How does it feel when others expect that light all the time?`,
    es: (w) =>
      `Quizá ${w.p("transmites", "transmite")} calidez y apertura, y ${w.p("llamas", "llama")} la atención sin buscarlo, alegrando el ambiente. ¿Cómo ${w.te} sienta que los demás esperen esa luz todo el tiempo?`,
  },
  Virgo: {
    en: (w) =>
      `${w.You} may come across as thoughtful, modest and attentive, noticing details others miss. Others may see someone capable first; where does ${w.your} gentler side show?`,
    es: (w) =>
      `Quizá ${w.p("transmites", "transmite")} reflexión, discreción y atención, y ${w.p("notas", "nota")} detalles que a otros se les escapan. Puede que primero se vea ${w.tu} capacidad; ¿dónde se muestra ${w.tu} lado más tierno?`,
  },
  Libra: {
    en: (w) =>
      `${w.You} may meet the world with charm and tact, easy to talk to and keen to keep things pleasant. Others may find ${w.them} agreeable; how does it show when ${w.you} disagree?`,
    es: (w) =>
      `Quizá ${w.p("recibes", "recibe")} al mundo con encanto y tacto, con facilidad para conversar y ganas de que todo vaya bien. Puede que a los demás ${w.p("les resultes", "les resulte")} agradable; ¿cómo se nota cuando no ${w.p("estás", "está")} de acuerdo?`,
  },
  Scorpio: {
    en: (w) =>
      `${w.You} may come across as intense, private or hard to read at first, taking in more than ${w.you} show. What helps ${w.them} decide who to open up to?`,
    es: (w) =>
      `Quizá ${w.p("das", "da")} una primera impresión intensa, reservada o difícil de leer, y ${w.p("captas", "capta")} más de lo que ${w.p("muestras", "muestra")}. ¿Qué ${w.te} ayuda a decidir con quién abrir${w.se}?`,
  },
  Sagittarius: {
    en: (w) =>
      `${w.You} may meet the world with openness, humor and a sense of adventure, coming across as frank and easy to like. Where might that frankness need a softer edge?`,
    es: (w) =>
      `Quizá ${w.p("recibes", "recibe")} al mundo con apertura, humor y espíritu aventurero, con una primera impresión franca y cercana. ¿Dónde podría necesitar esa franqueza un tono más suave?`,
  },
  Capricorn: {
    en: (w) =>
      `${w.You} may come across as composed, serious or older than ${w.your} years, someone others rely on. What do people see when ${w.you} let ${w.yourself} relax?`,
    es: (w) =>
      `Quizá ${w.p("transmites", "transmite")} serenidad, seriedad o más madurez de la esperada, y los demás ${w.p("cuentan contigo", "cuentan con esta persona")}. ¿Qué ven los demás cuando ${w.p("te permites", "se permite")} relajar${w.se}?`,
  },
  Aquarius: {
    en: (w) =>
      `${w.You} may come across as original, friendly and a little hard to pin down, meeting people as equals. Others may see an independent spirit first; what lets someone get closer?`,
    es: (w) =>
      `Quizá ${w.p("das", "da")} una primera impresión original, amable y algo difícil de encasillar, y ${w.p("tratas", "trata")} a la gente de igual a igual. Puede que primero se vea un espíritu independiente; ¿qué hace falta para acercarse más?`,
  },
  Pisces: {
    en: (w) =>
      `${w.You} may come across as gentle, dreamy or easy to confide in, taking on the tone of the people around ${w.them}. What helps ${w.them} stay ${w.yourself} in a crowded room?`,
    es: (w) =>
      `Quizá ${w.p("transmites", "transmite")} dulzura, un aire soñador y la sensación de que se ${w.te} puede contar cualquier cosa, y ${w.p("te contagias", "se contagia")} del tono de quien ${w.p("tienes", "tiene")} alrededor. ¿Qué ${w.te} ayuda a seguir ${w.p("siendo tú", "siendo quien es")} en una sala llena de gente?`,
  },
};

const TEXTS: Record<BigThreePoint, SignTexts> = { Sun: SUN, Moon: MOON, ascendant: ASCENDANT };

/** The text for a Big Three point in a sign; `forSelf` false words it for someone else's details. */
export function bigThreeText(point: BigThreePoint, sign: ZodiacSign, language: Language, forSelf = true): string {
  const texts = TEXTS[point][sign];
  return language === "es" ? texts.es(WORDS.es(forSelf)) : texts.en(WORDS.en(forSelf));
}

/**
 * How far the Moon can be from its noon position at either end of the birth day: its fastest daily
 * motion, about 15.4°, halved. Without a birth time the chart uses local noon (lib/natal/time-sensitive.ts).
 */
export const MOON_HALF_DAY_DEGREES = 7.7;

/**
 * Without a birth time, the sign the Moon may have been in instead of the one shown, when it was close
 * enough to a sign boundary at noon to cross it that day; otherwise null.
 */
export function moonAlternativeSign(chart: ChartView): ZodiacSign | null {
  if (chart.birthTimeKnown) return null;
  const moon = chart.planets.find((p) => p.planet === "Moon");
  if (!moon) return null;
  const { sign, degrees, minutes } = toZodiacDegree(moon.longitude);
  const inSign = degrees + minutes / 60;
  const index = ZODIAC_SIGNS.indexOf(sign);
  if (inSign < MOON_HALF_DAY_DEGREES) return ZODIAC_SIGNS[(index + 11) % 12];
  if (inSign > 30 - MOON_HALF_DAY_DEGREES) return ZODIAC_SIGNS[(index + 1) % 12];
  return null;
}

/** Headings and notes around the texts. Sign names come in already translated. */
export const bigThreeCopy = {
  en: {
    /** "Sun in Gemini", "Moon in Pisces", "Libra rising". */
    heading: (point: BigThreePoint, sign: string) => (point === "ascendant" ? `${sign} rising` : `${point} in ${sign}`),
    moonMayDiffer: (sign: string) =>
      `Without a birth time, the Moon may have been in ${sign} instead, so read this one lightly.`,
  },
  es: {
    heading: (point: BigThreePoint, sign: string) =>
      `${{ Sun: "Sol", Moon: "Luna", ascendant: "Ascendente" }[point]} en ${sign}`,
    moonMayDiffer: (sign: string) =>
      `Sin hora de nacimiento, la Luna podría haber estado en ${sign}, así que tómalo como algo orientativo.`,
  },
} satisfies Record<Language, unknown>;
