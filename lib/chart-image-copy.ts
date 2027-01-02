/**
 * The words on the shareable birth chart image (lib/chart-image.tsx) and on its buttons, and the image's text
 * worked out from the chart. Browser-safe: the buttons use the copy, the API route the text.
 */
import type { Language } from "@/lib/language";
import { moonAlternativeSign } from "@/lib/big-three";
import { names } from "@/lib/page-copy";
import { bigThree } from "@josefinaestevez/astrology";
import { formatDate, formatTime, parseIsoDate } from "@/lib/readings/format";
import type { BirthData, ChartView, ZodiacSign } from "@/types";

export const chartImageCopy = {
  en: {
    /** Over the name on the image, and its title when there is no name. */
    label: "Birth chart",
    sun: "Sun",
    moon: "Moon",
    rising: "Rising",
    timeUnknown: "Birth time unknown",
    either: (a: string, b: string) => `${a} or ${b}`,
    share: "Share image",
    download: "Download image",
    making: "Making the image…",
    failed: "The image couldn’t be made. Please try again.",
    /** When the browser held back the share sheet because making the image took a moment. */
    ready: "Your image is ready. Press Share image again to share it.",
    /** The file's name, without the extension. */
    fileName: "birth-chart",
    shareTitle: (name?: string) => (name ? `${name}’s birth chart` : "Birth chart"),
  },
  es: {
    label: "Carta natal",
    sun: "Sol",
    moon: "Luna",
    rising: "Ascendente",
    timeUnknown: "Hora de nacimiento desconocida",
    either: (a: string, b: string) => `${a} o ${b}`,
    share: "Compartir imagen",
    download: "Descargar imagen",
    making: "Preparando la imagen…",
    failed: "No se ha podido crear la imagen. Inténtalo de nuevo.",
    ready: "Tu imagen está lista. Pulsa Compartir imagen otra vez para compartirla.",
    fileName: "carta-natal",
    shareTitle: (name?: string) => (name ? `Carta natal de ${name}` : "Carta natal"),
  },
} satisfies Record<Language, unknown>;

/**
 * The characters the image's fonts carry (assets/fonts/README.md). Anything else in a name or place is left out, so
 * drawing never fetches fonts from elsewhere for text that someone typed.
 */
const UNSUPPORTED = /[^\u0020-\u007E\u00A0-\u017F\u2010-\u2027\u2030-\u203A\u20AC\u2122\u2212]/gu;

/** Typed text as the image can draw it: supported characters only, spaces collapsed, at most `max` characters. */
export function imageText(value: string, max: number): string {
  const text = value.replace(UNSUPPORTED, "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export interface ChartImageText {
  label: string;
  name?: string;
  /** The birth date, with the time when it is known. */
  when: string;
  place: string;
  /** Sun, Moon and, with a birth time, the rising sign. */
  bigThree: { point: "Sun" | "Moon" | "ascendant"; label: string; signs: ZodiacSign[]; value: string }[];
}

/** At most this many characters of the name go into the file name. */
const FILE_NAME_MAX = 40;

/** Latin letters that don't come apart into a letter and an accent, spelled in plain letters. */
const PLAIN_LETTERS: Record<string, string> = { ø: "o", ł: "l", æ: "ae", œ: "oe", ß: "ss", đ: "d", ð: "d", þ: "th" };

/**
 * The image's file name: the base name (`birth-chart`) followed by whose chart it is, as a safe file-name part
 * (`Lucía Pérez` → `birth-chart-lucia-perez.png`). Accents are dropped, anything but letters and digits becomes a
 * hyphen, and the name is cut at {@link FILE_NAME_MAX} characters. Without a name (the reader's own chart saved as
 * "Me"), or with nothing left of it, the plain base name: the file name never carries birth details.
 */
export function chartImageFileName(base: string, name?: string): string {
  const slug = (name ?? "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[øłæœßđðþ]/g, (letter) => PLAIN_LETTERS[letter])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, FILE_NAME_MAX)
    .replace(/-+$/, "");
  return `${slug ? `${base}-${slug}` : base}.png`;
}

/** What the image says about whose chart it is, in the reader's language. */
export function chartImageText(chart: ChartView, birthData: BirthData, language: Language, name?: string) {
  const copy = chartImageCopy[language];
  const locale = language === "es" ? "es" : "en-US";
  const signName = names[language];
  const big = bigThree(chart);
  // Without a birth time the Moon may have changed sign that day: name both, as the chart's note does.
  const moonOther = moonAlternativeSign(chart);
  const signs = (...list: (ZodiacSign | null | undefined)[]) => list.filter((sign): sign is ZodiacSign => !!sign);
  const points: ChartImageText["bigThree"] = [
    { point: "Sun", label: copy.sun, signs: [big.sun], value: signName(big.sun) },
    {
      point: "Moon",
      label: copy.moon,
      signs: signs(big.moon, moonOther),
      value: moonOther ? copy.either(signName(big.moon), signName(moonOther)) : signName(big.moon),
    },
  ];
  if (big.ascendant) {
    points.push({ point: "ascendant", label: copy.rising, signs: [big.ascendant], value: signName(big.ascendant) });
  }
  const date = formatDate(parseIsoDate(birthData.birthDate), locale);
  return {
    label: copy.label,
    name: imageText(name ?? "", 80) || undefined,
    when: `${date} · ${birthData.birthTime ? formatTime(birthData.birthTime, locale) : copy.timeUnknown}`,
    place: imageText(birthData.birthPlace, 120),
    bigThree: points,
  } satisfies ChartImageText;
}
