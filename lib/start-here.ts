/**
 * "Start here" (the beginner-first opening of the transits): two or three plain-language takeaways and, on the
 * reader's own chart, a question to reflect on. The birth chart's opening, its Big Three readings, sits in its At a
 * glance (chartOpening, #339), and the solar return's in the year at a glance (returnOpening, #347). Rule-based and
 * browser-safe: worked out from the chart shown, so it follows the house system and saved returns get it.
 * Copy is in lib/start-here-copy.ts.
 */
import { bigThreeText, moonAlternativeSign, type BigThreePoint } from "@/lib/big-three";
import { bigThreeCopy } from "@/lib/big-three-copy";
import { MOON_NEED } from "@/lib/glossary";
import type { Language } from "@/lib/language";
import { chartBalance, dominant, ELEMENTS, type Element } from "@/lib/natal/balance";
import { houseTheme } from "@/lib/natal/interpretations";
import { bigThree } from "@/lib/natal/overview";
import { names } from "@/lib/page-copy";
import { returnGlance } from "@/lib/solar-return-glance";
import { chartPrompt, startHereCopy } from "@/lib/start-here-copy";
import { pickReflectionPrompt } from "@/lib/reflection-prompt";
import { transitGist } from "@/lib/transit-reading-copy";
import { translations } from "@/lib/translations";
import { dependsOnBirthTime } from "@/lib/natal/time-sensitive";
import { MAIN_THEMES } from "@/lib/transits/rank";
import type { ChartView, Transit, ZodiacSign } from "@/types";

export interface Takeaway {
  /** The placement it comes from, e.g. "Sun in the 6th house", so the plain line teaches the term too. */
  label: string;
  text: string;
  /** Without a birth time the Moon may have been in the next or previous sign. */
  approximate?: boolean;
}

export interface StartHere {
  takeaways: Takeaway[];
  /** Only on the reader's own chart, as on the transits page. */
  prompt: string | null;
}

/** One of the birth chart's Big Three in At a glance (#339): its sign and its reading, said once. */
export interface BigThreeReading {
  point: BigThreePoint;
  sign: ZodiacSign;
  /** "Sun in Gemini", "Libra rising". */
  label: string;
  text: string;
  /** Without a birth time, the sign the Moon may have been in instead. */
  moonMayDiffer?: string;
}

/** The one element with the most weight, or null when two or more tie. */
export function leaningElement(chart: ChartView): Element | null {
  const top = dominant(chartBalance(chart).elements, ELEMENTS);
  return top.length === 1 ? top[0] : null;
}

/**
 * The opening of the birth chart, in At a glance (#339): the Sun, Moon and, with a birth time, the Ascendant, each
 * with its full reading, and on the reader's own chart a question to reflect on.
 */
export function chartOpening(
  chart: ChartView,
  language: Language,
  forSelf: boolean
): { bigThree: BigThreeReading[]; prompt: string | null } {
  const copy = bigThreeCopy[language];
  const name = names[language];
  const big = bigThree(chart);
  const moonAlternative = moonAlternativeSign(chart);
  const reading = (point: BigThreePoint, sign: ZodiacSign): BigThreeReading => ({
    point,
    sign,
    label: copy.heading(point, name(sign)),
    text: bigThreeText(point, sign, language, forSelf),
    ...(point === "Moon" && moonAlternative && { moonMayDiffer: copy.moonMayDiffer(name(moonAlternative)) }),
  });
  return {
    bigThree: [
      reading("Sun", big.sun),
      reading("Moon", big.moon),
      ...(big.ascendant ? [reading("ascendant", big.ascendant)] : []),
    ],
    prompt: forSelf ? chartPrompt(leaningElement(chart), language) : null,
  };
}

/**
 * What the solar return's At a glance adds to its own sections (#347): without the year's houses (no birth time or
 * place), the return Moon's sign, and on the reader's own chart a question to reflect on. With the houses, At a
 * glance already reads the year's Ascendant and its Sun and Moon houses, so only the question is added.
 */
export function returnOpening(
  chart: ChartView,
  language: Language,
  forSelf: boolean
): { moon: Takeaway | null; prompt: string | null } {
  const t = startHereCopy[language];
  const glance = returnGlance(chart);
  if (glance.sunHouse !== null) {
    return { moon: null, prompt: forSelf ? t.yearPrompt(houseTheme(glance.sunHouse, language, true)) : null };
  }
  const { moon } = bigThree(chart);
  return {
    moon: {
      label: t.yearMoonLabel(names[language](moon)),
      text: t.yearMoon(MOON_NEED[moon][language], forSelf),
      ...(moonAlternativeSign(chart) && { approximate: true }),
    },
    prompt: forSelf ? t.yearPromptNoHouses : null,
  };
}

/**
 * Transits (#290): the main themes, each under the card's own label, then roughly how long it lasts. `ranked` is
 * most important first (rankTransits), so these are the cards the reading leads with. On the reader's own reading
 * the question comes from the strongest transit, as the day's question always has.
 */
export function transitStart(
  ranked: readonly Transit[],
  birthTimeKnown: boolean,
  language: Language,
  forSelf: boolean
): StartHere {
  const label = translations[language].transitCard.label;
  const takeaways = ranked.slice(0, MAIN_THEMES).flatMap((transit): Takeaway[] => {
    const text = transitGist(transit.transitPlanet, transit.aspect.type, transit.natalPlanet, language, forSelf);
    if (!text) return [];
    const approximate = !birthTimeKnown && dependsOnBirthTime(transit.natalPlanet);
    return [{ label: label(transit), text, ...(approximate && { approximate }) }];
  });
  return { takeaways, prompt: forSelf ? pickReflectionPrompt(ranked, language) : null };
}
