/**
 * "Start here" (the beginner-first opening of the birth chart and the solar return): two or three
 * plain-language takeaways and, on the reader's own chart, a question to reflect on. Rule-based and
 * browser-safe: worked out from the chart shown, so it follows the house system and saved returns get it.
 * Copy is in lib/start-here-copy.ts.
 */
import { balanceCopy } from "@/lib/balance-copy";
import { bigThreeText, moonAlternativeSign, type BigThreePoint } from "@/lib/big-three";
import { bigThreeCopy } from "@/lib/big-three-copy";
import { ELEMENT_QUALITIES, MOON_NEED, SIGN_STYLES, SUN_GIST } from "@/lib/glossary";
import type { Language } from "@/lib/language";
import { chartBalance, dominant, ELEMENTS, type Element } from "@/lib/natal/balance";
import { houseTheme, ordinal } from "@/lib/natal/interpretations";
import { bigThree } from "@/lib/natal/overview";
import { names } from "@/lib/page-copy";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import { returnGlance } from "@/lib/solar-return-glance";
import { chartPrompt, startHereCopy } from "@/lib/start-here-copy";
import { pickReflectionPrompt } from "@/lib/reflection-prompt";
import { transitGist } from "@/lib/transit-reading-copy";
import { translations } from "@/lib/translations";
import { dependsOnBirthTime } from "@/lib/natal/time-sensitive";
import { MAIN_THEMES } from "@/lib/transits/rank";
import type { ChartView, Transit, ZodiacSign } from "@/types";

export interface Takeaway {
  /** The placement it comes from, e.g. "Sun in Gemini", so the plain line teaches the term too. */
  label: string;
  text: string;
  /** Without a birth time the Moon may have been in the next or previous sign. */
  approximate?: boolean;
  /** A longer reading behind "Read more": the birth chart's Big Three texts (#206), so they're said once (#304). */
  more?: { text: string; note?: string };
}

export interface StartHere {
  takeaways: Takeaway[];
  /** Only on the reader's own chart, as on the transits page. */
  prompt: string | null;
}

/** The one element with the most weight, or null when two or more tie. */
export function leaningElement(chart: ChartView): Element | null {
  const top = dominant(chartBalance(chart).elements, ELEMENTS);
  return top.length === 1 ? top[0] : null;
}

function leanTakeaway(element: Element, language: Language, year: boolean): Takeaway {
  const t = startHereCopy[language];
  const label = balanceCopy[language].elements[element];
  return { label: t.leanLabel(element), text: t.lean(label, ELEMENT_QUALITIES[element][language], year) };
}

/** The birth chart: Sun, Moon, and the Ascendant or, without a birth time, the element it leans toward. */
export function chartStart(chart: ChartView, language: Language, forSelf: boolean): StartHere {
  const t = startHereCopy[language];
  const heading = bigThreeCopy[language].heading;
  const name = names[language];
  const big = bigThree(chart);
  const lean = leaningElement(chart);
  const more = (point: BigThreePoint, sign: ZodiacSign, note?: string) => ({
    text: bigThreeText(point, sign, language, forSelf),
    ...(note && { note }),
  });
  const moonAlternative = moonAlternativeSign(chart);
  const takeaways: Takeaway[] = [
    {
      label: heading("Sun", name(big.sun)),
      text: t.sun(SUN_GIST[big.sun][language], forSelf),
      more: more("Sun", big.sun),
    },
    {
      label: heading("Moon", name(big.moon)),
      text: t.moon(MOON_NEED[big.moon][language], forSelf),
      more: more(
        "Moon",
        big.moon,
        moonAlternative ? bigThreeCopy[language].moonMayDiffer(name(moonAlternative)) : undefined
      ),
      ...(moonAlternative && { approximate: true }),
    },
  ];
  if (big.ascendant) {
    takeaways.push({
      label: heading("ascendant", name(big.ascendant)),
      text: t.rising(SIGN_STYLES[big.ascendant][language], forSelf),
      more: more("ascendant", big.ascendant),
    });
  } else if (lean) {
    takeaways.push(leanTakeaway(lean, language, false));
  }
  return { takeaways, prompt: forSelf ? chartPrompt(lean, language) : null };
}

/**
 * The solar return: where the year's Sun and Moon fall and the tone its Ascendant sets. Without the
 * year's houses (no birth time or place) the return Moon's sign and the year's element lean instead.
 */
export function returnStart(chart: ChartView, language: Language, forSelf: boolean): StartHere {
  const t = startHereCopy[language];
  const name = names[language];
  const glance = returnGlance(chart);
  const theme = (house: number) => houseTheme(house, language, forSelf);
  const house = (n: number) => ordinal(n, language);
  const takeaways: Takeaway[] = [];

  if (glance.sunHouse !== null && glance.moonHouse !== null) {
    takeaways.push({ label: t.sunHouseLabel(house(glance.sunHouse)), text: t.yearFocus(theme(glance.sunHouse)) });
    if (glance.ascendant) {
      takeaways.push({
        label: solarReturnCopy[language].glance.ascendantHeading(name(glance.ascendant)),
        text: t.yearTone(SIGN_STYLES[glance.ascendant][language], forSelf),
      });
    }
    // Both in one house: the focus line already names it.
    if (glance.moonHouse !== glance.sunHouse) {
      takeaways.push({
        label: t.moonHouseLabel(house(glance.moonHouse)),
        text: t.yearFeelings(theme(glance.moonHouse)),
      });
    }
    return {
      takeaways,
      prompt: forSelf ? t.yearPrompt(houseTheme(glance.sunHouse, language, true)) : null,
    };
  }

  const { moon } = bigThree(chart);
  takeaways.push({
    label: t.yearMoonLabel(name(moon)),
    text: t.yearMoon(MOON_NEED[moon][language], forSelf),
    ...(moonAlternativeSign(chart) && { approximate: true }),
  });
  const lean = leaningElement(chart);
  if (lean) takeaways.push(leanTakeaway(lean, language, true));
  return { takeaways, prompt: forSelf ? t.yearPromptNoHouses : null };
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
