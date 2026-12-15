import { cardVariants } from "@josefinaestevez/ui";

/**
 * The small uppercase heading above each section of a reading (Start here, At a glance, Planets, Houses…), kept in
 * one place so the headings can't drift apart (#297).
 */
export const sectionTitle = "mb-3 font-text text-xs font-medium uppercase tracking-widest text-text-muted";

/** The muted box a section's content sits in, under its {@link sectionTitle}. */
export const panel = cardVariants({ variant: "muted", className: "px-5 py-4 sm:px-5 sm:py-4" });
