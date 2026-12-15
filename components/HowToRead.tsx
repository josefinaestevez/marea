import type { AspectType } from "@/types";
import { define } from "@/lib/glossary";
import { glossaryCopy } from "@/lib/glossary-copy";
import GlossaryLink from "@/components/GlossaryLink";
import ReadingIntro from "@/components/readings/ReadingIntro";
import { useLanguage } from "@/components/LanguageProvider";

const ASPECT_TYPES: AspectType[] = ["conjunction", "sextile", "square", "trine", "opposition"];

export default function HowToRead() {
  const { t, language, names } = useLanguage();
  return (
    <ReadingIntro summary={t.howToRead.title} className="mb-6">
      <p>{t.howToRead.intro}</p>
      <div>
        <p className="mb-2">{t.howToRead.aspects}</p>
        <dl className="space-y-1.5 text-xs">
          {ASPECT_TYPES.map((type) => (
            <div key={type}>
              <dt className="inline font-medium capitalize text-text/80">
                <GlossaryLink term={type} inline>
                  {names(type)}
                </GlossaryLink>
              </dt>
              <dd className="inline"> — {define(type, language)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p>{t.howToRead.orb}</p>
      <p>{t.howToRead.intensity}</p>
      <p>
        <GlossaryLink className="font-medium text-text/80">{glossaryCopy[language].open}</GlossaryLink>
      </p>
    </ReadingIntro>
  );
}
