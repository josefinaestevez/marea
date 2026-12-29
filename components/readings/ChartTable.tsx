"use client";

import type { ReactNode } from "react";
import { SegmentedControl } from "@josefinaestevez/ui";
import ApproximateMark from "@/components/ApproximateMark";
import { usePersonLanguage } from "@/components/ForSelf";
import { chartApproximate as approximate } from "@/lib/explain-sections";
import {
  formatDegree,
  formatOrb,
  toZodiacDegree,
  ASPECT_SYMBOLS,
  NODE_SYMBOLS,
  PLANET_SYMBOLS,
  SIGN_SYMBOLS,
} from "@josefinaestevez/astrology";
import { ASPECT_COLORS } from "@/lib/aspect-colors";
import { ordinal } from "@/lib/natal/interpretations";
import type { ChartView, NatalAspect, Planet } from "@/types";
import { sectionTitle } from "@/components/readings/styles";
import { useChartLayout } from "@/components/readings/useChartLayout";

/**
 * The Wheel / Table switch and the view it picks (#294). The choice is kept on this device, so every chart opens
 * the way the reader left the last one; the wheel is the default. The switch sits above the chart, small (#363).
 */
export function WheelOrTable({
  chart,
  idPrefix = "chart",
  wheel,
  wheelNotes,
}: {
  chart: ChartView;
  idPrefix?: string;
  /** The wheel with its caption (and anything that goes with it), shown in the wheel view. */
  wheel: ReactNode;
  /** Shown under the wheel in the wheel view, e.g. "What is a chart wheel?". */
  wheelNotes?: ReactNode;
}) {
  const {
    t: {
      chart: { layout: t },
    },
  } = usePersonLanguage();
  const [layout, setLayout] = useChartLayout();
  return (
    // The id is where the jump-to bar's Wheel (or Table) goes (#313).
    <div id={`${idPrefix}-wheel`}>
      {/* Above the chart, so a phone reader finds it without scrolling past the wheel, and small, so the chart
        still comes first (#363). The options stay 36px tall, above the 24px minimum target. */}
      <SegmentedControl
        label={t.label}
        options={[
          { value: "wheel", label: t.wheel },
          { value: "table", label: t.table },
        ]}
        value={layout}
        onChange={setLayout}
        className="mx-auto mb-4 w-40 [&>button]:min-h-9 [&>button]:py-1"
      />
      {layout === "table" ? <ChartTable chart={chart} idPrefix={idPrefix} /> : wheel}
      {layout === "wheel" && wheelNotes}
    </div>
  );
}

/**
 * The chart as a table, in place of the wheel (#294): each placement's sign, degree and house, then the aspect grid.
 * What they mean stays under Go deeper, so this is the data alone, for readers who scan a chart rather than read it.
 */
export default function ChartTable({ chart, idPrefix = "chart" }: { chart: ChartView; idPrefix?: string }) {
  const {
    t: {
      chart: { layout: t },
    },
  } = usePersonLanguage();
  return (
    <div className="space-y-8">
      <Placements chart={chart} idPrefix={idPrefix} />
      <AspectGrid chart={chart} idPrefix={idPrefix} />
      <p className="text-center font-text text-xs text-text-muted">{t.readingsNote}</p>
    </div>
  );
}

const cell = "py-2 pr-3 align-baseline";

