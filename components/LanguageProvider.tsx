"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Footer, LanguageSwitcher, ToastProvider, type LinkProps } from "@josefinaestevez/ui";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { saveLanguage } from "@/app/language-action";
import { isLanguage, LEGACY_LANGUAGE_COOKIE, type Language } from "@/lib/language";
import { isLocalizedPath, localizedHref, pathWithoutLanguage, splitLanguage } from "@/lib/localized-href";
import { translations } from "@/lib/translations";
import { pageCopy, names } from "@/lib/page-copy";
import { feedbackCopy } from "@/lib/feedback-copy";
import { glossaryCopy } from "@/lib/glossary-copy";
import { privacyCopy } from "@/lib/privacy-copy";
import { supportUrl } from "@/lib/support-url";
import { INSTAGRAM_URL } from "@/lib/brand";

const LanguageContext = createContext<Language>("en");

/** Moves a public page to its address in `language`; other pages have one address, and the saved choice re-renders them. */
/** The language `showIn` is moving to, until it is on screen; the address changes before the layouts do. */
let moving: Language | null = null;

function showIn(router: ReturnType<typeof useRouter>, language: Language) {
  const { pathname, search, hash } = window.location;
  const path = pathWithoutLanguage(pathname);
  if (!isLocalizedPath(path)) return;
  moving = language;
  // Replace rather than push: both addresses are the same route, so a history entry for the other language
  // would come back from the router's cache in the wrong one.
  router.replace(localizedHref(path + search + hash, language), { scroll: false });
  // The router would only fetch the page itself; the layouts, which hold the language, need the refresh.
  // Entered details stay, as with any refresh.
  router.refresh();
}

export function LanguageProvider({
  children,
  language,
  hasPreference,
}: {
  children: ReactNode;
  language: Language;
  hasPreference: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    // Migrate preferences from before the app stored the choice in a cookie.
    try {
      if (hasPreference) {
        localStorage.removeItem(LEGACY_LANGUAGE_COOKIE);
        return;
      }
      const saved = localStorage.getItem(LEGACY_LANGUAGE_COOKIE);
      if (!isLanguage(saved)) return;
      void saveLanguage(saved)
        .then(() => {
          // A public page's address sets its language: move to the address in the saved one.
          if (saved !== language) showIn(router, saved);
        })
        .catch(() => {});
    } catch {
      // The browser may block access to local storage.
    }
    // Once per load: `language` changing afterwards is the visitor's own choice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPreference]);
  useEffect(() => {
    // Back and Forward between /chart and /es/chart reuse the router's cache for that one route, which holds
    // the language last shown. When the address names another language than the one on screen, load it afresh.
    const { language: prefixed, path } = splitLanguage(pathname);
    const shown = prefixed ?? "en";
    if (shown === language) moving = null;
    else if (isLocalizedPath(path) && shown !== moving) window.location.reload();
  }, [pathname, language]);
  const copy = pageCopy[language];
  return (
    <LanguageContext.Provider value={language}>
      {/* One place for the confirmations after an action (#356); errors stay next to what failed. */}
      <ToastProvider label={copy.notifications} dismissLabel={copy.dismiss}>
        {children}
      </ToastProvider>
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const language = useContext(LanguageContext);
  return {
    language,
    locale: language === "es" ? "es" : "en-US",
    t: translations[language],
    copy: pageCopy[language],
    names: names[language],
    /** A link to `path` in the language shown: `/es/chart` for `/chart` in Spanish. */
    href: (path: string) => localizedHref(path, language),
  };
}

const languages = [
  { code: "en", label: "EN", name: "English" },
  { code: "es", label: "ES", name: "Español" },
] as const;

// Written out in full so Next.js can inline it into the browser bundle.
const SUPPORT_URL = supportUrl(process.env.NEXT_PUBLIC_KOFI_URL);

/** The tip jar opens in a new tab, so a reading on screen is not lost. */
function FooterAnchor({ href, ...props }: LinkProps) {
  return href.startsWith("/") && !href.startsWith("//") ? (
    <Link href={href} {...props} />
  ) : (
    <a href={href} target="_blank" rel="noopener" {...props} />
  );
}

/** Instagram's glyph drawn in `currentColor`, with its name for screen readers; inline, so the CSP needs no image host. */
function InstagramIcon({ label }: { label: string }) {
  return (
    // 14px wide on a phone; its 44px height and the gaps around it keep a 24px target free of its neighbours
    // (WCAG 2.5.8's spacing exception).
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className="size-3.5 sm:size-4"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.25" cy="6.75" r="0.6" fill="currentColor" stroke="none" />
      </svg>
      <span className="sr-only">{label}</span>
    </>
  );
}

export function AppFooter() {
  const { language, copy, href, t } = useLanguage();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const switchTo = (choice: Language) =>
    startTransition(async () => {
      await saveLanguage(choice);
      showIn(router, choice);
    });
  // On Windows and Linux a closed select changes on arrow keys and typing, so a keyboard choice waits for Enter or
  // for focus to leave, instead of reloading the page in another language on the first key (WCAG 3.2.2).
  const [pending, setPending] = useState<Language | null>(null);
  const lastKey = useRef<string | null>(null);
  const shown = pending ?? language;
  const apply = () => {
    if (pending && pending !== language) switchTo(pending);
    setPending(null);
  };
  const choose = (choice: Language) => {
    const key = lastKey.current;
    lastKey.current = null;
    if (key && key !== "Enter" && key !== " ") setPending(choice);
    else {
      setPending(null);
      if (choice !== language) switchTo(choice);
    }
  };
  return (
    <Footer
      linkComponent={FooterAnchor}
      // On a phone, smaller and closer together, so the language and every link fit one row (#359, #419). Below 390px
      // (narrow Androids) the Spanish row has no room left for the Instagram icon, so it shows from there up (#431).
      className="max-sm:gap-x-1 max-sm:px-2 max-sm:[&>div:last-child]:gap-x-1.5 max-sm:[&_a]:text-[0.625rem] max-sm:[&_a]:tracking-normal max-[390px]:[&_a[href*=instagram]]:hidden"
      links={[
        { href: href("/glossary"), label: glossaryCopy[language].link },
        { href: "/feedback", label: feedbackCopy[language].link },
        { href: href("/privacy"), label: privacyCopy[language].title },
        ...(SUPPORT_URL ? [{ href: SUPPORT_URL, label: t.supportLink }] : []),
        // An icon only, in the links' colour, so it takes little room in the row (#431).
        { href: INSTAGRAM_URL, label: <InstagramIcon label={t.instagramLink} /> },
      ]}
    >
      {/* A globe and the current code, so the footer fits one line on a phone (#359). */}
      <span
        className="contents"
        onPointerDownCapture={() => (lastKey.current = null)}
        onKeyDownCapture={(event) => {
          lastKey.current = event.key;
          if (event.key === "Enter") apply();
          else if (event.key === "Escape") setPending(null);
        }}
        onBlur={apply}
      >
        <LanguageSwitcher
          variant="compact"
          languages={languages}
          value={shown}
          onChange={choose}
          // The visible code is part of the name, so "EN" or "ES" said aloud finds the control (WCAG 2.5.3).
          label={`${copy.language} (${shown.toUpperCase()})`}
        />
      </span>
    </Footer>
  );
}
