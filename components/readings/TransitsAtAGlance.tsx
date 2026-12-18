"use client";

import { useContext, useMemo } from "react";
import { cardVariants } from "@josefinaestevez/ui";
import ApproximateMark from "@/components/ApproximateMark";
import GlossaryLink from "@/components/GlossaryLink";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import { sectionTitle } from "@/components/readings/styles";
import { PLANET_ROLES } from "@/lib/glossary";
import { dependsOnBirthTime } from "@/lib/natal/time-sensitive";
import { transitGlanceCopy } from "@/lib/transit-glance-copy";
import { transitWhen } from "@/lib/transits/format";
import { dayGlance } from "@/lib/transits/glance";
import { PLANET_SYMBOLS } from "@/lib/symbols";
import { ReflectionQuestion } from "@/components/readings/StartHere";
import { pickReflectionPrompt } from "@/lib/reflection-prompt";
import { reflectionPromptTitle } from "@/lib/reflection-prompts";
import type { Transit } from "@/types";

const heading = "mb-2 font-text text-xs font-medium text-text-secondary";

/**
 * "Your energy for the day" on Transits (#290, renamed from "The day at a glance" in #362), like the birth chart's and the solar return's: which planets carry the
 * day, how easy or tense it leans, what is building or fading, and what is slow or quick, then, on the reader's own,
 * the day's question, which Start here used to hold (#361). Worked out in the browser from the transits shown, so
 * saved readings get it too.
 */
export default function TransitsAtAGlance({
  ranked,
  birthTimeKnown,
  calculatedFor,
}: {
  /** Most important first (rankTransits). */
  ranked: readonly Transit[];
  birthTimeKnown: boolean;
  /** When the reading was calculated, which "next to peak" reads from. */
  calculatedFor?: string;
}) {
  const { t: base, language, locale, names } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const t = transitGlanceCopy[language];
  const now = useMemo(() => (calculatedFor ? new Date(calculatedFor) : new Date()), [calculatedFor]);
  const glance = useMemo(() => dayGlance(ranked, birthTimeKnown, now), [ranked, birthTimeKnown, now]);
  const prompt = useMemo(() => (forSelf ? pickReflectionPrompt(ranked, language) : null), [forSelf, ranked, language]);
  const { lead, focus, tones, motion, pace, retrograde } = glance;
  const number = (n: number) => n.toLocaleString(locale);
  // Only conjunctions: nothing flows or rubs, so no line about the mix.
  const mostly =
    tones.easy > tones.tense ? "easy" : tones.tense > tones.easy ? "tense" : tones.easy > 0 ? "even" : null;
  const list = new Intl.ListFormat(locale, { type: "conjunction" });

  return (
    <section aria-labelledby="transits-at-a-glance">
      <h2 id="transits-at-a-glance" className={sectionTitle}>
        {t.title(forSelf)}
      </h2>
      <div
        className={cardVariants({
          variant: "muted",
          className: "space-y-5 px-5 py-4 font-text text-sm sm:px-5 sm:py-4",
        })}
      >
        <p className="text-xs leading-relaxed text-text-muted">{t.intro}</p>

        {lead && (
          <div>
            <h3 className={heading}>{t.weight}</h3>
            <ul className="space-y-1 text-text/90">
              <li>
                <span className="mr-1.5 text-accent" aria-hidden>
                  {PLANET_SYMBOLS[lead.planet]}
                </span>
                {t.lead(names(lead.planet), PLANET_ROLES[lead.planet][language], number(lead.count), lead.count)}
              </li>
              {focus && (
                <li>
                  <span className="mr-1.5 text-text-muted" aria-hidden>
                    {PLANET_SYMBOLS[focus.planet]}
                  </span>
                  {t.focus(names(focus.planet), PLANET_ROLES[focus.planet][language], number(focus.count), forSelf)}
                  {!birthTimeKnown && dependsOnBirthTime(focus.planet) && (
                    <>
                      {" "}
                      <ApproximateMark />
                    </>
                  )}
                </li>
              )}
            </ul>
          </div>
        )}

        <div>
          <h3 className={heading}>
            <GlossaryLink term="aspect" inline>
              {t.tones}
            </GlossaryLink>
          </h3>
          {mostly && <p className="text-text/90">{t.mostly[mostly]}</p>}
          <ul className="mt-1 space-y-0.5 text-xs text-text-secondary">
            {tones.easy > 0 && <li>{t.easy(number(tones.easy), tones.easy)}</li>}
            {tones.tense > 0 && <li>{t.tense(number(tones.tense), tones.tense)}</li>}
            {tones.meeting > 0 && <li>{t.meeting(number(tones.meeting), tones.meeting)}</li>}
          </ul>
        </div>

        {motion && (
          <div>
            <h3 className={heading}>{t.motion}</h3>
            <ul className="space-y-0.5 text-text/90">
              {motion.building > 0 && <li>{t.building(number(motion.building), motion.building)}</li>}
              {motion.fading > 0 && <li>{t.fading(number(motion.fading), motion.fading)}</li>}
            </ul>
            {motion.next && (
              <p className="mt-1 text-xs text-text-secondary">
                {t.next(
                  base.transitCard.label(motion.next),
                  transitWhen(
                    new Date((motion.next.timing!.exact ?? motion.next.timing!.closest)!),
                    now,
                    locale,
                    base.transitCard
                  )
                )}
              </p>
            )}
          </div>
        )}

        <div>
          <h3 className={heading}>{t.pace}</h3>
          <ul className="space-y-0.5 text-text/90">
            {pace.slow > 0 && <li>{t.slow(number(pace.slow), pace.slow)}</li>}
            {pace.quick > 0 && <li>{t.quick(number(pace.quick), pace.quick)}</li>}
          </ul>
          {retrograde.length > 0 && (
            <p className="mt-1 text-xs text-text-secondary">
              <GlossaryLink term="retrograde" inline>
                {t.retrogradeLabel}
              </GlossaryLink>
              {t.retrograde(list.format(retrograde.map((planet) => names(planet))), retrograde.length)}
            </p>
          )}
        </div>

        {prompt && (
          <ReflectionQuestion
            id="transits-at-a-glance-prompt"
            title={reflectionPromptTitle[language]}
            prompt={prompt}
            className="border-t border-accent/10 pt-5"
          />
        )}
      </div>
    </section>
  );
}
