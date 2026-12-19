"use client";

import { buttonVariants, cardVariants } from "@josefinaestevez/ui";
import Link from "next/link";
import { type MouseEvent, type RefObject, useId, useRef } from "react";
import HomeSky from "@/components/HomeSky";
import { useLanguage } from "@/components/LanguageProvider";
import SiteHeader from "@/components/SiteHeader";
import { useAuthUser } from "@/components/useAuthUser";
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

/**
 * The home page. A guest opens on an intro, the moving sky and one Start button, with the readings right below it;
 * Start scrolls down to them (#366, #372). Readers with an account open on the readings. The server decides from the
 * session cookie (lib/home-intro.ts), so `intro` is right from the first paint.
 */
export default function HomeView({ intro }: { intro: boolean }) {
  const signedIn = Boolean(useAuthUser());
  // A guest who signs in from the intro's header knows the app: the readings move up.
  const showIntro = intro && !signedIn;
  const heading = useRef<HTMLHeadingElement>(null);

  function start(event: MouseEvent<HTMLAnchorElement>) {
    // Start is a link to the readings' heading, which works without the script; here it scrolls smoothly, unless
    // the reader prefers less motion, and moves focus there for keyboard and screen reader users.
    event.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    heading.current?.focus({ preventScroll: true });
  }

  return (
    <>
      {/* The same bar as every page (#311), without the readings' links: the cards are them. */}
      <SiteHeader active={null} home />
      <main className="flex flex-1 flex-col">
        {showIntro && <Intro onStart={start} />}
        <Readings signedIn={signedIn} belowIntro={showIntro} heading={heading} />
      </main>
    </>
  );
}

/** The id of the readings' heading, which Start links to. */
const READINGS_ID = "readings";

function Intro({ onStart }: { onStart: (event: MouseEvent<HTMLAnchorElement>) => void }) {
  const { copy } = useLanguage();
  const { homeIntro } = copy;
  // Each line rises in a little after the one above it.
  const rise = "motion-safe:animate-home-rise";
  return (
    // One screen tall, under the header, so the readings start just below the fold.
    <section className="relative isolate flex min-h-[calc(100svh-3.5rem)] flex-col items-center justify-center overflow-hidden px-5 pb-16 pt-10 text-center">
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
          <a
            href={`#${READINGS_ID}`}
            onClick={onStart}
            className={buttonVariants({ size: "lg", className: "min-w-36" })}
          >
            {homeIntro.start}
            <span aria-hidden>↓</span>
          </a>
        </div>
        <p className={`mt-5 font-text text-sm text-text-muted ${rise} [animation-delay:1000ms]`}>{homeIntro.fine}</p>
      </div>
    </section>
  );
}

function Readings({
  signedIn,
  belowIntro,
  heading,
}: {
  signedIn: boolean;
  belowIntro: boolean;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  const { copy, href } = useLanguage();
  const note = copy.homeNote;
  // Under the intro, its heading is the page's h1 and this one a section heading.
  const Heading = belowIntro ? "h2" : "h1";
  return (
    <section
      aria-labelledby={READINGS_ID}
      className={`relative isolate flex flex-1 flex-col items-center overflow-hidden px-4 pb-14 text-center ${
        belowIntro ? "pt-16 sm:pt-20" : "pt-10 sm:pt-12 lg:pb-11 lg:pt-10"
      }`}
    >
      {!belowIntro && <HomeSky dim />}
      <div className="w-full max-w-3xl">
        <Heading
          ref={heading}
          id={READINGS_ID}
          tabIndex={-1}
          className="mb-3 scroll-mt-8 text-balance font-display text-4xl font-light leading-tight text-text outline-hidden sm:text-5xl"
        >
          {copy.chooseTitle}
        </Heading>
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
