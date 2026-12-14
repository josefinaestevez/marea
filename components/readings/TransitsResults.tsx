"use client";

import { useContext, type ReactNode } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { Card } from "@josefinaestevez/ui";
import TransitReading from "@/components/TransitReading";
import { ForSelfContext } from "@/components/ForSelf";
import { journalCopy } from "@/lib/journal-copy";
import type { BirthData, TransitResult } from "@/types";
import ReflectionPrompt from "./ReflectionPrompt";
import { rankTransits } from "@/lib/transits/rank";

/** Today's transits: the reflection question, the journal controls (`children`) and the reading itself. */
export default function TransitsResults({
  result,
  birthData,
  savedToday,
  timeNoticeShown,
  onOpenChart,
  children,
}: {
  result: TransitResult;
  birthData: BirthData;
  /** Whether this is today's saved reading, reopened. */
  savedToday: boolean;
  timeNoticeShown: boolean;
  onOpenChart: () => void;
  children?: ReactNode;
}) {
  const { language } = useLanguage();
  const forSelf = useContext(ForSelfContext);

  return (
    <>
      {/* A curated question for the reader's own transits; not shown on someone else's. */}
      {forSelf && (
        <Card className="mb-6">
          {/* The question comes from the first card, so it reads the transits in the cards' order. */}
          <ReflectionPrompt transits={rankTransits(result.transits, Boolean(birthData.birthTime))} />
        </Card>
      )}
      {savedToday && <p className="mb-6 text-center text-sm text-text-secondary">{journalCopy[language].savedToday}</p>}
      {children}
      <TransitReading
        transits={result.transits}
        natalPositions={result.natalPositions}
        birthTimeKnown={Boolean(birthData.birthTime)}
        timeNoticeShown={timeNoticeShown}
        onOpenChart={onOpenChart}
        calculatedFor={result.calculatedFor}
      />
    </>
  );
}
