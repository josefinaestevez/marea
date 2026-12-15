"use client";

import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { Spinner, cn } from "@josefinaestevez/ui";

/**
 * A round icon button for the results bars (Save, Change details, the chart image), so every action there looks
 * alike (#288). `label` is its accessible name, and shows as a tooltip on hover (where a pointer can hover) and on
 * keyboard focus. `primary` fills it with the accent, for the action the page is asking for (Save).
 */
export default function RoundButton({
  label,
  icon,
  primary = false,
  isLoading = false,
  className,
  onClick,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  label: string;
  icon: ReactNode;
  primary?: boolean;
  /** Shows a spinner and ignores presses, keeping focus (aria-disabled rather than disabled). */
  isLoading?: boolean;
}) {
  return (
    <span className="group relative inline-flex shrink-0">
      <button
        type="button"
        {...props}
        aria-label={label}
        aria-busy={isLoading || props["aria-busy"] || undefined}
        aria-disabled={isLoading || undefined}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          if (!isLoading) onClick?.(event);
        }}
        className={cn(
          "inline-flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors focus-ring disabled:cursor-default disabled:opacity-50 aria-disabled:cursor-wait",
          primary
            ? "bg-accent text-surface hover:bg-accent/90"
            : "border border-accent/30 text-accent hover:bg-accent/10",
          className
        )}
      >
        {isLoading ? <Spinner size={18} aria-hidden /> : icon}
      </button>
      {/* The name is the button's aria-label; this is only its visible copy. Aligned right, as the bar's
          buttons sit at its right edge, so a long label never runs off the screen. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-full right-0 z-20 mt-1.5 rounded-md bg-text px-2 py-1 font-text text-xs whitespace-nowrap text-surface opacity-0 transition-opacity group-hover:opacity-100 group-has-focus-visible:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}
