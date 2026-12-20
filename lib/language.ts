export type Language = "en" | "es";

export const LANGUAGE_COOKIE = "marea-language";
/**
 * The cookie's name before the rename to Marea (#224). Still read, so visitors keep their language, and moved to
 * the new name by proxy.ts. Remove once a year has passed (the cookie's lifetime), after 2027-12-21.
 */
export const LEGACY_LANGUAGE_COOKIE = "phase-language";

/** The saved language cookie's value, under its name or the one before the rename. */
export function savedLanguageCookie(read: (name: string) => string | undefined): string | undefined {
  return read(LANGUAGE_COOKIE) ?? read(LEGACY_LANGUAGE_COOKIE);
}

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
