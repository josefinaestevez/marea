import type { AspectType } from "@/types";

/** The text colour of each aspect's glyph; the wheels' lines take the same hues in app/globals.css. */
export const ASPECT_COLORS: Record<AspectType, string> = {
  conjunction: "text-accent",
  sextile: "text-aspect-sextile",
  square: "text-aspect-square",
  trine: "text-aspect-trine",
  opposition: "text-aspect-opposition",
};
