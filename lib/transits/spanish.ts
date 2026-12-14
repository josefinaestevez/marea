import type { AspectType, Planet } from "@/types";

type SpecificKey = `${Planet}|${AspectType}|${Planet}`;

// Written as Spanish, not translated from lib/transits/interpretations.ts. The card's label already
// names the planets ("Saturno en cuadratura con Sol natal"), so the line under it only says what it
// feels like and asks.
const specific: Partial<Record<SpecificKey, string>> = {
  "Saturn|conjunction|Sun": "Toca mirarte de frente. ¿Lo que construyes es tuyo?",
  "Saturn|square|Sun": "Todo va más lento de lo que quieres. ¿A qué sí te comprometes?",
  "Saturn|opposition|Sun": "Lo que quieres y lo que debes no van juntos. ¿Cuál necesita más espacio?",
  "Saturn|conjunction|Moon": "Lo que sientes pesa más de lo normal. ¿Qué te sostendría?",
  "Saturn|square|Moon": "Cuesta encontrar consuelo. ¿Qué costumbres han dejado de ayudarte?",
  "Jupiter|conjunction|Sun": "Más espacio para ser tú. ¿Qué quieres hacer crecer?",
  "Jupiter|trine|Sun": "Tu rumbo se ve más claro. ¿Con qué merece la pena comprometerte?",
  "Jupiter|conjunction|Moon": "El corazón, más abierto y más cálido. ¿Con quién lo compartes?",
  "Pluto|conjunction|Sun": "Tu forma de verte se está rehaciendo, despacio. ¿Qué puedes soltar ya?",
  "Pluto|square|Sun": "Presión en el centro. ¿Qué defiendes de verdad?",
  "Uranus|conjunction|Sun": "Lo que parecía fijo empieza a moverse. ¿Dónde hay más libertad?",
  "Uranus|square|Moon": "Inquietud por dentro. ¿Qué costumbres ya no te encajan?",
  "Neptune|conjunction|Sun": "Tus bordes se difuminan. ¿Qué sabes que es cierto?",
  "Mars|conjunction|Sun": "Más fuego de lo habitual. ¿Qué empezarías, sin prisas?",
  "Mars|square|Moon": "Las emociones se encienden rápido. ¿Qué te importa aquí?",
  "Venus|conjunction|Sun": "El cariño sale solo. ¿A quién te gustaría acercarte?",
  "Venus|trine|Moon": "Una cercanía tranquila. Disfrútala.",
};

// What each planet brings as a transiting influence (the subject of the line)
const transitThemes: Record<Planet, string> = {
  Sun: "El propósito",
  Moon: "El ánimo",
  Mercury: "El pensamiento",
  Venus: "El afecto",
  Mars: "El impulso",
  Jupiter: "El crecimiento",
  Saturn: "La estructura",
  Uranus: "El cambio",
  Neptune: "La intuición",
  Pluto: "Algo profundo",
};

// What each natal planet stands for in the reader's chart
const natalThemes: Record<Planet, string> = {
  Sun: "tu forma de ser",
  Moon: "lo que sientes",
  Mercury: "tu forma de pensar",
  Venus: "tu forma de querer",
  Mars: "tu empuje",
  Jupiter: "lo que crees posible",
  Saturn: "tu sentido del deber",
  Uranus: "tu necesidad de libertad",
  Neptune: "tus ideales",
  Pluto: "tu capacidad de cambiar",
};

const connections: Record<AspectType, { verb: string; feel: string }> = {
  conjunction: { verb: "se encuentra con", feel: "¿Qué te pide?" },
  sextile: { verb: "abre una puerta a", feel: "Fíjate en ella." },
  square: { verb: "choca con", feel: "¿Hacia dónde apunta?" },
  trine: { verb: "va a favor de", feel: "Aprovéchalo." },
  opposition: { verb: "se opone a", feel: "¿Dónde está el equilibrio?" },
};

export function spanishTransitDescription(transit: Planet, aspect: AspectType, natal: Planet): string {
  const { verb, feel } = connections[aspect];
  // A planet back at its own natal place would say the same thing twice ("El ánimo … lo que sientes").
  const natalTheme = transit === natal ? "su lugar en tu carta" : natalThemes[natal];
  return specific[`${transit}|${aspect}|${natal}`] ?? `${transitThemes[transit]} ${verb} ${natalTheme}. ${feel}`;
}
