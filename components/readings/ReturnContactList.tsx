"use client";

import { formatOrb } from "@/lib/natal/format";
import { useContext } from "react";
import ApproximateMark from "@/components/ApproximateMark";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import Meaning from "@/components/readings/Meaning";
import AspectSign from "@/components/readings/AspectSign";
import { chartApproximate } from "@/lib/explain-sections";
import { MEANING_TOGGLE } from "@/lib/aspect-meaning-copy";
import { returnContactText } from "@/lib/interpretations/chart-pairs";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import { isReturnAngleContact, type ReturnAngleContact, type ReturnKeyContact } from "@/lib/solar-return-overlay";
import type { ChartView } from "@/types";

/** "Year's Venus ☍ opposition birth Ascendant (on the birth Descendant)". */
function AngleContactText({ contact: { planet, angle, aspect } }: { contact: ReturnAngleContact }) {
  const { language, names } = usePersonLanguage();
  const t = solarReturnCopy[language].compare;
  return (
    <>
      {t.returnPlanet(names(planet))} <AspectSign type={aspect.type} /> {t.birthAngles[angle]}
      {aspect.type === "opposition" && (
        <span className="text-text-secondary"> ({t.onOpposite(t.oppositeAngles[angle])})</span>
      )}
    </>
  );
}

/**
 * Contacts from the year's planets to the birth planets and angles, with their orbs and, for the contacts
 * between planets, what each can mean (#209): shown, or behind a toggle.
 */
export default function ReturnContactList({
  contacts,
  chart,
  natal,
  showAngleTag = false,
  meanings,
}: {
  contacts: ReturnKeyContact[];
  /** The return chart: without a birth time its Moon is approximate. */
  chart: ChartView;
  natal: ChartView;
  /** Marks the contacts to an angle, where the list mixes them with aspects. */
  showAngleTag?: boolean;
  meanings?: "shown" | "toggle";
}) {
  const { language, locale, names, t: base } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const t = solarReturnCopy[language].compare;
  return (
    <ul className="divide-y divide-accent/10">
      {contacts.map((contact) => (
        <li key={contact.id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 font-text text-sm">
          <span className="text-text/90">
            {isReturnAngleContact(contact) ? (
              <AngleContactText contact={contact} />
            ) : (
              <>
                {t.returnPlanet(names(contact.returnPlanet))} <AspectSign type={contact.aspect.type} />{" "}
                {t.natalPlanet(names(contact.natalPlanet))}
              </>
            )}
            {(isReturnAngleContact(contact)
              ? chartApproximate(chart, contact.planet)
              : chartApproximate(chart, contact.returnPlanet) || chartApproximate(natal, contact.natalPlanet)) && (
              <>
                {" "}
                <ApproximateMark />
              </>
            )}
          </span>
          <span className="text-xs text-text-muted">
            {showAngleTag && isReturnAngleContact(contact) && `${t.angleTag} · `}
            {formatOrb(contact.aspect.orb, locale)}° {base.terms.orb}
          </span>
          {meanings && !isReturnAngleContact(contact) && (
            <Meaning
              text={returnContactText(
                contact.returnPlanet,
                contact.natalPlanet,
                contact.aspect.type,
                language,
                forSelf
              )}
              toggle={meanings === "toggle"}
              label={MEANING_TOGGLE[language]}
              context={`${t.returnPlanet(names(contact.returnPlanet))} ${names(contact.aspect.type)} ${t.natalPlanet(names(contact.natalPlanet))}`}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
