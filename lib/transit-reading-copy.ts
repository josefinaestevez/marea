/**
 * The short written reading under each transit card's line: what is happening, in plain words, how it
 * may feel, something small to try or notice, and how long it tends to last. Built from hand-written
 * pieces (the moving planet, the natal planet, the kind of angle), with whole paragraphs for the big
 * life transits (Saturn and Jupiter returning to their own place). Spanish is written as Spanish, from
 * Spain, with "tú". Possibilities, not predictions (the shared voice guide).
 *
 * For someone else's reading (`self` false) the text speaks about "this person" and leaves out the
 * suggestion, which is the reader's to make.
 */
import type { Language } from "@/lib/language";
import { names } from "@/lib/page-copy";
import { SIGN_STYLES } from "@/lib/glossary";
import { houseTheme, ordinal } from "@/lib/natal/interpretations";
import type { AspectType, Planet, ZodiacSign } from "@/types";

type Family = "meeting" | "easy" | "tense";

const FAMILY: Record<AspectType, Family> = {
  conjunction: "meeting",
  sextile: "easy",
  trine: "easy",
  square: "tense",
  opposition: "tense",
};

/** The natal planets transits are read against. */
type NatalPlanet = Extract<Planet, "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn">;

type Pieces = {
  /** What the moving planet brings now. */
  brings: Record<Planet, string>;
  /** What the natal planet stands for, for the reader and for someone else. */
  natal: { self: Record<NatalPlanet, string>; other: Record<NatalPlanet, string> };
  /** "Saturn sits right on your natal Venus", from the moving and natal planets' names. */
  where: Record<AspectType, (moving: string, natal: string, self: boolean) => string>;
  /** Joins what the planet brings with what the natal planet stands for. */
  meets: Record<AspectType, (brings: string, natal: string) => string>;
  /** How it may feel, by moving planet and kind of angle. */
  feel: Record<Planet, Record<Family, string>>;
  /** Something small to try or notice, by natal planet and kind of angle (the reader's own only). */
  try: Record<NatalPlanet, Record<Family, string>>;
  /** How long it tends to last, by moving planet. */
  lasts: Record<Planet, string>;
  /**
   * The one-line gist for Start here (#290), from what the planet brings (capitalised; `plural` unless it is one
   * thing, like the Moon's "a passing mood") and the natal planet's area.
   */
  gist: Record<Family, (brings: string, natal: string, plural: boolean) => string>;
  /** How long it tends to last, in a few words, for Start here. */
  pace: Record<Planet, string>;
  /** Whole paragraphs for the big life transits, for the reader and for someone else. */
  special: Partial<Record<`${Planet}|${AspectType}|${Planet}`, { self: string; other: string }>>;
};

