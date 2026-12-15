"use client";

import { usePersonLanguage } from "@/components/ForSelf";
import AspectList from "@/components/synastry/AspectList";
import { synastryCopy } from "@/lib/synastry-copy";
import type { ChartView, SynastryAngleContact } from "@/types";

/** One person's planets on the other's Ascendant and Midheaven; nothing when that chart has no angles. */
export default function AngleList({
  from,
  to,
  contacts,
  chartA,
  chartB,
  a,
  b,
}: {
  from: { name: string };
  to: { name: string };
  contacts?: SynastryAngleContact[];
  a: { name: string };
  b: { name: string };
  chartA: ChartView;
  chartB: ChartView;
}) {
  const { language } = usePersonLanguage();
  const t = synastryCopy[language];
  if (!contacts) return null;
  return (
    <div>
      <h4 className="mb-1 font-text text-sm text-text">{t.onAnglesOf(from.name, to.name)}</h4>
      {contacts.length > 0 ? (
        <AspectList aspects={contacts} a={a} b={b} chartA={chartA} chartB={chartB} meanings="toggle" />
      ) : (
        <p className="font-text text-sm text-text-secondary">{t.noAngleContacts(from.name, to.name)}</p>
      )}
    </div>
  );
}
