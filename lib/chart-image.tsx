/**
 * The shareable birth chart image: the wheel, whose chart it is and the Big Three, sized for a phone screen and
 * Instagram stories (9:16). Drawn on the server with ImageResponse (Satori), which can't see the site's CSS, so the
 * Marea palette is written out here, and the wheel follows the package's ChartWheel with plain colours. Satori
 * draws the SVG without its text, so the glyphs and labels are positioned over it.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/brand";
import { MOON_MARK_PATH, MOON_MARK_VIEWBOX } from "@/lib/brand-mark";
import type { ChartImageText } from "@/lib/chart-image-copy";
import {
  QUADRANT_SYSTEMS,
  forwardArc,
  toZodiacDegree,
  spreadLongitudes,
  NODE_SYMBOLS,
  PLANET_SYMBOLS,
  SIGN_SYMBOLS,
  ZODIAC_SIGNS,
} from "@josefinaestevez/astrology";
import type { AspectType, ChartView } from "@/types";

export const CHART_IMAGE_SIZE = { width: 1080, height: 1920 };

// The palette from app/globals.css: night, bone, ash and tide, and the muted hues of the elements and aspects.
const NIGHT = "#0a0a0b";
const BONE = "#eeeae2";
const ASH = "#9a968f";
const TIDE = "#9fb7bc";
const ELEMENT_COLORS = ["#dda07f", "#b4c08e", "#c9d2dc", "#8eaac9"]; // fire, earth, air, water
const ASPECT_COLORS: Record<AspectType, string> = {
  conjunction: TIDE,
  sextile: "#aac79b",
  square: "#d8b07f",
  trine: "#94b0dc",
  opposition: "#c3a3cc",
};

// The wheel's geometry, as ChartWheel draws it (the package doesn't export it).
const SIZE = 400;
const PADDING = 16; // room for the AC/MC labels outside the outer ring
const C = SIZE / 2;
const R_OUTER = 192;
const R_SIGNS = 162; // inner edge of the zodiac ring
const R_PLANETS = 138;
const R_DEGREES = 120; // each glyph's degree in its sign, just inside it
const R_HOUSE_NUMBERS = 102;
const R_INNER = 92; // aspect lines live inside this circle
const GLYPH_SEPARATION = 9; // degrees between planet glyphs

/** Screen positions for ecliptic longitudes, with `left` (the Ascendant, or 0° Aries) at 9 o'clock. */
function wheelProjection(left: number) {
  // Counter-clockwise from 9 o'clock.
  const point = (longitude: number, radius: number) => {
    const theta = ((180 + longitude - left) * Math.PI) / 180;
    return { x: C + radius * Math.cos(theta), y: C - radius * Math.sin(theta) };
  };
  const line = (longitude: number, r1: number, r2: number) => {
    const a = point(longitude, r1);
    const b = point(longitude, r2);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  };
  return { point, line };
}

const WHEEL_WIDTH = 940;
/** Pixels per unit of the wheel's 400-unit drawing (plus its padding). */
const SCALE = WHEEL_WIDTH / (SIZE + 2 * PADDING);

/** Subsets of the site's fonts (Latin) and Noto Sans Symbols for the glyphs; see assets/fonts/README.md. */
const FONTS = [
  { name: "Newsreader", file: "Newsreader-Light.ttf", weight: 300 },
  { name: "Inter", file: "Inter-Regular.ttf", weight: 400 },
  { name: "Inter", file: "Inter-Medium.ttf", weight: 500 },
  { name: "Symbols", file: "NotoSansSymbols-Astro.ttf", weight: 400 },
  { name: "Symbols2", file: "NotoSansSymbols2-Sun.ttf", weight: 400 },
] as const;

