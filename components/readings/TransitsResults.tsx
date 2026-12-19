"use client";

import type { ReactNode } from "react";
import TransitReading from "@/components/TransitReading";
import JumpTo, { type JumpTarget } from "@/components/readings/JumpTo";
import type { BirthData, TransitResult } from "@/types";

/** The jump-to bar's sections (#313), as TransitReading and TransitsAtAGlance name them. */
const TARGETS: JumpTarget[] = [
  { id: "transits-wheel", section: "wheel" },
  { id: "transits-at-a-glance", section: "day" },
  { id: "transits-list", section: "transits" },
  { id: "transits-natal-positions", section: "natal" },
];

/** Today's transits: the journal controls (`children`) and the reading itself, which opens with the day's question. */
export default function TransitsResults({
  result,
  birthData,
  timeNoticeShown,
  onOpenChart,
  children,
}: {
  result: TransitResult;
  birthData: BirthData;
  timeNoticeShown: boolean;
  onOpenChart: () => void;
  children?: ReactNode;
}) {
  return (
    <>
      {children}
      <JumpTo targets={TARGETS}>
        <TransitReading
          transits={result.transits}
          natalPositions={result.natalPositions}
          birthTimeKnown={Boolean(birthData.birthTime)}
          timeNoticeShown={timeNoticeShown}
          onOpenChart={onOpenChart}
          calculatedFor={result.calculatedFor}
          natalHouses={result.natalHouses}
          currentPositions={result.currentPositions}
          natalAngles={result.natalAngles}
          howToRead={false}
        />
      </JumpTo>
    </>
  );
}
