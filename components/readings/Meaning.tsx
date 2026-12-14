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
  const body = <p className="mt-1 text-xs leading-relaxed text-arcana-mist">{text}</p>;
  if (!toggle) return <div className="basis-full">{body}</div>;
  return (
    <details className="group basis-full">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-sm text-xs text-arcana-accent focus-ring [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden
          className="mr-1 inline-block transition-transform group-open:rotate-90 motion-reduce:transition-none"
        >
          ›
        </span>
        {label}
        <span className="sr-only"> ({context})</span>
      </summary>
      {body}
    </details>
  );
}
