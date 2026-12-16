"use client";

import type { ReactNode } from "react";
import TransitReading from "@/components/TransitReading";
import type { BirthData, TransitResult } from "@/types";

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
    </>
  );
}