let fonts: Promise<{ name: string; data: Buffer; weight: 300 | 400 | 500; style: "normal" }[]> | undefined;
function loadFonts() {
  fonts ??= Promise.all(
    FONTS.map(async ({ name, file, weight }) => ({
      name,
      data: await readFile(join(process.cwd(), "assets/fonts", file)),
      weight,
      style: "normal" as const,
    }))
  ).catch((err: unknown) => {
    // A failed read is tried again on the next request rather than kept.
    fonts = undefined;
    throw err;
  });
  return fonts;
}

const TEXT_FONT = "Inter, Symbols, Symbols2";
const DISPLAY_FONT = "Newsreader, Inter, Symbols, Symbols2";
const GLYPH_FONT = "Symbols, Symbols2, Inter";

/** The glyphs without U+FE0E, which only asks browsers for the text form. */
const glyph = (symbol: string) => symbol.replace(/︎/g, "");

export async function chartImage(chart: ChartView, text: ChartImageText, site: string) {
  return new ImageResponse(<ChartImage chart={chart} text={text} site={site} />, {
    ...CHART_IMAGE_SIZE,
    fonts: await loadFonts(),
  });
}

function ChartImage({ chart, text, site }: { chart: ChartView; text: ChartImageText; site: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: "100%",
        height: "100%",
        padding: "128px 70px 0",
        backgroundColor: NIGHT,
        backgroundImage: "radial-gradient(circle at 50% 52%, rgba(159, 183, 188, 0.10), rgba(10, 10, 11, 0) 55%)",
        color: BONE,
        fontFamily: TEXT_FONT,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <svg width="44" height="44" viewBox={MOON_MARK_VIEWBOX}>
          <path d={MOON_MARK_PATH} fill={BONE} />
        </svg>
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 40, letterSpacing: 6 }}>{APP_NAME}</div>
      </div>

      {/* With a name, "Birth chart" sits over it; without one, it is the title. */}
      {text.name && (
        <div
          style={{
            marginTop: 64,
            fontSize: 26,
            fontWeight: 500,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: TIDE,
          }}
        >
          {text.label}
        </div>
      )}
      <div
        style={{
          marginTop: text.name ? 12 : 64,
          // Satori clamps lines only on block elements.
          display: "block",
          maxWidth: "100%",
          fontFamily: DISPLAY_FONT,
          fontWeight: 300,
          fontSize: (text.name ?? text.label).length > 18 ? 68 : 92,
          lineHeight: 1.1,
          textAlign: "center",
          lineClamp: 2,
        }}
      >
        {text.name ?? text.label}
      </div>
      <div style={{ marginTop: 20, fontSize: 32, color: BONE, opacity: 0.9 }}>{text.when}</div>
      <div
        style={{
          display: "block",
          marginTop: 6,
          maxWidth: 860,
          fontSize: 28,
          color: ASH,
          textAlign: "center",
          lineHeight: 1.35,
          lineClamp: 2,
        }}
      >
        {text.place}
      </div>

      <div style={{ display: "flex", flexGrow: 1, alignItems: "center", justifyContent: "center" }}>
        <Wheel chart={chart} />
      </div>

      <BigThree text={text} />

      <div style={{ marginTop: 56, marginBottom: 150, fontSize: 24, letterSpacing: 2, color: ASH }}>{site}</div>
    </div>
  );
}