function Placements({ chart, idPrefix }: { chart: ChartView; idPrefix: string }) {
  const {
    language,
    names,
    t: { chart: t },
  } = usePersonLanguage();
  const houses = Boolean(chart.houses);
  const angles = chart.angles
    ? [
        { key: "AC", name: t.ascendant, longitude: chart.angles.ascendant },
        { key: "MC", name: t.midheaven, longitude: chart.angles.midheaven },
      ]
    : [];
  const rows = [
    ...chart.planets.map((planet) => ({
      key: planet.planet,
      symbol: PLANET_SYMBOLS[planet.planet],
      name: names(planet.planet),
      longitude: planet.longitude,
      house: planet.house,
      retrograde: planet.retrograde,
      approximate: approximate(chart, planet.planet),
    })),
    ...[chart.nodes.north, chart.nodes.south].map(({ node, longitude, house }) => ({
      key: node,
      symbol: NODE_SYMBOLS[node],
      name: names(node),
      longitude,
      house,
      retrograde: false,
      approximate: false,
    })),
    ...angles.map(({ key, name, longitude }) => ({
      key,
      symbol: key,
      name,
      longitude,
      house: undefined,
      retrograde: false,
      approximate: false,
    })),
  ];

  return (
    <section aria-labelledby={`${idPrefix}-table-placements`}>
      <h2 id={`${idPrefix}-table-placements`} className={sectionTitle}>
        {t.layout.placements}
      </h2>
      <table className="w-full font-text text-sm">
        <thead>
          <tr className="text-left text-xs text-text-muted">
            <th scope="col" className="pb-2 pr-3 font-medium">
              {t.layout.planet}
            </th>
            <th scope="col" className="pb-2 pr-3 font-medium">
              {t.layout.position}
            </th>
            {houses && (
              <th scope="col" className="pb-2 pr-3 font-medium">
                {t.layout.house}
              </th>
            )}
            <th scope="col" className="pb-2 font-medium">
              <span aria-hidden>℞</span>
              <span className="sr-only">{t.layout.motion}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-accent/10">
          {rows.map((row) => {
            const position = toZodiacDegree(row.longitude);
            return (
              <tr key={row.key}>
                <th scope="row" className={`${cell} text-left font-medium text-text`}>
                  <span className="flex items-baseline">
                    <span className="mr-1.5 w-7 shrink-0 text-accent" aria-hidden>
                      {row.symbol}
                    </span>
                    <span>{row.name}</span>
                  </span>
                </th>
                <td className={`${cell} whitespace-nowrap text-text/80`}>
                  <span className="mr-1 text-text-muted" aria-hidden>
                    {SIGN_SYMBOLS[position.sign]}
                  </span>
                  {names(position.sign)} {formatDegree(position)}
                  {row.approximate && (
                    <>
                      {" "}
                      <ApproximateMark />
                    </>
                  )}
                </td>
                {houses && (
                  <td className={`${cell} text-text-secondary`}>{row.house ? ordinal(row.house, language) : ""}</td>
                )}
                <td className="py-2 align-baseline text-text-secondary">
                  {row.retrograde && (
                    <>
                      <span aria-hidden>℞</span>
                      <span className="sr-only">{t.retrograde}</span>
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

/**
 * The classic triangle: one row per planet, with the aspect it makes to each planet above it in the list.
 * The planet's glyph closes its row, on the diagonal, so it also heads the column below it.
 */
function AspectGrid({ chart, idPrefix }: { chart: ChartView; idPrefix: string }) {
  const {
    locale,
    names,
    t: { chart: t, terms },
  } = usePersonLanguage();
  const planets = chart.planets.map(({ planet }) => planet);
  const byPair = new Map<string, NatalAspect>();
  for (const aspect of chart.aspects) {
    byPair.set(`${aspect.planetA}|${aspect.planetB}`, aspect);
    byPair.set(`${aspect.planetB}|${aspect.planetA}`, aspect);
  }
  const square = "h-9 w-9 min-w-9 border border-accent/15 p-0 text-center align-middle";

  return (
    <section aria-labelledby={`${idPrefix}-table-aspects`}>
      <h2 id={`${idPrefix}-table-aspects`} className={sectionTitle}>
        {t.layout.aspectGrid}
      </h2>
      <div className="overflow-x-auto">
        <table
          className="border-collapse font-text"
          aria-labelledby={`${idPrefix}-table-aspects`}
          aria-describedby={`${idPrefix}-table-aspects-note`}
        >
          <thead className="sr-only">
            <tr>
              {planets.map((planet) => (
                <th key={planet} scope="col">
                  {names(planet)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {planets.map((row: Planet, i) => (
              <tr key={row}>
                {planets.slice(0, i).map((column) => {
                  const aspect = byPair.get(`${row}|${column}`);
                  return (
                    <td key={column} className={square}>
                      {aspect && (
                        <span className="flex flex-col items-center leading-none">
                          <span className={`text-base ${ASPECT_COLORS[aspect.aspect.type]}`} aria-hidden>
                            {ASPECT_SYMBOLS[aspect.aspect.type]}
                          </span>
                          <span className="mt-0.5 text-[0.625rem] text-text-muted" aria-hidden>
                            {formatOrb(aspect.aspect.orb, locale)}
                            {approximate(chart, row, column) && "≈"}
                          </span>
                          <span className="sr-only">
                            {names(row)} {names(aspect.aspect.type)} {names(column)},{" "}
                            {formatOrb(aspect.aspect.orb, locale)}° {terms.orb}
                            {approximate(chart, row, column) && (
                              <>
                                {" "}
                                <ApproximateMark />
                              </>
                            )}
                          </span>
                        </span>
                      )}
                    </td>
                  );
                })}
                <th scope="row" className={`${square} border-accent/30 bg-accent/10 text-base font-normal text-accent`}>
                  <span aria-hidden>{PLANET_SYMBOLS[row]}</span>
                  <span className="sr-only">{names(row)}</span>
                </th>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p id={`${idPrefix}-table-aspects-note`} className="mt-3 font-text text-xs leading-relaxed text-text-muted">
        {t.layout.aspectGridNote}
      </p>
    </section>
  );
}
