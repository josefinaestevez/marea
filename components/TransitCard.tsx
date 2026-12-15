import { Card, Disclosure } from "@josefinaestevez/ui";
import { formatOrb } from "@/lib/natal/format";
import type { Planet, Transit, TransitIntensity, TransitTiming } from "@/types";
import type { Translations } from "@/lib/translations";
import { define, type GlossaryTerm } from "@/lib/glossary";
import GlossaryLink from "@/components/GlossaryLink";
import { useContext } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { ForSelfContext } from "@/components/ForSelf";
import { transitHouseLabel, transitPlacement, transitReading } from "@/lib/transit-reading-copy";
import { houseOf } from "@/lib/natal/angles";
import { transitContactText } from "@/lib/interpretations/chart-pairs";
import { formatTransitDegree, transitDay, transitTime, transitWhen } from "@/lib/transits/format";
import ApproximateMark from "@/components/ApproximateMark";
import ExplainThis from "@/components/ExplainThis";
import { transitSection } from "@/lib/explain-sections";
import { ASPECT_COLORS, ASPECT_SYMBOLS, PLANET_SYMBOLS } from "@/lib/symbols";
import { transitIntensity } from "@/lib/transits/rank";

interface TransitCardProps {
  transit: Transit;
  /** Depends on a birth time that wasn't given (a transit to the natal Moon). */
  approximate?: boolean;
  /** When the reading was calculated: its timing reads from then, so a saved reading stays true. */
  calculatedFor?: string;
  /** The birth chart's house cusps in the reader's house system, when a birth time is known (#290). */
  cusps?: number[];
}

const INTENSITY_BADGES: Record<TransitIntensity, string> = {
  strong: "bg-accent/10 text-accent border border-accent/30",
  moderate: "bg-text-secondary/10 text-text-secondary border border-text-secondary/20",
  mild: "text-text-secondary border border-text-secondary/10",
};

