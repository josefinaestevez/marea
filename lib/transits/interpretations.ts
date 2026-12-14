import type { Planet, AspectType, TransitIntensity } from "@/types";

// The card's label already names the planets and the aspect ("Saturn square natal Sun"), so the line
// under it says what that feels like, in a few words, and asks rather than predicts.

// What each planet brings as a transiting influence (the subject of the line)
const TRANSIT_PLANET_THEMES: Record<Planet, string> = {
  Sun: "Purpose",
  Moon: "Mood",
  Mercury: "Thought",
  Venus: "Affection",
  Mars: "Drive",
  Jupiter: "Growth",
  Saturn: "Structure",
  Uranus: "Change",
  Neptune: "Intuition",
  Pluto: "Something deep",
};

// What each natal planet stands for in the reader's chart
const NATAL_PLANET_THEMES: Record<Planet, string> = {
  Sun: "who you are",
  Moon: "how you feel",
  Mercury: "how you think",
  Venus: "how you love",
  Mars: "how you act",
  Jupiter: "your sense of possibility",
  Saturn: "your sense of duty",
  Uranus: "your need for freedom",
  Neptune: "your ideals",
  Pluto: "your power to change",
};

// How each aspect joins the two, and the short line that follows
const ASPECT_DESCRIPTIONS: Record<AspectType, { quality: string; feel: string }> = {
  conjunction: { quality: "meets", feel: "What is it asking of you?" },
  sextile: { quality: "opens a door to", feel: "Notice it." },
  square: { quality: "presses on", feel: "What is it pointing at?" },
  trine: { quality: "moves easily with", feel: "Let it." },
  opposition: { quality: "pulls against", feel: "Where's the balance?" },
};

// Specific lines for high-impact transits
type SpecificKey = `${Planet}|${AspectType}|${Planet}`;

const SPECIFIC_DESCRIPTIONS: Partial<Record<SpecificKey, string>> = {
  "Saturn|conjunction|Sun": "A reckoning with who you are. Is what you're building yours?",
  "Saturn|square|Sun": "Everything moves slower than you'd like. What will you commit to?",
  "Saturn|opposition|Sun": "What you want and what you owe pull apart. Which needs more room?",
  "Saturn|conjunction|Moon": "Feelings weigh more than usual. What would steady you?",
  "Saturn|square|Moon": "Comfort is hard to find. Which habits stopped helping?",
  "Jupiter|conjunction|Sun": "More room to be yourself. What do you want to grow?",
  "Jupiter|trine|Sun": "Your direction feels clearer. What's worth committing to?",
  "Jupiter|conjunction|Moon": "A warmer, more open heart. Who could share it?",
  "Pluto|conjunction|Sun": "How you see yourself is being remade, slowly. What can you let go of?",
  "Pluto|square|Sun": "Pressure at the core. What do you truly stand for?",
  "Uranus|conjunction|Sun": "What felt fixed starts to move. Where is there more freedom?",
  "Uranus|square|Moon": "Restless inside. Which habits no longer fit?",
  "Neptune|conjunction|Sun": "Your edges blur. What do you know is true?",
  "Mars|conjunction|Sun": "More fire than usual. What would you start, without rushing it?",
  "Mars|square|Moon": "Feelings run hot. What do you care about here?",
  "Venus|conjunction|Sun": "Warmth comes easily. Who would you like to reach?",
  "Venus|trine|Moon": "A quiet, easy closeness. Enjoy it.",
};

export function generateTransitDescription(transitPlanet: Planet, natalPlanet: Planet, aspectType: AspectType): string {
  const key: SpecificKey = `${transitPlanet}|${aspectType}|${natalPlanet}`;
  const specific = SPECIFIC_DESCRIPTIONS[key];
  if (specific) return specific;

  const { quality, feel } = ASPECT_DESCRIPTIONS[aspectType];
  // A planet back at its own natal place would say the same thing twice ("Mood meets how you feel").
  const natalTheme = transitPlanet === natalPlanet ? "its place in your chart" : NATAL_PLANET_THEMES[natalPlanet];
  return `${TRANSIT_PLANET_THEMES[transitPlanet]} ${quality} ${natalTheme}. ${feel}`;
}

export function generateTransitLabel(transitPlanet: Planet, aspectType: AspectType, natalPlanet: Planet): string {
  const aspectLabels: Record<AspectType, string> = {
    conjunction: "conjunct",
    sextile: "sextile",
    square: "square",
    trine: "trine",
    opposition: "opposite",
  };
  return `${transitPlanet} ${aspectLabels[aspectType]} natal ${natalPlanet}`;
}

/** The widest orb, in degrees, rated strong and moderate; wider is mild (transit orbs go up to 3°). */
export const INTENSITY_ORBS = { strong: 1, moderate: 2 } as const;

export function getIntensity(orb: number): TransitIntensity {
  if (orb <= INTENSITY_ORBS.strong) return "strong";
  if (orb <= INTENSITY_ORBS.moderate) return "moderate";
  return "mild";
}