const en: Pieces = {
  brings: {
    Sun: "attention and energy",
    Moon: "a passing mood",
    Mercury: "thoughts, talks and messages",
    Venus: "warmth, pleasure and the wish for connection",
    Mars: "drive, heat and some impatience",
    Jupiter: "growth, openings and optimism",
    Saturn: "limits, tests and a call to commit",
    Uranus: "surprise, change and an urge for freedom",
    Neptune: "dreams, sensitivity and some fog",
    Pluto: "pressure, depth and change from the roots",
  },
  natal: {
    self: {
      Sun: "your sense of who you are and where you're heading",
      Moon: "your feelings and what makes you feel safe",
      Mercury: "the way you think and speak",
      Venus: "the way you love and what you value",
      Mars: "the way you act and go after what you want",
      Jupiter: "your sense of what's possible",
      Saturn: "your sense of duty and your limits",
    },
    other: {
      Sun: "this person's sense of who they are and where they're heading",
      Moon: "this person's feelings and what makes them feel safe",
      Mercury: "the way this person thinks and speaks",
      Venus: "the way this person loves and what they value",
      Mars: "the way this person acts and goes after what they want",
      Jupiter: "this person's sense of what's possible",
      Saturn: "this person's sense of duty and their limits",
    },
  },
  where: {
    conjunction: (moving, natal, self) =>
      `${moving} is sitting right on ${self ? "your" : "this person's"} natal ${natal}.`,
    sextile: (moving, natal, self) =>
      `${moving} makes a light, friendly angle to ${self ? "your" : "this person's"} natal ${natal}.`,
    trine: (moving, natal, self) =>
      `${moving} makes an easy angle to ${self ? "your" : "this person's"} natal ${natal}.`,
    square: (moving, natal, self) =>
      `${moving} makes a tense angle to ${self ? "your" : "this person's"} natal ${natal}.`,
    opposition: (moving, natal, self) => `${moving} sits opposite ${self ? "your" : "this person's"} natal ${natal}.`,
  },
  meets: {
    conjunction: (brings, natal) => `It brings ${brings} straight to ${natal}.`,
    sextile: (brings, natal) => `It brings ${brings}, which can help ${natal} if it's met halfway.`,
    trine: (brings, natal) => `It brings ${brings}, which can flow easily into ${natal}.`,
    square: (brings, natal) => `It brings ${brings}, which can rub against ${natal}.`,
    opposition: (brings, natal) => `It brings ${brings}, which can pull against ${natal}, often through other people.`,
  },
  feel: {
    Sun: {
      meeting: "It can feel like a spotlight: more visible, more awake to what matters.",
      easy: "Things may feel a little lighter and more natural.",
      tense: "It can feel like a nudge to stop and adjust, sometimes with a flash of frustration.",
    },
    Moon: {
      meeting: "Feelings may rise to the surface quickly, then settle again.",
      easy: "A soft, easy mood that can make the day feel kinder.",
      tense: "Moods may swing or feel touchy for a few hours.",
    },
    Mercury: {
      meeting: "The mind may be busy: more ideas, more conversations, more to sort through.",
      easy: "Words may come more easily, and a talk can clear something up.",
      tense: "Misunderstandings or racing thoughts are possible, so things may need saying twice.",
    },
    Venus: {
      meeting: "Closeness, beauty and small pleasures may feel more inviting.",
      easy: "Kindness may come easily, from others and toward them.",
      tense: "It can stir up longing, or a sense of giving more than comes back.",
    },
    Mars: {
      meeting: "Energy may run high, with less patience than usual.",
      easy: "A good push for getting things moving, without much resistance.",
      tense: "Irritation or friction can flare up quickly, and that heat can also show what matters.",
    },
    Jupiter: {
      meeting: "It can feel like more room: more confidence, more appetite, sometimes too much.",
      easy: "Doors may open a little more easily than usual.",
      tense: "Wanting more, or promising more, than there is time for is possible.",
    },
    Saturn: {
      meeting: "It can feel heavy or serious, and it often asks for a clear decision.",
      easy: "Steady effort may pay off, and structure can feel supportive rather than tight.",
      tense:
        "Things may move slower than hoped, or a limit becomes hard to ignore. That slowness can show what is worth building.",
    },
    Uranus: {
      meeting: "Restlessness or sudden change is possible, along with a wish to break a pattern.",
      easy: "A fresh idea or a welcome change can arrive without much upheaval.",
      tense: "Plans may get shaken up, and the urge to break free can feel strong.",
    },
    Neptune: {
      meeting: "Edges may blur: more sensitive, more dreamy, sometimes less sure of what's real.",
      easy: "Intuition and imagination may feel closer, and compassion comes more easily.",
      tense: "Confusion or disappointment can creep in, and it may be hard to see clearly for a while.",
    },
    Pluto: {
      meeting: "It can feel intense, as if something old is being cleared to make space.",
      easy: "A quiet strength may grow, and deep changes can feel possible.",
      tense: "Pressure or power struggles are possible, and they often point to what needs to change.",
    },
  },
  try: {
    Sun: {
      meeting: "You could choose one thing that feels truly yours and give it some time.",
      easy: "You could follow what gives you energy, even in a small way.",
      tense: "You could ask what you're trying to prove, and to whom.",
    },
    Moon: {
      meeting: "You could check in with how you feel before deciding anything.",
      easy: "You could give yourself something comforting, on purpose.",
      tense: "You could name the feeling, without having to act on it.",
    },
    Mercury: {
      meeting: "You could write down what's on your mind, to see it more clearly.",
      easy: "You could have the conversation you've been putting off.",
      tense: "You could listen once more before replying.",
    },
    Venus: {
      meeting: "You could make time for someone, or something, you enjoy.",
      easy: "You could say out loud what you appreciate in someone.",
      tense: "You could notice where you give more than you want to, and say one honest thing about it.",
    },
    Mars: {
      meeting: "You could put the energy into one clear task rather than many.",
      easy: "You could start the thing you've been waiting to start.",
      tense: "You could move your body before you answer anyone.",
    },
    Jupiter: {
      meeting: "You could say yes to one opportunity, and no to the rest.",
      easy: "You could share something hopeful with someone.",
      tense: "You could check whether you're taking on more than you can carry.",
    },
    Saturn: {
      meeting: "You could pick one commitment and give it your full weight.",
      easy: "You could take one small, steady step on something long-term.",
      tense: "You could ask which rule you live by is still yours.",
    },
  },
  lasts: {
    Moon: "Like every Moon transit, it passes within hours.",
    Sun: "It lasts a few days.",
    Mercury: "It usually lasts a few days, longer when Mercury is retrograde.",
    Venus: "It usually lasts a few days, longer when Venus is retrograde.",
    Mars: "It tends to last one to three weeks, longer when Mars is retrograde.",
    Jupiter: "Jupiter moves slowly, so this can be a theme for weeks, sometimes months.",
    Saturn: "Saturn moves slowly, so this is more a season than a day: weeks or months.",
    Uranus: "Uranus moves very slowly, so this is a long season, often over a year with its retrogrades.",
    Neptune: "Neptune moves very slowly, so this is a long season, often over a year with its retrogrades.",
    Pluto: "Pluto moves very slowly, so this is a long season, often over a year with its retrogrades.",
  },
  gist: {
    meeting: (brings, natal, plural) => `${brings} ${plural ? "land" : "lands"} right on ${natal}.`,
    easy: (brings, natal) => `${brings} can support ${natal}.`,
    tense: (brings, natal) => `${brings} may rub against ${natal}.`,
  },
  pace: {
    Moon: "It passes within hours.",
    Sun: "It lasts a few days.",
    Mercury: "It lasts a few days.",
    Venus: "It lasts a few days.",
    Mars: "It can last a few weeks.",
    Jupiter: "It's a theme for weeks or months.",
    Saturn: "It's a theme for weeks or months.",
    Uranus: "It's a long season, often over a year.",
    Neptune: "It's a long season, often over a year.",
    Pluto: "It's a long season, often over a year.",
  },
  special: {
    "Saturn|conjunction|Saturn": {
      self: "This is your Saturn return: Saturn is back where it was when you were born, about every 29 years. It's often a time of taking stock: what you've built, what you've outgrown, and what you're willing to commit to now. It can feel serious or heavy, and it tends to make things clearer. You could ask which parts of your life are truly yours, and which you took on because you were expected to. Saturn moves slowly, so this is a season of months, not a day.",
      other:
        "This is this person's Saturn return: Saturn is back where it was when they were born, about every 29 years. It's often a time of taking stock: what has been built, what has been outgrown, and what is worth committing to now. It can feel serious or heavy, and it tends to make things clearer. Saturn moves slowly, so this is a season of months, not a day.",
    },
    "Saturn|opposition|Saturn": {
      self: "Saturn is halfway round from where it was when you were born, which happens in your mid-to-late teens, around 44 and around 73. It can bring a check-in on the commitments you made years ago: which still fit, and which have become a weight. You could notice what you keep doing out of habit alone. Saturn moves slowly, so this is a season of months.",
      other:
        "Saturn is halfway round from where it was when this person was born, which happens in the mid-to-late teens, around 44 and around 73. It can bring a check-in on commitments made years ago: which still fit, and which have become a weight. Saturn moves slowly, so this is a season of months.",
    },
    "Saturn|square|Saturn": {
      self: "Saturn is a quarter of the way round from where it was when you were born, which happens about every seven years. It can feel like a test of the structures in your life: work, routines, responsibilities. Something may need adjusting before it can hold. You could pick one area that feels strained and give it some steady attention. Saturn moves slowly, so this is a season of months.",
      other:
        "Saturn is a quarter of the way round from where it was when this person was born, which happens about every seven years. It can feel like a test of the structures in their life: work, routines, responsibilities. Something may need adjusting before it can hold. Saturn moves slowly, so this is a season of months.",
    },
    "Jupiter|conjunction|Jupiter": {
      self: "This is your Jupiter return: Jupiter is back where it was when you were born, about every 12 years. It often brings a sense of new beginnings and more room to grow, and a good moment to ask what you want the next twelve years to be about. You could name one thing you'd like to learn or explore. Jupiter moves slowly, so this can be a theme for weeks, sometimes months.",
      other:
        "This is this person's Jupiter return: Jupiter is back where it was when they were born, about every 12 years. It often brings a sense of new beginnings and more room to grow, and a good moment to ask what the next twelve years could be about. Jupiter moves slowly, so this can be a theme for weeks, sometimes months.",
    },
  },
};

