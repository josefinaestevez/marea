import { Disclosure } from "@josefinaestevez/ui";

/** What an aspect can mean, under its line: shown, or behind a "What this can mean" toggle. */
export default function Meaning({
  text,
  toggle,
  label,
  context,
}: {
  text?: string;
  toggle: boolean;
  label: string;
  /** The aspect the text is about, for screen readers, so each toggle has its own name. */
  context: string;
}) {
  if (!text) return null;
  const body = <p className="mt-1 text-xs leading-relaxed text-text-secondary">{text}</p>;
  if (!toggle) return <div className="basis-full">{body}</div>;
  return (
    <Disclosure
      className="basis-full"
      summary={
        <>
          {label}
          <span className="sr-only"> ({context})</span>
        </>
      }
    >
      <p className="text-xs">{text}</p>
    </Disclosure>
  );
}
