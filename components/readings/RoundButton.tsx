"use client";

import { useId, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from "react";
import { Spinner, cn } from "@josefinaestevez/ui";

/**
 * A round icon button for the results bars (Save, Change details, the chart image), so every action there looks
 * alike (#288). `label` is its accessible name, and shows as a tooltip on hover (where a pointer can hover) and on
 * keyboard focus. `primary` fills it with the accent, for the action the page is asking for (Save). `description`,
 * if any, is its accessible description, and shows in the tooltip under the label (#333).
 */
export default function RoundButton({
  label,
  icon,
  primary = false,
  isLoading = false,
  tooltipAlign = "end",
  description,
  className,
  onClick,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  label: string;
  icon: ReactNode;
  primary?: boolean;
  /** Shows a spinner and ignores presses, keeping focus (aria-disabled rather than disabled). */
  isLoading?: boolean;
  /** Which edge of the button the tooltip lines up with: "end" for buttons at the bar's right edge, "start" for
   * buttons inside a line of text, so a long label runs into the bar rather than off the screen. */
  tooltipAlign?: "start" | "end";
  /** More about what the button does, e.g. what Save keeps: too long for the bar, so it's in the tooltip. */
  description?: string;
}) {
  const descriptionId = useId();
  const describedBy = [props["aria-describedby"], description && descriptionId].filter(Boolean).join(" ") || undefined;
  return (
    <span className="group relative inline-flex shrink-0">
      <button
        type="button"
        {...props}
        aria-label={label}
        aria-describedby={describedBy}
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
      {/* The name is the button's aria-label; this is only its visible copy. Not displayed until shown (rather than
          transparent), so a long label never widens a phone's page; and it wraps within the screen. */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-full ${tooltipAlign === "end" ? "right-0" : "left-0"} z-20 mt-1.5 hidden w-max max-w-[min(20rem,calc(100vw-2rem))] rounded-md bg-text px-2 py-1 font-text text-xs text-surface group-hover:block group-has-focus-visible:block`}
      >
        {label}
        {description && <span className="mt-1 block font-normal leading-relaxed opacity-80">{description}</span>}
      </span>
      {/* The description as screen readers hear it: the tooltip above is hidden from them. */}
      {description && (
        <span id={descriptionId} className="sr-only">
          {description}
        </span>
      )}
    </span>
  );
}
