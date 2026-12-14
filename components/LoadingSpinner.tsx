import { Spinner } from "@josefinaestevez/ui";

export default function LoadingSpinner({ label = "Calculating..." }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-16">
      <Spinner size={40} aria-hidden="true" className="text-accent" />
      <p className="font-text text-sm text-text-muted">{label}</p>
    </div>
  );
}
