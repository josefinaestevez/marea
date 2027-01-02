import { SIGN_SYMBOLS } from "@josefinaestevez/astrology";
import type { ZodiacSign } from "@/types";

const SIGNS = Object.keys(SIGN_SYMBOLS) as ZodiacSign[];

const round = (n: number) => Math.round(n * 10) / 10;
const point = (degrees: number, radius: number) => {
  const angle = (degrees * Math.PI) / 180;
  return { x: round(Math.cos(angle) * radius), y: round(Math.sin(angle) * radius) };
};

/** A tick every 5°, longer at each sign's border. */
const TICKS = Array.from({ length: 72 }, (_, i) => ({
  from: point(i * 5, i % 6 ? 462 : 410),
  to: point(i * 5, 470),
}));
/** Planets resting on the ring, as dots, and a few faint aspect lines across it: decoration, not a real sky. */
const DOTS = [
  [30, 4],
  [95, 3],
  [160, 5],
  [215, 3],
  [300, 4],
].map(([degrees, size]) => ({ ...point(degrees, 410), size }));
const CHORDS = [
  [20, 200],
  [140, 260],
  [250, 160],
].map(([a, b]) => ({ from: point(a, 250), to: point(b, 250) }));

/** Six tide lines, each a gentle wave twice the width of the screen, so drifting by half loops seamlessly. */
const TIDES = Array.from({ length: 6 }, (_, line) => {
  const y = 60 + line * 42;
  const points = Array.from({ length: 41 }, (_, i) => {
    const x = i * 50;
    return `${x} ${round(y + Math.sin((x / 1000) * 2 * Math.PI * 2 + line) * 10)}`;
  });
  return { d: `M${points.join(" L")}`, opacity: 0.32 - line * 0.04 };
});

/**
 * The home page's moving sky (#366): a zodiac ring that turns once every four minutes, and tide lines drifting
 * under it, behind a veil that keeps the words in front readable. Decoration only, hidden from assistive tech; with
 * reduced motion it stands still. `dim` quiets it behind the reading cards.
 */
export default function HomeSky({ dim = false }: { dim?: boolean }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${dim ? "opacity-35" : ""}`}
    >
      <div className="absolute left-1/2 top-[42%] aspect-square w-[150vw] -translate-x-1/2 -translate-y-1/2 opacity-55 sm:top-1/2 sm:w-[min(130vh,1100px)]">
        <svg
          viewBox="-500 -500 1000 1000"
          fill="none"
          className="size-full text-accent motion-safe:animate-home-spin"
          stroke="currentColor"
        >
          <circle r="470" strokeOpacity={0.35} />
          <circle r="410" strokeOpacity={0.25} />
          <circle r="250" strokeOpacity={0.12} />
          {TICKS.map(({ from, to }, i) => (
            <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeOpacity={0.3} />
          ))}
          {CHORDS.map(({ from, to }, i) => (
            <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeOpacity={0.14} />
          ))}
          <g
            fill="currentColor"
            fillOpacity={0.55}
            stroke="none"
            fontSize={26}
            textAnchor="middle"
            className="font-text"
          >
            {SIGNS.map((sign, i) => {
              const { x, y } = point(i * 30 + 15, 438);
              return (
                <text key={sign} x={x} y={y + 9}>
                  {SIGN_SYMBOLS[sign]}
                </text>
              );
            })}
          </g>
          <g className="text-text" fill="currentColor" fillOpacity={0.8} stroke="none">
            {DOTS.map(({ x, y, size }, i) => (
              <circle key={i} cx={x} cy={y} r={size} />
            ))}
          </g>
        </svg>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1/4 opacity-50 sm:h-1/3">
        <svg
          viewBox="0 0 2000 300"
          preserveAspectRatio="none"
          fill="none"
          stroke="currentColor"
          className="h-full w-[200%] text-accent motion-safe:animate-home-drift"
        >
          {TIDES.map(({ d, opacity }, i) => (
            <path key={i} d={d} strokeOpacity={opacity} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      </div>
      <div className="absolute inset-0 bg-radial-[closest-side] from-surface/90 via-surface/55 via-70% to-transparent" />
    </div>
  );
}
