export type Language = "en" | "es";

// Kept from before the rename to Marea (#224): renaming it would forget every visitor's saved language.
export const LANGUAGE_COOKIE = "phase-language";

/** How the language cookie is stored, by the language buttons (app/language-action.ts) and proxy.ts. */
export const LANGUAGE_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
} as const;

export function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "es";
}

export function requestLanguage(body: unknown): Language | null {
  const value = body && typeof body === "object" && "language" in body ? body.language : undefined;
  return value === undefined ? "en" : isLanguage(value) ? value : null;
}

/** The supported language the `Accept-Language` header prefers most, if it names one. */
export function acceptedLanguage(header: string | null | undefined): Language | null {
  const preferred = (header ?? "")
    .split(",")
    .map((entry) => {
      const [tag, ...params] = entry
        .toLowerCase()
        .split(";")
        .map((part) => part.trim());
      const weight = params.find((param) => /^q\s*=/.test(param));
      return {
        language: tag.split("-")[0],
        quality: weight === undefined ? 1 : Number(weight.replace(/^q\s*=/, "").trim()),
      };
    })
    .filter(({ quality }) => quality > 0 && quality <= 1)
    .sort((a, b) => b.quality - a.quality)
    .find(({ language }) => isLanguage(language))?.language;
  return isLanguage(preferred) ? preferred : null;
}
