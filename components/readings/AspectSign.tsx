"use client";

import { usePersonLanguage } from "@/components/ForSelf";
import { ASPECT_COLORS } from "@/lib/aspect-colors";
import { ASPECT_SYMBOLS } from "@josefinaestevez/astrology";
import type { AspectType } from "@/types";

/** An aspect's symbol and name in its color, between the two planets of an aspect line. */
export default function AspectSign({ type }: { type: AspectType }) {
  const { names } = usePersonLanguage();
  return (
    <span className={ASPECT_COLORS[type]}>
      <span aria-hidden>{ASPECT_SYMBOLS[type]} </span>
      {names(type)}
    </span>
  );
}
