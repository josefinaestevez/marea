import type { Language } from "@/lib/language";
import type { BigThreePoint } from "@/lib/big-three";

/** Headings and notes around the Big Three texts (lib/big-three.ts). Sign names come in already translated. */
export const bigThreeCopy = {
  en: {
    /** "Sun in Gemini", "Moon in Pisces", "Libra rising". */
    heading: (point: BigThreePoint, sign: string) => (point === "ascendant" ? `${sign} rising` : `${point} in ${sign}`),
    moonMayDiffer: (sign: string) =>
      `Without a birth time, the Moon may have been in ${sign} instead, so read this one lightly.`,
  },
  es: {
    heading: (point: BigThreePoint, sign: string) =>
      `${{ Sun: "Sol", Moon: "Luna", ascendant: "Ascendente" }[point]} en ${sign}`,
    moonMayDiffer: (sign: string) =>
      `Sin hora de nacimiento, la Luna podría haber estado en ${sign}, así que tómalo como algo orientativo.`,
  },
} satisfies Record<Language, unknown>;
