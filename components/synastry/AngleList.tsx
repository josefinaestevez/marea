"use client";

import { Disclosure } from "@josefinaestevez/ui";
import { usePersonLanguage } from "@/components/ForSelf";
import AspectList from "@/components/synastry/AspectList";
import { synastryCopy } from "@/lib/synastry-copy";
import type { ChartView, SynastryAngleContact } from "@/types";

/**
 * One person's planets on the other's Ascendant and Midheaven, behind one toggle with each meaning under its
 * line (#353); nothing when that chart has no angles.
 */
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
        <Disclosure summary={t.allAngleContacts(contacts.length)}>
          <AspectList aspects={contacts} a={a} b={b} chartA={chartA} chartB={chartB} meanings="shown" />
        </Disclosure>
      ) : (
        <p className="font-text text-sm text-text-secondary">{t.noAngleContacts(from.name, to.name)}</p>
      )}
    </div>
  );
}
