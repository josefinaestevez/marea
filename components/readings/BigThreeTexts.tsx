"use client";

import { useContext, useId, useState } from "react";
import { cn } from "@josefinaestevez/ui";
import ApproximateMark from "@/components/ApproximateMark";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import { bigThreeText, moonAlternativeSign } from "@/lib/big-three";
import { bigThreeCopy } from "@/lib/big-three-copy";
import type { BigThree } from "@/lib/natal/overview";
import type { ChartView } from "@/types";

const heading = "font-sans text-xs font-medium text-arcana-mist";

/**
 * A short text for each of the Big Three (#206), under the signs in "At a glance". The Sun's is
 * always open; on narrow screens the Moon's and the Ascendant's fold behind their heading. No
 * Ascendant text without a birth time, and the Moon's is marked ≈ when it may have changed sign that day.
 */
export default function BigThreeTexts({ chart, big }: { chart: ChartView; big: BigThree }) {
  const { language, names } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const copy = bigThreeCopy[language];
  const moonAlternative = moonAlternativeSign(chart);
  const items = (
    [
      ["Sun", big.sun],
      ["Moon", big.moon],
      ["ascendant", big.ascendant],
    ] as const
  ).flatMap(([point, sign]) => (sign ? [{ point, sign }] : []));

  return (
    <div className="mt-4 space-y-3">
      {items.map(({ point, sign }) => (
        <Text
          key={`${point}-${sign}`}
          title={copy.heading(point, names(sign))}
          text={bigThreeText(point, sign, language, forSelf)}
          folds={point !== "Sun"}
          note={point === "Moon" && moonAlternative ? copy.moonMayDiffer(names(moonAlternative)) : undefined}
        />
      ))}
    </div>
  );
}

function Text({ title, text, folds, note }: { title: string; text: string; folds: boolean; note?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <h4 className={cn(heading, "flex flex-wrap items-center gap-2")}>
        {folds ? (
          <>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={id}
              onClick={() => setOpen(!open)}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-sm text-arcana-accent focus-ring sm:hidden"
            >
              <span
                aria-hidden
                className={cn(
                  "mr-1 inline-block transition-transform motion-reduce:transition-none",
                  open && "rotate-90"
                )}
              >
                ›
              </span>
              {title}
            </button>
            <span className="hidden sm:inline">{title}</span>
          </>
        ) : (
          title
        )}
        {note && <ApproximateMark badge />}
      </h4>
      <div id={id} className={cn("mt-1", folds && !open && "hidden sm:block")}>
        <p className="leading-relaxed text-arcana-parchment/90">{text}</p>
        {note && <p className="mt-1 text-xs leading-relaxed text-arcana-mist">{note}</p>}
      </div>
    </div>
  );
}
