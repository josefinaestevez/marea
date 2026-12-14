/** What an aspect can mean, under its line: shown, or behind a "What this can mean" toggle. */
export default function Meaning({ text, toggle, label }: { text?: string; toggle: boolean; label: string }) {
  if (!text) return null;
  const body = <p className="mt-1 text-xs leading-relaxed text-arcana-mist">{text}</p>;
  if (!toggle) return <div className="basis-full">{body}</div>;
  return (
    <details className="group basis-full">
      <summary className="mt-1 w-fit cursor-pointer list-none rounded-sm text-xs text-arcana-accent focus-ring">
        <span aria-hidden className="mr-1 inline-block transition-transform group-open:rotate-90">
          ›
        </span>
        {label}
      </summary>
      {body}
    </details>
  );
}
