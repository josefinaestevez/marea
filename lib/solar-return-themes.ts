/**
 * The ways a solar return points at an area of life (#208), shared by the overlay that finds them
 * (lib/solar-return-overlay.ts) and the copy that names them (lib/solar-return-copy.ts). Kept apart so
 * the copy, which every reading page loads, doesn't pull in the overlay's calculations.
 */

/** How many of the year's planets and angles make a birth house emphasised. */
export const EMPHASIS = 3;

/** Why an area of life comes up: each is one way a solar return points at a house. */
export type ThemeSource = "focus" | "ascendant" | "emphasis" | "ruler";
