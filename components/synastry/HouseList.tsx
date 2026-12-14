"use client";

import { useMemo } from "react";
import ApproximateMark from "@/components/ApproximateMark";
import { usePersonLanguage } from "@/components/ForSelf";
import Tag from "@/components/readings/Tag";
import { chartApproximate } from "@/lib/explain-sections";
import { PLANET_ROLES } from "@/lib/glossary";
import { houseTheme, ordinal } from "@/lib/natal/interpretations";
import { synastryCopy } from "@/lib/synastry-copy";
import { emphasizedHouses } from "@/lib/synastry-overlay";
import type { ChartView, Planet } from "@/types";

/** One person's planets in the other's houses, grouped by house, each with what it brings. */
export default function HouseList({
  from,
  fromChart,
  to,
  toChart,
  placed,
}: {
  from: { name: string };
  /** The chart the placed planets belong to: without a birth time its Moon is approximate. */
  fromChart: ChartView;
  to: { name: string };
  /** The chart whose houses these are: without them, the message names what it's missing. */
  toChart: ChartView;
  placed?: { planet: Planet; house: number }[];
}) {
  const { copy, language, names } = usePersonLanguage();
  const t = synastryCopy[language];
  const groups = useMemo(() => {
    if (!placed) return null;
    const byHouse = new Map<number, Planet[]>();
    for (const { planet, house } of placed) byHouse.set(house, [...(byHouse.get(house) ?? []), planet]);
    const emphasis = new Map(emphasizedHouses(placed).map((entry) => [entry.house, entry]));
    return [...byHouse.entries()]
      .sort(([x], [y]) => x - y)
      .map(([house, planets]) => ({ house, planets, ...emphasis.get(house) }));
  }, [placed]);
  return (
    <div>
      <h4 className="mb-1 font-text text-sm text-text">{t.inHousesOf(from.name, to.name)}</h4>
      {groups ? (
        <ul className="divide-y divide-accent/10 font-text text-sm">
          {groups.map(({ house, planets, focus, relationship }) => (
            <li key={house} className="py-2">
              <span className="text-text-secondary">{copy.houseLabel(ordinal(house, language))}</span>
              <span className="text-xs text-text-muted"> · {houseTheme(house, language, false)}</span>
              {(focus || relationship) && (
                <span className="ml-2 inline-flex gap-1 align-middle">
                  {focus && <Tag>{t.focusTag}</Tag>}
                  {relationship && <Tag>{t.relationshipTag}</Tag>}
                </span>
              )}
              <ul className="mt-1 space-y-0.5">
                {planets.map((planet) => (
                  <li key={planet} className="text-text/90">
                    {names(planet)}
                    {chartApproximate(fromChart, planet) && (
                      <>
                        {" "}
                        <ApproximateMark />
                      </>
                    )}
                    <span className="text-xs text-text-muted">: {PLANET_ROLES[planet][language]}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p role="note" className="font-text text-sm text-text-secondary">
          {t.noHouses(to.name, toChart.birthTimeKnown)}
        </p>
      )}
    </div>
  );
}
