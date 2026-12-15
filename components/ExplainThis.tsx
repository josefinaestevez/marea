"use client";

import { useContext } from "react";
import { cn } from "@josefinaestevez/ui";
import GlossaryLink from "@/components/GlossaryLink";
import { ForSelfContext } from "@/components/ForSelf";
import { useLanguage } from "@/components/LanguageProvider";
import { explainCopy } from "@/lib/explain-copy";
import { explain, type ExplainSection, type RichText } from "@/lib/explain";

/**
 * "Explain this" for one section of a reading (#23): a disclosure with static text on what the section
 * is, how to read it and why it matters, linked to the glossary. Worded for whoever the nearest
 * ForSelfContext says the reading is for.
 */
/**
 * What tells the toggles apart: `context` names the section for screen readers after "What this means" (the transit
 * or planet), or `toggle` replaces "What this means" with words that name it on their own (the wheel's question).
 */
export type ExplainLabel = { context: string; toggle?: never } | { toggle: string; context?: never };

export default function ExplainThis({
  section,
  context,
  toggle,
  className,
}: {
  section: ExplainSection;
  className?: string;
} & ExplainLabel) {
  const { language } = useLanguage();
  const forSelf = useContext(ForSelfContext);
  const copy = explainCopy[language];
  const explanation = explain(section, { language, forSelf });

  return (
    <details className={cn("group", className)}>
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-sm font-text text-sm text-accent hover:text-text focus-ring [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden
          className="inline-block transition-transform group-open:rotate-90 motion-reduce:transition-none"
        >
          ›
        </span>
        {toggle ?? copy.toggle}
        {context && <span className="sr-only"> ({context})</span>}
      </summary>
      <div className="mt-1 space-y-2 font-text text-xs leading-relaxed text-text-secondary">
        <p>
          <Label>{copy.what}</Label>
          <Rich text={explanation.what} />
        </p>
        <p>
          <Label>{copy.how}</Label>
          <Rich text={explanation.how} />
        </p>
        {explanation.points.length > 0 && (
          <ul className="list-disc space-y-1 pl-4 marker:text-accent/60">
            {explanation.points.map((text, i) => (
              <li key={i}>
                <Rich text={text} />
              </li>
            ))}
          </ul>
        )}
        <p>
          <Label>{copy.why}</Label>
          <Rich text={explanation.why} />
        </p>
        {explanation.approximate && (
          <p>
            <Rich text={explanation.approximate} />
          </p>
        )}
      </div>
    </details>
  );
}

function Label({ children }: { children: string }) {
  return <span className="font-medium text-text/80">{children}. </span>;
}

function Rich({ text }: { text: RichText }) {
  return text.map((segment, i) =>
    typeof segment === "string" ? (
      <span key={i}>{segment}</span>
    ) : (
      <GlossaryLink key={i} term={segment.term} inline>
        {segment.text}
      </GlossaryLink>
    )
  );
}