const es: Pieces = {
  brings: {
    Sun: "atención y energía",
    Moon: "un estado de ánimo pasajero",
    Mercury: "ideas, conversaciones y mensajes",
    Venus: "cariño, disfrute y ganas de conectar",
    Mars: "impulso, calor y algo de impaciencia",
    Jupiter: "crecimiento, oportunidades y optimismo",
    Saturn: "límites, pruebas y una llamada al compromiso",
    Uranus: "sorpresa, cambio y ganas de libertad",
    Neptune: "sueños, sensibilidad y algo de niebla",
    Pluto: "presión, profundidad y cambios desde la raíz",
  },
  natal: {
    self: {
      Sun: "tu forma de ser y el rumbo que llevas",
      Moon: "lo que sientes y lo que te da seguridad",
      Mercury: "tu forma de pensar y de hablar",
      Venus: "tu forma de querer y lo que valoras",
      Mars: "tu forma de actuar y de ir a por lo que quieres",
      Jupiter: "lo que crees posible",
      Saturn: "tu sentido del deber y tus límites",
    },
    other: {
      Sun: "la forma de ser de esta persona y el rumbo que lleva",
      Moon: "lo que siente esta persona y lo que le da seguridad",
      Mercury: "la forma de pensar y de hablar de esta persona",
      Venus: "la forma de querer de esta persona y lo que valora",
      Mars: "la forma de actuar de esta persona y de ir a por lo que quiere",
      Jupiter: "lo que esta persona cree posible",
      Saturn: "el sentido del deber de esta persona y sus límites",
    },
  },
  where: {
    conjunction: (moving, natal, self) => `${moving} está justo encima de ${natalOf(natal, self)}.`,
    sextile: (moving, natal, self) => `${moving} forma un ángulo ligero y amable con ${natalOf(natal, self)}.`,
    trine: (moving, natal, self) => `${moving} forma un ángulo fácil con ${natalOf(natal, self)}.`,
    square: (moving, natal, self) => `${moving} forma un ángulo tenso con ${natalOf(natal, self)}.`,
    opposition: (moving, natal, self) => `${moving} está en el lado opuesto de ${natalOf(natal, self)}.`,
  },
  meets: {
    conjunction: (brings, natal) => `Trae ${brings} directamente a ${natal}.`,
    sextile: (brings, natal) => `Trae ${brings}, y eso puede ayudar a ${natal} si se aprovecha.`,
    trine: (brings, natal) => `Trae ${brings}, y eso puede fluir con facilidad hacia ${natal}.`,
    square: (brings, natal) => `Trae ${brings}, y eso puede rozar con ${natal}.`,
    opposition: (brings, natal) =>
      `Trae ${brings}, y eso puede tirar en sentido contrario a ${natal}, a menudo a través de otras personas.`,
  },
  feel: {
    Sun: {
      meeting: "Puede sentirse como un foco: más a la vista, más despierto a lo que importa.",
      easy: "Las cosas pueden sentirse algo más ligeras y más propias.",
      tense: "Puede sentirse como un aviso para parar y ajustar, a veces con un punto de frustración.",
    },
    Moon: {
      meeting: "Las emociones pueden salir a la superficie rápido y volver a asentarse.",
      easy: "Un ánimo suave y fácil que puede hacer el día más amable.",
      tense: "El ánimo puede ir y venir, o estar más a flor de piel, durante unas horas.",
    },
    Mercury: {
      meeting: "La mente puede ir llena: más ideas, más conversaciones, más cosas que ordenar.",
      easy: "Las palabras pueden salir con más facilidad, y una charla puede aclarar algo.",
      tense: "Puede haber malentendidos o pensamientos acelerados, y quizá haya que decir las cosas dos veces.",
    },
    Venus: {
      meeting: "La cercanía, la belleza y los pequeños placeres pueden atraer más.",
      easy: "La amabilidad puede fluir con facilidad, en las dos direcciones.",
      tense: "Puede despertar añoranza, o la sensación de dar más de lo que se recibe.",
    },
    Mars: {
      meeting: "La energía puede estar alta, con menos paciencia de lo normal.",
      easy: "Un buen empujón para poner cosas en marcha, sin mucha resistencia.",
      tense: "La irritación o los roces pueden saltar rápido, y ese calor también puede mostrar lo que importa.",
    },
    Jupiter: {
      meeting: "Puede sentirse como más espacio: más confianza, más ganas, a veces demasiadas.",
      easy: "Algunas puertas pueden abrirse con algo más de facilidad.",
      tense: "Es fácil querer más, o prometer más, de lo que da el tiempo.",
    },
    Saturn: {
      meeting: "Puede sentirse pesado o serio, y a menudo pide una decisión clara.",
      easy: "El esfuerzo constante puede dar fruto, y la estructura puede sentirse como un apoyo más que como un corsé.",
      tense:
        "Las cosas pueden ir más lentas de lo deseado, o un límite se vuelve difícil de ignorar. Esa lentitud puede mostrar qué merece la pena construir.",
    },
    Uranus: {
      meeting: "Puede haber inquietud o cambios repentinos, y ganas de romper con una costumbre.",
      easy: "Una idea nueva o un cambio bienvenido pueden llegar sin mucho revuelo.",
      tense: "Los planes pueden tambalearse, y las ganas de soltarse pueden ser fuertes.",
    },
    Neptune: {
      meeting:
        "Los bordes pueden difuminarse: más sensibilidad, más ensoñación, a veces menos claridad sobre lo que es real.",
      easy: "La intuición y la imaginación pueden sentirse más cerca, y la compasión sale con más facilidad.",
      tense: "Puede colarse la confusión o la decepción, y quizá cueste ver con claridad durante un tiempo.",
    },
    Pluto: {
      meeting: "Puede sentirse intenso, como si algo antiguo se despejara para dejar sitio.",
      easy: "Puede crecer una fuerza tranquila, y los cambios profundos pueden parecer posibles.",
      tense: "Puede haber presión o luchas de poder, y a menudo señalan lo que necesita cambiar.",
    },
  },
  try: {
    Sun: {
      meeting: "Podrías elegir una cosa que sientas de verdad tuya y dedicarle tiempo.",
      easy: "Podrías seguir lo que te da energía, aunque sea en algo pequeño.",
      tense: "Podrías preguntarte qué intentas demostrar, y a quién.",
    },
    Moon: {
      meeting: "Podrías mirar cómo te sientes antes de decidir nada.",
      easy: "Podrías darte algo que te reconforte, a propósito.",
      tense: "Podrías ponerle nombre a lo que sientes, sin tener que hacer nada con ello.",
    },
    Mercury: {
      meeting: "Podrías escribir lo que tienes en la cabeza, para verlo más claro.",
      easy: "Podrías tener esa conversación que vas posponiendo.",
      tense: "Podrías escuchar una vez más antes de responder.",
    },
    Venus: {
      meeting: "Podrías hacer hueco para alguien, o algo, que disfrutes.",
      easy: "Podrías decir en voz alta lo que valoras de alguien.",
      tense: "Podrías fijarte en dónde das más de lo que quieres, y decir una cosa sincera al respecto.",
    },
    Mars: {
      meeting: "Podrías poner esa energía en una sola tarea clara, en lugar de en muchas.",
      easy: "Podrías empezar eso que llevas tiempo queriendo empezar.",
      tense: "Podrías mover el cuerpo antes de contestar a nadie.",
    },
    Jupiter: {
      meeting: "Podrías decir que sí a una oportunidad, y que no al resto.",
      easy: "Podrías compartir algo esperanzador con alguien.",
      tense: "Podrías comprobar si estás cargando con más de lo que puedes llevar.",
    },
    Saturn: {
      meeting: "Podrías elegir un compromiso y ponerle todo tu peso.",
      easy: "Podrías dar un paso pequeño y constante en algo a largo plazo.",
      tense: "Podrías preguntarte qué norma de las que sigues sigue siendo tuya.",
    },
  },
  lasts: {
    Moon: "Como todos los tránsitos de la Luna, pasa en unas horas.",
    Sun: "Dura unos días.",
    Mercury: "Suele durar unos días, más si Mercurio está retrógrado.",
    Venus: "Suele durar unos días, más si Venus está retrógrado.",
    Mars: "Suele durar entre una y tres semanas, más si Marte está retrógrado.",
    Jupiter: "Júpiter se mueve despacio, así que puede ser un tema durante semanas, a veces meses.",
    Saturn: "Saturno se mueve despacio, así que es más una temporada que un día: semanas o meses.",
    Uranus:
      "Urano se mueve muy despacio, así que es una temporada larga, a menudo de más de un año con sus retrogradaciones.",
    Neptune:
      "Neptuno se mueve muy despacio, así que es una temporada larga, a menudo de más de un año con sus retrogradaciones.",
    Pluto:
      "Plutón se mueve muy despacio, así que es una temporada larga, a menudo de más de un año con sus retrogradaciones.",
  },
  gist: {
    meeting: (brings, natal, plural) => `${brings} ${plural ? "llegan" : "llega"} de lleno a ${natal}.`,
    easy: (brings, natal, plural) => `${brings} ${plural ? "pueden" : "puede"} apoyar ${natal}.`,
    tense: (brings, natal, plural) => `${brings} ${plural ? "pueden" : "puede"} chocar un poco con ${natal}.`,
  },
  pace: {
    Moon: "Pasa en unas horas.",
    Sun: "Dura unos días.",
    Mercury: "Dura unos días.",
    Venus: "Dura unos días.",
    Mars: "Puede durar unas semanas.",
    Jupiter: "Es un tema de semanas o meses.",
    Saturn: "Es un tema de semanas o meses.",
    Uranus: "Es una temporada larga, a menudo de más de un año.",
    Neptune: "Es una temporada larga, a menudo de más de un año.",
    Pluto: "Es una temporada larga, a menudo de más de un año.",
  },
  special: {
    "Saturn|conjunction|Saturn": {
      self: "Es tu retorno de Saturno: Saturno vuelve a donde estaba cuando naciste, más o menos cada 29 años. Suele ser un momento de hacer balance: lo que has construido, lo que se te ha quedado pequeño y aquello con lo que quieres comprometerte ahora. Puede sentirse serio o pesado, y suele aclarar las cosas. Podrías preguntarte qué partes de tu vida son de verdad tuyas y cuáles asumiste porque se esperaba de ti. Saturno se mueve despacio, así que es una temporada de meses, no un día.",
      other:
        "Es el retorno de Saturno de esta persona: Saturno vuelve a donde estaba cuando nació, más o menos cada 29 años. Suele ser un momento de hacer balance: lo construido, lo que se ha quedado pequeño y aquello con lo que merece la pena comprometerse ahora. Puede sentirse serio o pesado, y suele aclarar las cosas. Saturno se mueve despacio, así que es una temporada de meses, no un día.",
    },
    "Saturn|opposition|Saturn": {
      self: "Saturno está en el lado opuesto de donde estaba cuando naciste, algo que pasa al final de la adolescencia, hacia los 44 y hacia los 73 años. Puede traer una revisión de los compromisos que tomaste hace años: cuáles siguen encajando y cuáles se han vuelto un peso. Podrías fijarte en lo que sigues haciendo solo por costumbre. Saturno se mueve despacio, así que es una temporada de meses.",
      other:
        "Saturno está en el lado opuesto de donde estaba cuando nació esta persona, algo que pasa al final de la adolescencia, hacia los 44 y hacia los 73 años. Puede traer una revisión de los compromisos tomados hace años: cuáles siguen encajando y cuáles se han vuelto un peso. Saturno se mueve despacio, así que es una temporada de meses.",
    },
    "Saturn|square|Saturn": {
      self: "Saturno está a un cuarto de vuelta de donde estaba cuando naciste, algo que pasa más o menos cada siete años. Puede sentirse como una prueba para las estructuras de tu vida: el trabajo, las rutinas, las responsabilidades. Quizá algo necesite un ajuste para sostenerse. Podrías elegir un área que se note tirante y dedicarle una atención constante. Saturno se mueve despacio, así que es una temporada de meses.",
      other:
        "Saturno está a un cuarto de vuelta de donde estaba cuando nació esta persona, algo que pasa más o menos cada siete años. Puede sentirse como una prueba para las estructuras de su vida: el trabajo, las rutinas, las responsabilidades. Quizá algo necesite un ajuste para sostenerse. Saturno se mueve despacio, así que es una temporada de meses.",
    },
    "Jupiter|conjunction|Jupiter": {
      self: "Es tu retorno de Júpiter: Júpiter vuelve a donde estaba cuando naciste, más o menos cada 12 años. Suele traer una sensación de empezar de nuevo y más espacio para crecer, y es un buen momento para preguntarte de qué quieres que vayan los próximos doce años. Podrías nombrar una cosa que te gustaría aprender o explorar. Júpiter se mueve despacio, así que puede ser un tema durante semanas, a veces meses.",
      other:
        "Es el retorno de Júpiter de esta persona: Júpiter vuelve a donde estaba cuando nació, más o menos cada 12 años. Suele traer una sensación de empezar de nuevo y más espacio para crecer, y es un buen momento para pensar de qué podrían ir los próximos doce años. Júpiter se mueve despacio, así que puede ser un tema durante semanas, a veces meses.",
    },
  },
};

