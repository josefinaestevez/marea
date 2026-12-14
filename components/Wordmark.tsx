import { APP_NAME } from "@/lib/brand";
import { MOON_MARK_PATH, MOON_MARK_VIEWBOX } from "@/lib/brand-mark";

/**
 * The app's wordmark: the moon mark and the name, set lowercase in the display serif. The name stays as written in
 * lib/brand.ts in the DOM, so search engines and screen readers get it as is; only its look is lowercase.
 */
export default function Wordmark({ size = "sm" }: { size?: "sm" | "lg" }) {
  return (
    <span
      className={`inline-flex items-center font-serif font-light lowercase tracking-[0.06em] text-arcana-parchment ${
        size === "lg" ? "gap-2.5 text-2xl" : "gap-2 text-xl"
      }`}
    >
      <svg aria-hidden viewBox={MOON_MARK_VIEWBOX} className={size === "lg" ? "size-6" : "size-5"} fill="currentColor">
        <path d={MOON_MARK_PATH} />
      </svg>
      {APP_NAME}
    </span>
  );
}
