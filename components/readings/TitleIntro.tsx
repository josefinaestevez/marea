"use client";

import { useContext } from "react";
import HowToRead from "@/components/HowToRead";
import ReadingIntro from "@/components/readings/ReadingIntro";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import { solarReturnCopy } from "@/lib/solar-return-copy";

/**
 * The reading's "What is…?", right under the results title it belongs to (#340), rather than at the top of the
 * reading below the notices: "What are transits?" (once there are transits to read), "What is a birth chart?" or
 * "What is a solar return?".
 */
export default function TitleIntro({
  view,
  transitsShown,
}: {
  view: "transits" | "chart" | "solar-return";
  transitsShown: boolean;
}) {
  const {
    language,
    t: { chart },
  } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  if (view === "transits") return transitsShown ? <HowToRead /> : null;
  if (view === "chart") return <ReadingIntro summary={chart.introTitle}>{chart.intro}</ReadingIntro>;
  const t = solarReturnCopy[language];
  return <ReadingIntro summary={t.introTitle}>{t.intro(forSelf)}</ReadingIntro>;
}