/** "tu Sol natal", "el Sol natal de esta persona", "la Luna natal de esta persona". Venus is masculine, as elsewhere in the app. */
function natalOf(natal: string, self: boolean) {
  if (self) return `tu ${natal} natal`;
  return `${natal === "Luna" ? "la" : "el"} ${natal} natal de esta persona`;
}

/** Spanish contracts "de el" and "a el" ("encima del Sol", "al sentido del deber"). */
const contract = (text: string) =>
  text.replace(/(?<!\p{L})(de|a) el(?!\p{L})/gu, (_, word: string) => (word === "de" ? "del" : "al"));

const PIECES: Record<Language, Pieces> = { en, es };

/** A planet starting a sentence: "The Sun", "La Luna", "Saturno". */
function subject(planet: Planet, language: Language) {
  const name = names[language](planet);
  if (planet !== "Sun" && planet !== "Moon") return name;
  if (language === "en") return `The ${planet}`;
  return `${planet === "Sun" ? "El" : "La"} ${name}`;
}

const isNatalPlanet = (planet: Planet): planet is NatalPlanet =>
  ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"].includes(planet);

/**
 * The paragraph for a transit: where it is, what meets what, how it may feel, something to try (the
 * reader's own only) and how long it lasts. Empty for a natal planet transits aren't read against.
 */
