"use client";

import { cardVariants } from "@josefinaestevez/ui";
import Link from "next/link";
import { useId } from "react";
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

export default function HomeView() {
  const { copy, href } = useLanguage();
  // "No account needed" is for guests (#328); the server renders it until a signed-in reader is known.
  const signedIn = Boolean(useAuthUser());
  const note = copy.homeNote;
  return (
    <>
      {/* The same bar as every page (#311), without the readings' links: the cards below are them. */}
      <SiteHeader active={null} home />
      <main className="relative flex flex-1 flex-col items-center px-4 pb-14 pt-12 text-center sm:pt-10 lg:pb-11 lg:pt-8">
        <div className="relative w-full max-w-3xl">
          {/* Headline: two lines on phones and tablets, one on wider screens so the page fits a laptop screen */}
          <h1 className="mb-5 font-display font-light text-5xl sm:text-6xl leading-tight text-text">
            {copy.heroStart} <br className="lg:hidden" />
            <span className="italic text-accent">{copy.heroEnd}</span>
          </h1>

          {/* Subtitle */}
          <p className="mx-auto mb-10 max-w-lg font-text text-lg lg:mb-7 text-text-secondary leading-relaxed">
            {copy.heroIntro}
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
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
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
    </>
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
}: {
  href: string;
  glyph: string;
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
        className:
          "group relative flex flex-col transition-colors hover:border-accent/45 hover:bg-accent/10 has-focus-visible:ring-2 has-focus-visible:ring-accent has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-surface",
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
