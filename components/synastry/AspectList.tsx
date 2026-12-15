"use client";

import { formatOrb } from "@/lib/natal/format";
import ApproximateMark from "@/components/ApproximateMark";
import { usePersonLanguage } from "@/components/ForSelf";
import AspectSign from "@/components/readings/AspectSign";
import Meaning from "@/components/readings/Meaning";
import { chartApproximate } from "@/lib/explain-sections";
import { synastryPairText } from "@/lib/interpretations/synastry-pairs";
import { synastryCopy } from "@/lib/synastry-copy";
import { isAngleContact, type KeyContact } from "@/lib/synastry-overlay";
import type { ChartView, SynastryAngleContact, SynastryAspect } from "@/types";

/** Contacts between the two charts, worded with their names: aspects between planets, or a planet on an angle. */
export default function AspectList({
  aspects,
  a,
  b,
  chartA,
  chartB,
  showTheme = false,
  meanings,
}: {
  aspects: KeyContact[];
  a: { name: string };
  b: { name: string };
  chartA: ChartView;
  chartB: ChartView;
  /** Names each contact's theme (or that it is on an angle), where the list isn't grouped by it. */
  showTheme?: boolean;
  /** What each aspect can mean (lib/interpretations): shown, or behind a toggle; none for angle contacts. */
  meanings?: "shown" | "toggle";
}) {
  const { language, locale, names, t: base } = usePersonLanguage();
  const t = synastryCopy[language];
  const aboutOf = (contact: KeyContact) =>
    isAngleContact(contact)
      ? ""
      : `${t.planetOf(a.name, names(contact.planetA))} ${names(contact.aspect.type)} ${t.planetOf(b.name, names(contact.planetB))}`;
  const meaningOf = (contact: KeyContact) =>
    meanings && !isAngleContact(contact) ? synastryPairText(contact, a.name, b.name, language) : undefined;
  return (
    <ul className="divide-y divide-accent/10">
      {aspects.map((contact) => (
        <li key={contact.id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 font-text text-sm">
          <span className="text-text/90">
            {isAngleContact(contact) ? (
              <AngleContactText contact={contact} a={a} b={b} chartA={chartA} chartB={chartB} />
            ) : (
              <AspectText aspect={contact} a={a} b={b} chartA={chartA} chartB={chartB} />
            )}
          </span>
          <span className="text-xs text-text-muted">
            {showTheme && `${isAngleContact(contact) ? t.angleTag : t.themes[contact.theme].title} · `}
            {formatOrb(contact.aspect.orb, locale)}° {base.terms.orb}
          </span>
          <Meaning
            text={meaningOf(contact)}
            toggle={meanings === "toggle"}
            label={t.meaningToggle}
            context={aboutOf(contact)}
          />
        </li>
      ))}
    </ul>
  );
}

function AspectText({
  aspect: { planetA, planetB, aspect },
  a,
  b,
  chartA,
  chartB,
}: {
  aspect: SynastryAspect;
  a: { name: string };
  b: { name: string };
  chartA: ChartView;
  chartB: ChartView;
}) {
  const { language, names } = usePersonLanguage();
  const t = synastryCopy[language];
  return (
    <>
      {t.planetOf(a.name, names(planetA))} <AspectSign type={aspect.type} /> {t.planetOf(b.name, names(planetB))}
      {(chartApproximate(chartA, planetA) || chartApproximate(chartB, planetB)) && (
        <>
          {" "}
          <ApproximateMark />
        </>
      )}
    </>
  );
}

/** "Ana’s Venus ☍ opposition Leo’s Ascendant (on Leo’s Descendant)". */
function AngleContactText({
  contact: { owner, planet, angle, aspect },
  a,
  b,
  chartA,
  chartB,
}: {
  contact: SynastryAngleContact;
  a: { name: string };
  b: { name: string };
  chartA: ChartView;
  chartB: ChartView;
}) {
  const { language, names } = usePersonLanguage();
  const t = synastryCopy[language];
  const [from, to, fromChart] = owner === "a" ? [a, b, chartA] : [b, a, chartB];
  return (
    <>
      {t.planetOf(from.name, names(planet))} <AspectSign type={aspect.type} /> {t.angleOf(to.name, t.angles[angle])}
      {aspect.type === "opposition" && (
        <span className="text-text-secondary"> ({t.onOpposite(to.name, t.oppositeAngles[angle])})</span>
      )}
      {chartApproximate(fromChart, planet) && (
        <>
          {" "}
          <ApproximateMark />
        </>
      )}
    </>
  );
}
