import { cardVariants } from "@josefinaestevez/ui";

/**
 * The small uppercase heading above each section of a reading (Start here, At a glance, Planets, Houses…), kept in
 * one place so the headings can't drift apart (#297).
 */
export const sectionTitle = "mb-3 font-text text-xs font-medium uppercase tracking-widest text-text-muted";

/** The size of every chart wheel, single or double; the glyphs take the theme's symbol fonts. */
export const wheel = "mx-auto block h-auto w-full max-w-md select-none font-text sm:max-w-lg";

/** The muted box a section's content sits in, under its {@link sectionTitle}. */
export const panel = cardVariants({ variant: "muted", className: "px-5 py-4 sm:px-5 sm:py-4" });
