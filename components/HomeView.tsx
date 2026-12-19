"use client";

import { Alert, Button, buttonVariants, cardVariants } from "@josefinaestevez/ui";
import Link from "next/link";
import { type RefObject, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import BirthForm from "@/components/BirthForm";
import HomeSky from "@/components/HomeSky";
import { useLanguage } from "@/components/LanguageProvider";
import SiteHeader from "@/components/SiteHeader";
import { useChartSettings } from "@/components/readings/useChartSettings";
import { useReadingRequest } from "@/components/readings/useReadingRequest";
import { useAuthUser } from "@/components/useAuthUser";
import type { BirthDateRangeError } from "@/lib/birth-date";
import {
  daysToBirthday,
  forgetGuestSky,
  readGuestSky,
  readServerGuestSky,
  saveGuestSky,
  subscribeGuestSky,
} from "@/lib/guest-sky";
import { bigThree } from "@/lib/natal/overview";
import { chartView } from "@/lib/natal/view";
import { signUpHref } from "@/lib/private-pages";
import { profilesCopy } from "@/lib/profiles-copy";
import { checkBirthDetails } from "@/lib/readings/requests";
import { isNatalChart, isTransitResult } from "@/lib/readings/replies";
import { supabaseConfig } from "@/lib/supabase/config";
import { ASPECT_SYMBOLS, PLANET_SYMBOLS, SIGN_SYMBOLS } from "@/lib/symbols";
import { rankTransits } from "@/lib/transits/rank";
import type { BirthData, BirthPlaceError, TransitInputField } from "@/types";

type ReadingKey = "transits" | "chart" | "solarReturn" | "synastry";

/** The four readings, in the order the home page offers them; transits, the daily one, first. */
const READINGS: { key: ReadingKey; path: string; glyph: string }[] = [
  { key: "transits", path: "/transits", glyph: PLANET_SYMBOLS.Moon },
  { key: "chart", path: "/chart", glyph: "✦" },
  { key: "solarReturn", path: "/solar-return", glyph: PLANET_SYMBOLS.Sun },
  { key: "synastry", path: "/synastry", glyph: ASPECT_SYMBOLS.conjunction },
];

/**
 * The home page. A guest opens on an intro, the moving sky and one Start button. Start asks for their birth details
 * once, then shows "Your sky": their Sun, Moon and Ascendant and the four readings, each with a line about them
 * (#366, #374). The details stay in this tab's memory (lib/guest-sky.ts), so a guest who comes back from a reading
 * in the same visit lands on their sky, and a reload starts over. Readers with an account open on the readings. The
 * server decides from the session cookie (lib/home-intro.ts), so `intro` is right from the first paint.
 */
export default function HomeView({ intro }: { intro: boolean }) {
  const signedIn = Boolean(useAuthUser());
  const sky = useSyncExternalStore(subscribeGuestSky, readGuestSky, readServerGuestSky);
  const [started, setStarted] = useState(false);
  // "Change my details" shows the form again over the sky, filled in.
  const [editing, setEditing] = useState(false);
  // A guest who signs in from the intro's header knows the app: the readings move up.
  const guest = intro && !signedIn;
  const step = !guest ? "readings" : sky && !editing ? "sky" : started || editing ? "details" : "intro";

  // Each step replaces the one before: start it at the top, with focus on its heading.
  const heading = useRef<HTMLHeadingElement>(null);
  const [shownStep, setShownStep] = useState(step);
  if (shownStep !== step) setShownStep(step);
  // Not on arrival (a guest back from a reading lands on their sky): only when a step replaces another.
  const arrived = useRef(false);
  useEffect(() => {
    if (!arrived.current) {
      arrived.current = true;
      return;
    }
    if (shownStep === "intro" || shownStep === "readings") return;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [shownStep]);

  return (
    <>
      {/* The same bar as every page (#311), without the readings' links: the cards are them. */}
      <SiteHeader active={null} home />
      <main className="flex flex-1 flex-col">
        {step === "intro" && <Intro onStart={() => setStarted(true)} />}
        {step === "details" && (
          <Details
            heading={heading}
            initial={editing ? sky?.birthData : undefined}
            onDone={() => setEditing(false)}
            onCancel={editing ? () => setEditing(false) : undefined}
          />
        )}
        {step === "sky" && sky && (
          <YourSky
            heading={heading}
            birthData={sky.birthData}
            onChange={() => setEditing(true)}
            onForget={() => {
              setStarted(false);
              forgetGuestSky();
            }}
          />
        )}
        {step === "readings" && <Readings signedIn={signedIn} />}
      </main>
    </>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  const { copy, href } = useLanguage();
  const { homeIntro, homeSky } = copy;
  // Each line rises in a little after the one above it.
  const rise = "motion-safe:animate-home-rise";
  return (
    <section className="relative isolate flex flex-1 flex-col items-center justify-center overflow-hidden px-5 pb-16 pt-10 text-center">
      <HomeSky />
      <div className="flex max-w-2xl flex-col items-center">
        <p className={`arcana-eyebrow tracking-[0.16em] ${rise}`}>{homeIntro.eyebrow}</p>
        <h1
          className={`mb-6 mt-5 font-display text-5xl font-light leading-[1.05] text-text sm:text-7xl ${rise} [animation-delay:250ms]`}
        >
          {copy.heroStart}
          <br />
          <span className="italic text-accent">{copy.heroEnd}</span>
        </h1>
        <p
          className={`mb-9 max-w-xl font-text text-lg leading-relaxed text-text-secondary sm:text-xl ${rise} [animation-delay:500ms]`}
        >
          {homeIntro.lead}
        </p>
        <div className={`${rise} [animation-delay:800ms]`}>
          {/* A link to the transits, which works without the script (and for crawlers); here it asks for the
            details in place. */}
          <a
            href={href("/transits")}
            onClick={(event) => {
              event.preventDefault();
              onStart();
            }}
            className={buttonVariants({ size: "lg", className: "min-w-36" })}
          >
            {homeIntro.start}
            <span aria-hidden>→</span>
          </a>
        </div>
        <p className={`mt-5 font-text text-sm text-text-muted ${rise} [animation-delay:1000ms]`}>{homeIntro.fine}</p>
        {/* For a guest who'd rather pick a reading than give their details first. */}
        <nav
          aria-label={copy.readingsLabel}
          className={`mt-10 font-text text-sm text-text-secondary ${rise} [animation-delay:1200ms]`}
        >
          <span>{homeSky.skipLead}</span>{" "}
          <ul role="list" className="inline">
            {READINGS.map(({ key, path }, i) => (
              <li key={key} className="inline">
                {i > 0 && <span aria-hidden> · </span>}
                <Link
                  href={href(path)}
                  className="focus-ring rounded-sm text-accent underline-offset-4 hover:underline"
                >
                  {copy.readings[key].title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}

/** A guest's birth details, asked once after Start; checked like any reading's before "Your sky" shows. */
function Details({
  heading,
  initial,
  onDone,
  onCancel,
}: {
  heading: RefObject<HTMLHeadingElement | null>;
  initial?: BirthData;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const { copy, language } = useLanguage();
  const { homeSky } = copy;
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);
  const [invalid, setInvalid] = useState<{
    field: TransitInputField;
    dateError?: BirthDateRangeError;
    placeError?: BirthPlaceError;
  } | null>(null);

  async function submit(data: BirthData) {
    setChecking(true);
    setCheckFailed(false);
    setInvalid(null);
    const check = await checkBirthDetails(data, language);
    setChecking(false);
    if (check.status === "invalid") {
      setInvalid({ field: check.field, dateError: check.birthDateError, placeError: check.birthPlaceError });
    } else if (check.status === "failed") {
      setCheckFailed(true);
    } else {
      saveGuestSky({ birthData: data });
      onDone();
    }
  }

  return (
    <section className="relative isolate flex flex-1 flex-col items-center overflow-hidden px-4 pb-14 pt-10 sm:pt-12">
      <HomeSky dim />
      <div className="w-full max-w-md">
        <h1
          ref={heading}
          tabIndex={-1}
          className="mb-3 text-balance font-display text-4xl font-light leading-tight text-text outline-hidden sm:text-5xl"
        >
          {homeSky.detailsTitle}
        </h1>
        <p className="mb-8 font-text text-base text-text-secondary">{homeSky.detailsIntro}</p>
        <div className={cardVariants({ variant: "default" })}>
          <BirthForm
            idPrefix="home-"
            initial={initial}
            onSubmit={submit}
            isLoading={checking}
            invalidField={invalid?.field ?? null}
            birthDateError={invalid?.dateError}
            birthPlaceError={invalid?.placeError}
            checkFailed={checkFailed}
            onEdit={(field) => {
              setCheckFailed(false);
              if (invalid?.field === field) setInvalid(null);
            }}
            onInvalid={(field, dateError, placeError) => setInvalid({ field, dateError, placeError })}
            submitLabel={homeSky.submit}
            loadingLabel={homeSky.loading}
            cancel={
              onCancel && (
                <Button type="button" variant="ghost" onClick={onCancel}>
                  {profilesCopy[language].cancel}
                </Button>
              )
            }
          />
        </div>
      </div>
    </section>
  );
}

/** "Your sky": the guest's Sun, Moon and Ascendant, then the four readings, each with a line about them. */
function YourSky({
  heading,
  birthData,
  onChange,
  onForget,
}: {
  heading: RefObject<HTMLHeadingElement | null>;
  birthData: BirthData;
  onChange: () => void;
  onForget: () => void;
}) {
  const { copy, href, names, t } = useLanguage();
  const { homeSky } = copy;
  const [settings] = useChartSettings();
  const chart = useReadingRequest("/api/chart", birthData, [birthData], isNatalChart);
  const transits = useReadingRequest("/api/transits", birthData, [birthData], isTransitResult);
  const three = typeof chart.state === "object" ? bigThree(chartView(chart.state, settings)) : null;
  const top =
    typeof transits.state === "object"
      ? rankTransits(transits.state.transits, Boolean(birthData.birthTime))[0]
      : undefined;
  // The reader's own date, read in the browser only: the server never has the details.
  const days = useSyncExternalStore(
    subscribeNever,
    () => daysToBirthday(birthData.birthDate, new Date()),
    () => null
  );

  const lines: Record<ReadingKey, string | undefined> = {
    transits:
      typeof transits.state !== "object"
        ? undefined
        : top
          ? homeSky.transits(t.transitCard.label(top))
          : homeSky.transitsQuiet,
    chart: homeSky.chart,
    solarReturn: days === null ? undefined : homeSky.solarReturn(days),
    synastry: homeSky.synastry,
  };
  const linkClass = "focus-ring rounded-sm text-accent underline-offset-4 hover:underline";

  return (
    <section className="relative isolate flex flex-1 flex-col items-center overflow-hidden px-4 pb-14 pt-10 text-center sm:pt-12">
      <HomeSky dim />
      <div className="w-full max-w-3xl">
        <h1
          ref={heading}
          tabIndex={-1}
          className="mb-6 font-display text-4xl font-light leading-tight text-text outline-hidden sm:text-5xl"
        >
          {homeSky.title}
        </h1>

        <div aria-live="polite" className="mb-8 min-h-12">
          {chart.state === "loading" && <p className="font-text text-sm text-text-muted">{homeSky.loading}</p>}
          {chart.state === "error" && (
            <Alert appearance="inline" className="mx-auto max-w-md text-left">
              {homeSky.loadError}{" "}
              <button type="button" onClick={chart.retry} className={linkClass}>
                {t.chart.retry}
              </button>
            </Alert>
          )}
          {three && (
            <ul role="list" aria-label={homeSky.bigThreeLabel} className="flex flex-wrap justify-center gap-2">
              {(
                [
                  ["sun", homeSky.sun, PLANET_SYMBOLS.Sun, three.sun],
                  ["moon", homeSky.moon, PLANET_SYMBOLS.Moon, three.moon],
                  ["ascendant", homeSky.ascendant, "AC", three.ascendant],
                ] as const
              ).map(([key, label, glyph, sign]) => (
                <li
                  key={key}
                  className="flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-1.5 font-text text-sm text-text"
                >
                  <span aria-hidden className="font-display text-accent">
                    {glyph}
                  </span>
                  <span className="text-text-secondary">{label}</span>{" "}
                  {sign ? (
                    <span>
                      <span aria-hidden className="text-accent">
                        {SIGN_SYMBOLS[sign]}
                      </span>{" "}
                      {names(sign)}
                    </span>
                  ) : (
                    <span className="text-text-muted">{homeSky.noAscendant}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* The details last only as long as this tab: the way to keep them is an account (#374). Right under the big
          three, as wide as the readings' grid; text and button side by side from sm up. */}
        {supabaseConfig && (
          <div
            className={cardVariants({
              variant: "default",
              className: "mb-4 flex flex-col gap-4 text-left sm:flex-row sm:items-center sm:justify-between sm:gap-6",
            })}
          >
            <div>
              <h2 className="mb-1 font-display text-2xl text-text">{homeSky.keepTitle}</h2>
              <p className="font-text text-sm leading-relaxed text-text-secondary">{homeSky.keepBody}</p>
            </div>
            {/* After sign-up, the account page, where they add their details (they don't survive the page load). */}
            <a
              href={signUpHref("/account")}
              className={buttonVariants({ size: "md", className: "shrink-0 self-start sm:self-center" })}
            >
              {homeSky.keepLink}
            </a>
          </div>
        )}

        <ul role="list" aria-label={copy.readingsLabel} className="grid gap-4 text-left sm:grid-cols-2">
          {READINGS.map(({ key, path, glyph }) => (
            <ReadingCard
              key={key}
              href={href(path)}
              glyph={glyph}
              {...copy.readings[key]}
              description={lines[key] ?? copy.readings[key].description}
            />
          ))}
        </ul>

        <p className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 font-text text-sm">
          <button type="button" onClick={onChange} className={linkClass}>
            {homeSky.change}
          </button>
          <button type="button" onClick={onForget} className={linkClass}>
            {homeSky.forget}
          </button>
        </p>
      </div>
    </section>
  );
}

const subscribeNever = () => () => {};

/** The four readings, for readers with an account (and readers whose sign-in state is still settling). */
function Readings({ signedIn }: { signedIn: boolean }) {
  const { copy, href } = useLanguage();
  const note = copy.homeNote;
  return (
    <section className="relative isolate flex flex-1 flex-col items-center overflow-hidden px-4 pb-14 pt-10 text-center sm:pt-12 lg:pb-11 lg:pt-10">
      <HomeSky dim />
      <div className="w-full max-w-3xl">
        <h1 className="mb-3 text-balance font-display text-4xl font-light leading-tight text-text sm:text-5xl">
          {copy.chooseTitle}
        </h1>
        <p className="mx-auto mb-8 max-w-xl text-balance font-text text-base text-text-secondary sm:text-lg">
          {copy.chooseIntro}
        </p>

        {/* The readings: each card is one link, named by its title. role="list" keeps the list in Safari, which drops
          it from lists styled without bullets. */}
        <ul role="list" aria-label={copy.readingsLabel} className="grid gap-4 text-left sm:grid-cols-2">
          {READINGS.map(({ key, path, glyph }) => (
            <ReadingCard key={key} href={href(path)} glyph={glyph} {...copy.readings[key]} />
          ))}
        </ul>

        {/* One note under the cards, for the reader's sign-in state (#358). A guest's link opens the sign-in page on
          Create an account, then the journal; a signed-in reader's goes to the journal. Plain links, so proxy.ts
          decides on each visit: the client router would keep a guest's redirect to the sign-in page for /journal,
          and send the reader back there after signing in. */}
        <p className="mx-auto mt-6 max-w-md font-text text-sm lg:max-w-3xl text-text-secondary">
          {supabaseConfig ? (
            <>
              {signedIn ? note.signedIn : note.guest}{" "}
              <a
                href={signedIn ? "/journal" : signUpHref("/journal")}
                className="focus-ring rounded-sm text-accent underline-offset-4 hover:underline"
              >
                {signedIn ? note.signedInLink : note.guestLink}
              </a>
            </>
          ) : (
            note.noAccounts
          )}
        </p>
      </div>
    </section>
  );
}

/**
 * A reading as a card. The title's link stretches over the whole card, so the card is one link named by its title
 * (its visible text, for voice control), while the label and description stay outside the name.
 */
function ReadingCard({
  href,
  glyph,
  eyebrow,
  title,
  description,
  className = "",
}: {
  href: string;
  glyph: string;
  className?: string;
  eyebrow: string;
  title: string;
  description: string;
}) {
  const descriptionId = useId();
  return (
    <li
      className={cardVariants({
        // All four alike (#311): no card looks picked before the reader picks one.
        variant: "default",
        className: `group relative flex flex-col transition-colors hover:border-accent/45 hover:bg-accent/10 has-focus-visible:ring-2 has-focus-visible:ring-accent has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-surface ${className}`,
      })}
    >
      <p className="mb-2 flex items-center justify-between">
        <span className="arcana-eyebrow">{eyebrow}</span>
        <span aria-hidden className="font-display text-xl text-accent/70">
          {glyph}
        </span>
      </p>
      <h2 className="mb-2 flex items-baseline justify-between gap-3 font-display text-2xl text-text">
        <Link
          href={href}
          aria-describedby={descriptionId}
          className="rounded-sm outline-hidden after:absolute after:inset-0 after:rounded-xl after:content-['']"
        >
          {title}
        </Link>
        <span
          aria-hidden
          className="pointer-events-none font-text text-sm text-accent transition-transform group-hover:translate-x-1"
        >
          →
        </span>
      </h2>
      <p id={descriptionId} className="font-text text-sm leading-relaxed text-text-secondary">
        {description}
      </p>
    </li>
  );
}
