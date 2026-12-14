"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { pickReflectionPrompt } from "@/lib/reflection-prompt";
import { reflectionPromptTitle } from "@/lib/reflection-prompts";
import type { Transit } from "@/types";

/**
 * A curated question for today, chosen from the strongest transit (no AI). It is a block inside the
 * day card (see TransitsResults), and it is written for the reader, so it is left out when the
 * reading is someone else's.
 */
export default function ReflectionPrompt({ transits }: { transits: readonly Transit[] }) {
  const { language } = useLanguage();

  return (
    <section aria-labelledby="reflection-prompt-title">
      <h2
        id="reflection-prompt-title"
        className="mb-3 font-text text-xs font-medium uppercase tracking-widest text-accent"
      >
        {reflectionPromptTitle[language]}
      </h2>
      <p lang={language} className="font-display text-xl font-light text-text">
        {pickReflectionPrompt(transits, language)}
      </p>
    </section>
  );
}
