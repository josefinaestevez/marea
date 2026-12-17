"use client";

import { Header } from "@josefinaestevez/ui";
import Link from "next/link";
import AccountMenu, { AccountMenuSection } from "@/components/AccountMenu";
import FinishSaveAfterSignIn from "@/components/FinishSaveAfterSignIn";
import { useLanguage } from "@/components/LanguageProvider";
import { useAuthUser } from "@/components/useAuthUser";
import Wordmark from "@/components/Wordmark";
import { feedbackCopy } from "@/lib/feedback-copy";
import { glossaryCopy } from "@/lib/glossary-copy";

export type Section = "transits" | "chart" | "solar-return" | "synastry" | null;

/**
 * Every page's header (#311): the wordmark, the four readings and the account menu. On a phone the readings sit
 * behind a menu button, with Glossary and Feedback (in the footer on wider screens). Home passes `home`: its cards
 * already offer the readings, so its bar has only the wordmark and the account menu. Signed in on a phone, the account
 * links are in the same menu, under the readings (#332), so there's one menu, not two. Below it, a guest's save is
 * finished once they come back signed in from Google, Apple or a confirmation email (#348).
 */
export default function SiteHeader({ active, home = false }: { active: Section; home?: boolean }) {
  const { copy, href, language } = useLanguage();
  const user = useAuthUser();
  return (
    <>
      <Header
        brand={<Wordmark />}
        brandHref={href("/")}
        brandLabel={copy.home}
        linkComponent={Link}
        navLabel={copy.mainNav}
        menuLabel={copy.menu}
        items={
          home
            ? []
            : [
                { href: href("/transits"), label: copy.transits, active: active === "transits" },
                { href: href("/chart"), label: copy.birthChart, active: active === "chart" },
                { href: href("/solar-return"), label: copy.solarReturn, active: active === "solar-return" },
                { href: href("/synastry"), label: copy.synastry, active: active === "synastry" },
                { href: href("/glossary"), label: glossaryCopy[language].link, menuOnly: true },
                { href: "/feedback", label: feedbackCopy[language].link, menuOnly: true },
              ]
        }
        menuContent={user ? <AccountMenuSection user={user} /> : undefined}
        actions={<AccountMenu user={user} />}
      />
      <FinishSaveAfterSignIn user={user} />
    </>
  );
}
