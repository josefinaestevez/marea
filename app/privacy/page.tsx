import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { pageMetadata } from "@/lib/page-metadata";
import { privacyCopy, type PrivacySection } from "@/lib/privacy-copy";
import { profilesCopy } from "@/lib/profiles-copy";
import { getRequestLanguage } from "@/lib/request-language";

export const generateMetadata = pageMetadata((language) => privacyCopy[language].title, false, {
  canonical: "/privacy",
  description: (language) => privacyCopy[language].metaDescription,
});

const HEADING = "font-display text-2xl text-text";
const LIST = "list-disc space-y-2 pl-5";

function Section({ section, children }: { section: PrivacySection; children?: React.ReactNode }) {
  return (
    <section aria-labelledby={section.id} className="space-y-3">
      <h2 id={section.id} className={HEADING}>
        {section.title}
      </h2>
      {section.paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {section.items && (
        <ul className={LIST}>
          {section.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {children}
    </section>
  );
}

/** What the app keeps and where it goes (#419): server-rendered text, readable without JavaScript. */
export default async function PrivacyPage() {
  const { language } = await getRequestLanguage();
  const copy = privacyCopy[language];
  const { account, contact } = copy;
  return (
    <div className="flex-1">
      <SiteHeader active={null} />
      <main className="mx-auto max-w-2xl space-y-10 px-4 py-12 leading-relaxed text-text-secondary">
        <header className="space-y-3">
          {/* Page titles are on the left, as on the readings (#340). */}
          <h1 className="font-display text-3xl text-text">{copy.title}</h1>
          <p>{copy.intro}</p>
        </header>
        <Section section={copy.guest} />
        <Section section={account}>
          {/* The account page's own list, so the two say the same. */}
          <ul className={LIST}>
            {profilesCopy[language].stored.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {account.afterList.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </Section>
        <Section section={copy.services} />
        <Section section={copy.cookies} />
        <section aria-labelledby={contact.id} className="space-y-3">
          <h2 id={contact.id} className={HEADING}>
            {contact.title}
          </h2>
          <p>{contact.maker}</p>
          <p>
            {contact.before}
            <Link href="/feedback" className="text-accent underline underline-offset-4">
              {contact.link}
            </Link>
            {contact.after}
          </p>
          <p className="text-sm text-text-muted">{copy.updated}</p>
        </section>
      </main>
    </div>
  );
}