function BigThree({ text }: { text: ChartImageText }) {
  return (
    <div style={{ display: "flex", width: "100%", justifyContent: "center", gap: 24 }}>
      {text.bigThree.map(({ point, label, signs, value }) => (
        <div
          key={point}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            flex: 1,
            maxWidth: 300,
            padding: "26px 12px",
            borderRadius: 28,
            border: `1px solid rgba(159, 183, 188, 0.22)`,
            backgroundColor: "rgba(159, 183, 188, 0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              height: 36,
              lineHeight: 1,
              fontSize: 24,
              color: ASH,
            }}
          >
            <span
              style={{
                fontFamily: point === "ascendant" ? TEXT_FONT : GLYPH_FONT,
                color: TIDE,
                fontSize: point === "ascendant" ? 24 : 30,
              }}
            >
              {point === "ascendant" ? "AC" : PLANET_SYMBOLS[point]}
            </span>
            <span style={{ letterSpacing: 3, textTransform: "uppercase" }}>{label}</span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              height: 44,
              lineHeight: 1,
              marginTop: 14,
              fontFamily: GLYPH_FONT,
              fontSize: 34,
              color: ASH,
              gap: 8,
            }}
          >
            {signs.map((sign) => (
              <span key={sign}>{glyph(SIGN_SYMBOLS[sign])}</span>
            ))}
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: DISPLAY_FONT,
              fontSize: signs.length > 1 ? 34 : 42,
              textAlign: "center",
              lineHeight: 1.15,
            }}
          >
            {value}
          </div>
        </div>
      ))}
    </div>
  );
}

/** A glyph or label centred on a point of the wheel's drawing. */
function Mark({
  at,
  size,
  color,
  font = GLYPH_FONT,
  weight = 400,
  halo = false,
  children,
}: {
  at: { x: number; y: number };
  size: number;
  color: string;
  font?: string;
  weight?: number;
  /** A glow in the background colour, so lines under the text don't run through it. */
  halo?: boolean;
  children: string;
}) {
  const box = size * 2;
  return (
    <div
      style={{
        position: "absolute",
        left: (at.x + PADDING) * SCALE - box / 2,
        top: (at.y + PADDING) * SCALE - box / 2,
        width: box,
        height: box,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: font,
        fontWeight: weight,
        fontSize: size,
        lineHeight: 1,
        color,
        ...(halo && { textShadow: `0 0 4px ${NIGHT}` }),
      }}
    >
      {children}
    </div>
  );
}

