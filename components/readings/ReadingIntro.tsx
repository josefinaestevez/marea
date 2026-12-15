import type { ReactNode } from "react";
import { Disclosure } from "@josefinaestevez/ui";

/**
 * What the reading is ("What is a birth chart?"), closed at the top of the reading so beginners can find it without
 * it pushing the chart down for everyone else (#293). Transits' "What are transits?" (HowToRead) looks the same.
 */
export default function ReadingIntro({
  summary,
  className,
  children,
}: {
  summary: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Disclosure summary={summary} className={className} data-testid="reading-intro">
      <div className="space-y-3">{children}</div>
    </Disclosure>
  );
}
