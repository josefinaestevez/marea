import { APP_NAME } from "@/lib/brand";
import { MOON_MARK_PATH, MOON_MARK_VIEWBOX } from "@/lib/brand-mark";

/**
 * The app's wordmark: the moon mark and the name, set lowercase in the display serif. The name stays as written in
 * lib/brand.ts in the DOM; only its look is lowercase. In the header, the brand link's aria-label names it instead.
 * The small size takes its colour from the link around it, so the header's hover colour reaches the mark too.
 */
export default function Wordmark({ size = "sm" }: { size?: "sm" | "lg" }) {
  return (
    <span
      className={`inline-flex items-center font-serif font-light lowercase tracking-[0.06em] ${
        size === "lg" ? "gap-2.5 text-2xl text-arcana-parchment" : "gap-2 text-xl"
      }`}
    >
      <svg aria-hidden viewBox={MOON_MARK_VIEWBOX} className={size === "lg" ? "size-6" : "size-5"} fill="currentColor">
        <path d={MOON_MARK_PATH} />
      </svg>
      {APP_NAME}
    </span>
  );
}
