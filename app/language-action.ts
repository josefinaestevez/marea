"use server";

import { cookies } from "next/headers";
import {
  isLanguage,
  LANGUAGE_COOKIE,
  LANGUAGE_COOKIE_OPTIONS,
  LEGACY_LANGUAGE_COOKIE,
  type Language,
} from "@/lib/language";

export async function saveLanguage(language: Language) {
  if (!isLanguage(language)) return;
  const cookieStore = await cookies();
  cookieStore.set(LANGUAGE_COOKIE, language, LANGUAGE_COOKIE_OPTIONS);
  if (cookieStore.has(LEGACY_LANGUAGE_COOKIE))
    cookieStore.set(LEGACY_LANGUAGE_COOKIE, "", { ...LANGUAGE_COOKIE_OPTIONS, maxAge: 0 });
}