/** The package's ChartWheel, drawn for the image. */
function Wheel({ chart }: { chart: ChartView }) {
  const { point, line } = wheelProjection(chart.angles?.ascendant ?? 0);
  const bodies = [
    ...chart.planets.map((p) => ({
      key: p.planet,
      longitude: p.longitude,
      symbol: PLANET_SYMBOLS[p.planet],
      retrograde: p.retrograde,
      node: false,
    })),
    ...[chart.nodes.north, chart.nodes.south].map((n) => ({
      key: n.node,
      longitude: n.longitude,
      symbol: glyph(NODE_SYMBOLS[n.node]),
      retrograde: false,
      node: true,
    })),
  ];
  const glyphLongitudes = spreadLongitudes(
    bodies.map((b) => b.longitude),
    GLYPH_SEPARATION
  );
  const cusps = chart.houses?.cusps ?? [];
  const quadrant = chart.houses != null && QUADRANT_SYSTEMS.includes(chart.houses.system);
  const byPlanet = new Map(chart.planets.map((p) => [p.planet, p.longitude]));
  const s = SCALE; // font sizes follow the on-screen wheel's, scaled up

  return (
    <div style={{ display: "flex", position: "relative", width: WHEEL_WIDTH, height: WHEEL_WIDTH }}>
      <svg
        width={WHEEL_WIDTH}
        height={WHEEL_WIDTH}
        viewBox={`${-PADDING} ${-PADDING} ${SIZE + 2 * PADDING} ${SIZE + 2 * PADDING}`}
      >
        <circle cx={C} cy={C} r={R_OUTER} fill={TIDE} fillOpacity={0.04} stroke={TIDE} strokeOpacity={0.35} />
        <circle cx={C} cy={C} r={R_SIGNS} fill={NIGHT} stroke={TIDE} strokeOpacity={0.35} />
        {ZODIAC_SIGNS.map((sign, i) => (
          <line key={sign} {...line(i * 30, R_SIGNS, R_OUTER)} stroke={TIDE} strokeOpacity={0.3} />
        ))}
        {Array.from({ length: 36 }, (_, i) => (
          <line key={i} {...line(i * 10, R_SIGNS, R_SIGNS + 4)} stroke={TIDE} strokeOpacity={0.3} />
        ))}
        <circle cx={C} cy={C} r={R_INNER} fill="none" stroke={TIDE} strokeOpacity={0.18} />
        {cusps.map((cusp, i) => (
          <line
            key={i}
            {...line(cusp, R_INNER, R_SIGNS)}
            stroke={i % 3 === 0 && quadrant ? BONE : TIDE}
            strokeOpacity={i % 3 === 0 && quadrant ? 0.4 : 0.22}
          />
        ))}
        {chart.angles && (
          <>
            <line {...line(chart.angles.ascendant, R_INNER, R_OUTER)} stroke={BONE} strokeOpacity={0.7} />
            <line {...line(chart.angles.midheaven, R_INNER, R_OUTER)} stroke={BONE} strokeOpacity={0.7} />
          </>
        )}
        {chart.aspects.map(({ id, planetA, planetB, aspect }) => {
          const a = point(byPlanet.get(planetA)!, R_INNER);
          const b = point(byPlanet.get(planetB)!, R_INNER);
          return (
            <line
              key={id}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={ASPECT_COLORS[aspect.type]}
              strokeOpacity={0.65}
              strokeWidth={aspect.orb <= 2 ? 1.4 : 0.8}
            />
          );
        })}
        {bodies.map((body, i) => {
          const from = point(body.longitude, R_SIGNS - 6);
          const to = point(glyphLongitudes[i], R_PLANETS + 11);
          return (
            <g key={body.key}>
              <line {...line(body.longitude, R_SIGNS - 6, R_SIGNS)} stroke={BONE} strokeOpacity={0.8} />
              <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={TIDE} strokeOpacity={0.22} />
            </g>
          );
        })}
        {/* Backdrops, so cusp and axis lines don't run through the glyphs */}
        {bodies.map((body, i) => {
          const at = point(glyphLongitudes[i], R_PLANETS);
          return <circle key={body.key} cx={at.x} cy={at.y} r={10} fill={NIGHT} />;
        })}
      </svg>

      {ZODIAC_SIGNS.map((sign, i) => (
        <Mark key={sign} at={point(i * 30 + 15, (R_OUTER + R_SIGNS) / 2)} size={15 * s} color={ELEMENT_COLORS[i % 4]}>
          {glyph(SIGN_SYMBOLS[sign])}
        </Mark>
      ))}
      {cusps.map((cusp, i) => (
        <Mark
          key={i}
          at={point(cusp + forwardArc(cusp, cusps[(i + 1) % 12]) / 2, R_HOUSE_NUMBERS)}
          size={10 * s}
          color={ASH}
          font={TEXT_FONT}
        >
          {String(i + 1)}
        </Mark>
      ))}
      {chart.angles &&
        (
          [
            [chart.angles.ascendant, "AC"],
            [chart.angles.midheaven, "MC"],
          ] as const
        ).map(([longitude, label]) => (
          <Mark
            key={label}
            at={point(longitude, R_OUTER + 10)}
            size={10 * s}
            color={BONE}
            font={TEXT_FONT}
            weight={500}
          >
            {label}
          </Mark>
        ))}
      {bodies.map((body, i) => {
        const at = point(glyphLongitudes[i], R_PLANETS);
        return (
          <Mark key={body.key} at={at} size={(body.node ? 14 : 16) * s} color={body.node ? ASH : BONE}>
            {body.symbol}
          </Mark>
        );
      })}
      {/* The degree in its sign, and ℞ when retrograde, just inside each glyph, as on the page's wheel */}
      {bodies.map((body, i) => (
        <Mark key={body.key} at={point(glyphLongitudes[i], R_DEGREES)} size={7.5 * s} color={ASH} font={TEXT_FONT} halo>
          {`${toZodiacDegree(body.longitude).degrees}°${body.retrograde ? "℞" : ""}`}
        </Mark>
      ))}
    </div>
  );
}
