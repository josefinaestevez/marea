"use client";

import { Header } from "@josefinaestevez/ui";
import Link from "next/link";
import AccountMenu, { AccountMenuSection } from "@/components/AccountMenu";
import FinishSaveAfterSignIn from "@/components/FinishSaveAfterSignIn";
import { useLanguage } from "@/components/LanguageProvider";
import { useAuthUser } from "@/components/useAuthUser";
import Wordmark from "@/components/Wordmark";

export type Section = "transits" | "chart" | "solar-return" | "synastry" | null;

/**
 * Every page's header (#311): the wordmark, the four readings and the account menu. On a phone the readings sit
 * behind a menu button; Glossary and Feedback are only in the footer (#365). Home passes `home`: its cards
 * (or, on a first visit, its intro's Start) lead to the readings, so its bar has only the wordmark and the account menu. Signed in on a phone, the account
 * links are in the same menu, under the readings (#332), so there's one menu, not two. Below it, a guest's save is
 * finished once they come back signed in from Google, Apple or a confirmation email (#348).
 */
export default function SiteHeader({ active, home = false }: { active: Section; home?: boolean }) {
  const { copy, href } = useLanguage();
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
              ]
        }
        menuContent={user ? <AccountMenuSection /> : undefined}
        actions={<AccountMenu user={user} />}
      />
      <FinishSaveAfterSignIn user={user} />
    </>
  );
}
