"use client";

import { buttonVariants, cardVariants } from "@josefinaestevez/ui";
import Link from "next/link";
import { type MouseEvent, useEffect, useId, useRef, useState } from "react";
import HomeSky from "@/components/HomeSky";
import { useLanguage } from "@/components/LanguageProvider";
import SiteHeader from "@/components/SiteHeader";
import { useAuthUser } from "@/components/useAuthUser";
import { introSeenCookie, introWasSeen, START_PARAM } from "@/lib/home-intro";
import { signUpHref } from "@/lib/private-pages";
import { supabaseConfig } from "@/lib/supabase/config";
import { ASPECT_SYMBOLS, PLANET_SYMBOLS } from "@/lib/symbols";

type ReadingKey = "transits" | "chart" | "solarReturn" | "synastry";

/** The four readings, in the order the home page offers them; transits, the daily one, first. */
const READINGS: { key: ReadingKey; path: string; glyph: string }[] = [
  { key: "transits", path: "/transits", glyph: PLANET_SYMBOLS.Moon },
  { key: "chart", path: "/chart", glyph: "✦" },
  { key: "solarReturn", path: "/solar-return", glyph: PLANET_SYMBOLS.Sun },
  { key: "synastry", path: "/synastry", glyph: ASPECT_SYMBOLS.conjunction },
];

/** How long the intro takes to fade out after Start, before the readings rise in. */
const LEAVE_MS = 400;

/**
 * The home page. A guest's first visit on a device opens on an intro, the moving sky and one Start button, and Start
 * shows the readings (#366); later visits, and readers with an account, open on the readings. The server decides
 * from the cookies (lib/home-intro.ts), so `intro` is right from the first paint.
 */
export default function HomeView({ intro }: { intro: boolean }) {
  const signedIn = Boolean(useAuthUser());
  const [started, setStarted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // Skipped for good once seen: Back to this page replays the server's first answer, which the cookie set since
  // overrules, and a guest who signs in from the intro's header knows the app, even if they sign out again.
  const [skipped, setSkipped] = useState(() => typeof document !== "undefined" && introWasSeen(document.cookie));
  if (signedIn && !skipped) setSkipped(true);
  const showIntro = intro && !started && !skipped && !signedIn;

  // Once the readings show, later visits skip the intro.
  useEffect(() => {
    if (!showIntro) document.cookie = introSeenCookie;
  }, [showIntro]);

  function start(event: MouseEvent<HTMLAnchorElement>) {
    // Start is a link to the readings, which a click before the script runs follows; here they show in place.
    event.preventDefault();
    if (leaving) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setStarted(true);
    else {
      setLeaving(true);
      setTimeout(() => setStarted(true), LEAVE_MS);
    }
  }

  return (
    <>
      {/* The same bar as every page (#311), without the readings' links: the cards are them. */}
      <SiteHeader active={null} home />
      {showIntro ? <Intro leaving={leaving} onStart={start} /> : <Readings signedIn={signedIn} afterStart={started} />}
    </>
  );
}

function Intro({ leaving, onStart }: { leaving: boolean; onStart: (event: MouseEvent<HTMLAnchorElement>) => void }) {
  const { copy, href } = useLanguage();
  const { homeIntro } = copy;
  // Each line rises in a little after the one above it.
  const rise = "motion-safe:animate-home-rise";
  return (
    <main className="relative isolate flex flex-1 flex-col items-center justify-center overflow-hidden px-5 pb-16 pt-10 text-center">
      <HomeSky />
      <section
        className={`flex max-w-2xl flex-col items-center transition duration-400 ease-in ${
          leaving ? "-translate-y-6 opacity-0" : ""
        }`}
      >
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
          <a
            href={`${href("/")}?${START_PARAM}`}
            onClick={onStart}
            className={buttonVariants({ size: "lg", className: "min-w-36" })}
          >
            {homeIntro.start}
          </a>
        </div>
        <p className={`mt-5 font-text text-sm text-text-muted ${rise} [animation-delay:1000ms]`}>{homeIntro.fine}</p>
      </section>
    </main>
  );
}

function Readings({ signedIn, afterStart }: { signedIn: boolean; afterStart: boolean }) {
  const { copy, href } = useLanguage();
  const note = copy.homeNote;
  const heading = useRef<HTMLHeadingElement>(null);
  // After Start, focus moves to the new heading, so keyboard and screen reader users carry on from there.
  useEffect(() => {
    if (afterStart) heading.current?.focus();
  }, [afterStart]);
  // The cards rise in one after another after Start; on a visit that opens here they're simply there.
  const rise = afterStart ? "motion-safe:animate-home-rise" : "";
  const delays = ["", "[animation-delay:100ms]", "[animation-delay:200ms]", "[animation-delay:300ms]"];
  return (
    <main className="relative isolate flex flex-1 flex-col items-center overflow-hidden px-4 pb-14 pt-10 text-center sm:pt-12 lg:pb-11 lg:pt-10">
      <HomeSky dim />
      <div className="w-full max-w-3xl">
        <h1
          ref={heading}
          tabIndex={-1}
          className={`mb-3 text-balance font-display text-4xl font-light leading-tight text-text outline-hidden sm:text-5xl ${rise}`}
        >
          {copy.chooseTitle}
        </h1>
        <p className={`mx-auto mb-8 max-w-xl text-balance font-text text-base text-text-secondary sm:text-lg ${rise}`}>
          {copy.chooseIntro}
        </p>

        {/* The readings: each card is one link, named by its title. role="list" keeps the list in Safari, which drops
          it from lists styled without bullets. */}
        <ul role="list" aria-label={copy.readingsLabel} className="grid gap-4 text-left sm:grid-cols-2">
          {READINGS.map(({ key, path, glyph }, i) => (
            <ReadingCard
              key={key}
              href={href(path)}
              glyph={glyph}
              className={`${rise} ${afterStart ? delays[i] : ""}`}
              {...copy.readings[key]}
            />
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
    </main>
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
