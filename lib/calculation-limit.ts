import { createIpLimit } from "@/lib/shared-limit";

/**
 * 60 calls a minute, unless CALCULATION_LIMIT_PER_MINUTE sets another whole number. The browser tests'
 * servers raise it, because every test calls from the same address.
 */
function perMinute(): number {
  const configured = Number(process.env.CALCULATION_LIMIT_PER_MINUTE);
  return Number.isInteger(configured) && configured > 0 ? configured : 60;
}

/**
 * One per-client budget shared by the calculation routes (/api/chart, /api/chart/image, /api/transits, /api/solar-return,
 * /api/synastry and /api/birth-details), so a script cannot spend unbounded function time (#247). Each
 * call is cheap and stores nothing, so the limit sits well above what a person clicking through the app
 * uses: opening a reading takes two or three calls.
 */
export const calculationLimit = createIpLimit(
  "calculate",
  { windowMs: 60_000, limit: perMinute() },
  "Too many calculations. Please try again in a moment."
);

/**
 * The chart image's own, lower budget, on top of the calculation limit: drawing a 1080×1920 PNG costs far more
 * function time than a calculation, and a person makes one or two at a time.
 */
export const chartImageLimit = createIpLimit(
  "chart-image",
  { windowMs: 60_000, limit: 10 },
  "Too many images. Please try again in a moment."
);