export default function TransitCard({ transit, approximate = false, calculatedFor, cusps }: TransitCardProps) {
  const { t, language, locale, names } = useLanguage();
  const { transitPlanet, natalPlanet, aspect } = transit;
  // From the score that orders the cards rather than the saved value, so the badges follow the order (#305).
  const intensity = transitIntensity(transit, !approximate);
  const label = t.transitCard.label(transit);
  const description = t.transitCard.description(transit);
  const forSelf = useContext(ForSelfContext);
  const reading = transitReading(transitPlanet, aspect.type, natalPlanet, language, forSelf);
  // The birth houses the moving planet is passing through and the natal planet sits in (#290).
  const transitHouse = cusps && houseOf(transit.transitPosition.longitude, cusps);
  const natalHouse = cusps && houseOf(transit.natalPosition.longitude, cusps);
  const sign = transit.transitPosition.sign;
  const placement = transitPlacement({ transitPlanet, sign, transitHouse, natalPlanet, natalHouse }, language, forSelf);
  const meaning = transitContactText(transitPlanet, natalPlanet, aspect.type, language, forSelf);
  const aspectColor = ASPECT_COLORS[aspect.type];
  const terms = new Map<GlossaryTerm, string>([
    [transitPlanet, names(transitPlanet)],
    [aspect.type, names(aspect.type)],
    [natalPlanet, names(natalPlanet)],
    ["natal", t.terms.natal],
    ["orb", t.terms.orb],
    [sign, names(sign)],
    ...(transitHouse ? ([["house", t.chart.house]] as const) : []),
  ]);

  return (
    <Card as="article">
      {/* Header row */}
      {/* On a phone the badge drops below first; on the narrowest the pair breaks only before the aspect (#313). */}
      <div className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="flex items-center gap-1.5 whitespace-nowrap font-text font-medium text-text">
            <span className="text-accent" aria-hidden>
              {PLANET_SYMBOLS[transitPlanet]}
            </span>
            {names(transitPlanet)}
            {transit.timing?.retrograde && (
              <span className="text-xs text-text-muted">
                <span aria-hidden>℞</span>
                <span className="sr-only"> ({t.transitCard.retrograde})</span>
              </span>
            )}
          </span>
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className={`text-base ${aspectColor}`} aria-hidden>
              {ASPECT_SYMBOLS[aspect.type]}
            </span>
            <span className="flex items-center gap-1.5 font-text text-text-secondary">
              <span aria-hidden>{PLANET_SYMBOLS[natalPlanet]}</span>
              {t.transitCard.natalPlanet(natalPlanet)}
            </span>
          </span>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
          {approximate && <ApproximateMark badge />}
          <span className={`rounded-full px-2.5 py-0.5 font-text text-xs ${INTENSITY_BADGES[intensity]}`}>
            {t.transitCard.intensity[intensity]}
          </span>
        </div>
      </div>

      {/* Label */}
      <h3 className="mb-2 font-display text-base font-medium text-text">{label}</h3>

      {/* Description */}
      {/* The one-line prompt speaks to the reader, so it's left out of someone else's reading. */}
      {forSelf && <p className="font-text text-sm leading-relaxed text-text-secondary">{description}</p>}

      {reading && <p className="mt-3 font-text text-sm leading-relaxed text-text/85">{reading}</p>}
      <p className="mt-3 font-text text-sm leading-relaxed text-text/85">{placement}</p>
      {/* What the two planets can mean together, in the words the birth chart and solar return use (#209). */}
      {meaning && <p className="mt-3 font-text text-sm leading-relaxed text-text/85">{meaning}</p>}

      {transit.timing && (
        <TimingLine
          timing={transit.timing}
          planet={transitPlanet}
          t={t.transitCard}
          locale={locale}
          approximate={approximate}
          calculatedFor={calculatedFor}
        />
      )}

      <ExplainThis
        className="mt-3"
        context={label}
        // `approximate` already means "no birth time, and this transit depends on it".
        section={transitSection(transit, !approximate, transitHouse)}
      />

      <Disclosure
        className="mt-1"
        summary={
          <>
            {t.terms.toggle}
            <span className="sr-only"> ({label})</span>
          </>
        }
      >
        <dl className="space-y-2 text-xs">
          {[...terms].map(([term, name]) => (
            <div key={term}>
              <dt className="font-medium capitalize text-text/80">
                <GlossaryLink term={term} inline>
                  {name}
                </GlossaryLink>
              </dt>
              <dd className="leading-relaxed text-text-secondary">{define(term, language)}</dd>
            </div>
          ))}
        </dl>
      </Disclosure>

      {/* Footer metadata */}
      <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1.5 font-text text-xs text-text-secondary">
        <span className="inline-flex items-baseline gap-2">
          <span className={`capitalize font-medium ${aspectColor}`}>{names(aspect.type)}</span>
          <span aria-hidden>·</span>
          <span>
            {formatOrb(aspect.orb, locale)}° {t.terms.orb}
          </span>
        </span>
        <span>
          {names(transit.transitPosition.sign)} {formatTransitDegree(transit.transitPosition.degreeInSign, locale)}
          {transitHouse && `, ${transitHouseLabel(transitHouse, language)}`}
          {" → "}
          {names(transit.natalPosition.sign)} {formatTransitDegree(transit.natalPosition.degreeInSign, locale)}
          {natalHouse && `, ${transitHouseLabel(natalHouse, language)}`}
        </span>
      </div>
    </Card>
  );
}

const DAY = 86_400_000;

/** "Building: exact on Dec 18 · Lasts until Jan 3", and a note when the planet is turning around. */
function TimingLine({
  timing,
  planet,
  t,
  locale,
  approximate,
  calculatedFor,
}: {
  timing: TransitTiming;
  planet: Planet;
  t: Translations["transitCard"];
  locale: string;
  approximate: boolean;
  calculatedFor?: string;
}) {
  const now = calculatedFor ? new Date(calculatedFor) : new Date();
  const sameDay = (date: Date) => date.toDateString() === now.toDateString();
  const day = (date: Date) => transitDay(date, now, locale);
  const time = (date: Date) => transitTime(date, locale);
  const when = (date: Date) => transitWhen(date, now, locale, t);

  const peak = timing.exact ?? timing.closest;
  const peakDate = peak ? new Date(peak) : undefined;
  const past = peakDate ? peakDate.getTime() < now.getTime() : false;
  const end = timing.end ? new Date(timing.end) : undefined;
  // Without a birth time, the natal Moon may be hours (or, for slow planets, weeks) off: only the motion.
  const parts = approximate
    ? [t.motion[timing.motion]]
    : [
        peakDate
          ? `${t.motion[timing.motion]}: ${(timing.exact ? t.exact : t.closest)(when(peakDate), past)}`
          : t.motion[timing.motion],
        // A short transit (the Moon's) ends within hours, so its end gets a time too.
        end &&
          t.until(
            sameDay(end) ? time(end) : end.getTime() - now.getTime() < 2 * DAY ? `${day(end)}, ${time(end)}` : day(end)
          ),
      ];

  return (
    <div className="mt-2 font-text text-xs leading-relaxed text-text-muted">
      <p>{parts.filter(Boolean).join(" · ")}</p>
      {timing.station && <p>{t.station(planet, timing.station)}</p>}
    </div>
  );
}
