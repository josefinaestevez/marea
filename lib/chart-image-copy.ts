/**
 * The words on the shareable birth chart image (lib/chart-image.tsx) and on its buttons, and the image's text
 * worked out from the chart. Browser-safe: the buttons use the copy, the API route the text.
 */
import type { Language } from "@/lib/language";
import { moonAlternativeSign } from "@/lib/big-three";
import { names } from "@/lib/page-copy";
import { bigThree } from "@/lib/natal/overview";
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
    fileName: "carta-natal",
    shareTitle: (name?: string) => (name ? `Carta natal de ${name}` : "Carta natal"),
  },
} satisfies Record<Language, unknown>;

export interface ChartImageText {
  label: string;
  name?: string;
  /** The birth date, with the time when it is known. */
  when: string;
  place: string;
  /** Sun, Moon and, with a birth time, the rising sign. */
  bigThree: { point: "Sun" | "Moon" | "ascendant"; label: string; signs: ZodiacSign[]; value: string }[];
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
    name: name?.trim() || undefined,
    when: `${date} · ${birthData.birthTime ? formatTime(birthData.birthTime, locale) : copy.timeUnknown}`,
    place: birthData.birthPlace,
    bigThree: points,
  } satisfies ChartImageText;
}
