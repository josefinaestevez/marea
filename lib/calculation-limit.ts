import { createIpLimit } from "@/lib/shared-limit";

/**
 * One per-client budget shared by the calculation routes (/api/chart, /api/transits, /api/solar-return,
 * /api/synastry and /api/birth-details), so a script cannot spend unbounded function time (#247). Each
 * call is cheap and stores nothing, so the limit sits well above what a person clicking through the app
 * uses: opening a reading takes two or three calls.
 */
export const calculationLimit = createIpLimit(
  "calculate",
  { windowMs: 60_000, limit: 60 },
  "Too many calculations. Please try again in a moment."
);