export function transitReading(
  transitPlanet: Planet,
  aspect: AspectType,
  natalPlanet: Planet,
  language: Language,
  self = true
): string {
  const pieces = PIECES[language];
  const special = pieces.special[`${transitPlanet}|${aspect}|${natalPlanet}`];
  if (special) return self ? special.self : special.other;
  if (!isNatalPlanet(natalPlanet)) return "";

  const family = FAMILY[aspect];
  const name = names[language];
  const moving = (planet: Planet) => subject(planet, language);
  const natal = pieces.natal[self ? "self" : "other"][natalPlanet];
  const paragraph = [
    pieces.where[aspect](moving(transitPlanet), name(natalPlanet), self),
    pieces.meets[aspect](pieces.brings[transitPlanet], natal),
    pieces.feel[transitPlanet][family],
    self ? pieces.try[natalPlanet][family] : "",
    pieces.lasts[transitPlanet],
  ]
    .filter(Boolean)
    .join(" ");
  return language === "es" ? contract(paragraph) : paragraph;
}

/**
 * Start here's line for one of the day's main transits (#290): what the planet brings meeting the natal planet's
 * area, then roughly how long it lasts. Empty for a natal planet transits aren't read against.
 */
export function transitGist(
  transitPlanet: Planet,
  aspect: AspectType,
  natalPlanet: Planet,
  language: Language,
  self = true
): string {
  if (!isNatalPlanet(natalPlanet)) return "";
  const pieces = PIECES[language];
  const brings = pieces.brings[transitPlanet];
  const text = [
    pieces.gist[FAMILY[aspect]](
      brings[0].toUpperCase() + brings.slice(1),
      pieces.natal[self ? "self" : "other"][natalPlanet],
      // Only the Moon brings one thing ("a passing mood"); the rest are lists.
      transitPlanet !== "Moon"
    ),
    pieces.pace[transitPlanet],
  ].join(" ");
  return language === "es" ? contract(text) : text;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Where a transit is happening (#290): the moving planet's sign, and the birth houses involved. */
const placement = {
  en: {
    /** "Saturn is in Pisces now, so what it brings comes through gently and imaginatively." */
    sign: (moving: string, sign: string, style: string) =>
      `${moving} is in ${sign} now, so what it brings comes through ${style}.`,
    /** "It's moving through your 10th house, so this may show up around career, reputation and direction." */
    house: (house: string, theme: string, self: boolean) =>
      `It's moving through ${self ? "your" : "this person's"} ${house} house, so this may show up around ${theme}.`,
    /** "Your natal Sun sits in your 4th house, so it can also touch home, family and roots." */
    natalHouse: (natal: string, house: string, theme: string, self: boolean) =>
      self
        ? `Your natal ${natal} sits in your ${house} house, so it can also touch ${theme}.`
        : `This person's natal ${natal} sits in their ${house} house, so it can also touch ${theme}.`,
    sameHouse: (natal: string, self: boolean) =>
      `${self ? "Your" : "This person's"} natal ${natal} is in that same house.`,
    /** For the card's footer: "10th house". */
    houseLabel: (house: string) => `${house} house`,
  },
  es: {
    /** "Saturno está ahora en Piscis, así que lo que trae llega con un estilo delicado e imaginativo." */
    sign: (moving: string, sign: string, style: string) =>
      `${moving} está ahora en ${sign}, así que lo que trae llega con un estilo ${style}.`,
    /** "Está pasando por tu casa 10.ª, así que puede notarse sobre todo en el área de carrera, reputación y rumbo." */
    house: (house: string, theme: string, self: boolean) =>
      `Está pasando por ${self ? `tu casa ${house}` : `la casa ${house} de esta persona`}, así que puede notarse sobre todo en el área de ${theme}.`,
    /** "Tu Sol natal está en tu casa 4.ª, así que también puede tocar el área de hogar, familia y raíces." */
    natalHouse: (natal: string, house: string, theme: string, self: boolean) =>
      `${capitalize(natalOf(natal, self))} está en ${self ? "tu" : "su"} casa ${house}, así que también puede tocar el área de ${theme}.`,
    sameHouse: (natal: string, self: boolean) => `${capitalize(natalOf(natal, self))} está en esa misma casa.`,
    houseLabel: (house: string) => `casa ${house}`,
  },
} satisfies Record<Language, unknown>;

/** "10th house", "casa 10.ª": a house as the transit card's footer shows it. */
export function transitHouseLabel(house: number, language: Language): string {
  return placement[language].houseLabel(ordinal(house, language));
}

/**
 * The paragraph on where a transit is happening (#290): the moving planet's sign now and, when the birth
 * houses are known (a birth time), the birth house it is moving through and the one the natal planet sits in,
 * each with its area of life. `self` false words it for someone else's details.
 */
export function transitPlacement(
  {
    transitPlanet,
    sign,
    transitHouse,
    natalPlanet,
    natalHouse,
  }: { transitPlanet: Planet; sign: ZodiacSign; transitHouse?: number; natalPlanet: Planet; natalHouse?: number },
  language: Language,
  self = true
): string {
  const copy = placement[language];
  const name = names[language];
  const theme = (house: number) => houseTheme(house, language, self);
  const parts = [copy.sign(subject(transitPlanet, language), name(sign), SIGN_STYLES[sign][language])];
  if (transitHouse !== undefined) {
    parts.push(copy.house(ordinal(transitHouse, language), theme(transitHouse), self));
    if (natalHouse !== undefined) {
      parts.push(
        natalHouse === transitHouse
          ? copy.sameHouse(name(natalPlanet), self)
          : copy.natalHouse(name(natalPlanet), ordinal(natalHouse, language), theme(natalHouse), self)
      );
    }
  }
  const text = parts.join(" ");
  return language === "es" ? contract(text) : text;
}
