import type { ReactNode } from "react";

/** A small pill label beside a reading line, e.g. "Focus" on a house. */
export default function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-accent/30 px-2 py-0.5 font-text text-[0.65rem] uppercase tracking-wider text-accent">
      {children}
    </span>
  );
}
