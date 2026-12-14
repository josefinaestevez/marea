import GlossaryLink from "@/components/GlossaryLink";
import { useLanguage } from "@/components/LanguageProvider";
import { readingAboutCopy } from "@/lib/reading-about-copy";
import type { ReadingPage } from "@/lib/structured-data";

/**
 * What a reading is and what it shows, under its form (#249). Rendered with the form on the server, so the page
 * explains itself to people and search engines before anything is calculated.
 */
export default function ReadingAbout({ page }: { page: ReadingPage }) {
  const { language } = useLanguage();
  const { title, paragraphs } = readingAboutCopy[language][page];
  return (
    <section aria-labelledby={`about-${page}`} className="mt-12 space-y-3 font-text text-sm text-text-secondary">
      <h2 id={`about-${page}`} className="font-display font-light text-xl text-text">
        {title}
      </h2>
      {paragraphs.map((paragraph, i) => (
        <p key={i}>
          {paragraph.map((segment, j) =>
            typeof segment === "string" ? (
              segment
            ) : (
              <GlossaryLink key={j} term={segment.term} inline>
                {segment.text}
              </GlossaryLink>
            )
          )}
        </p>
      ))}
    </section>
  );
}
