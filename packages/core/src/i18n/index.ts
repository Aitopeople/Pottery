import { en, type CoreMessages } from "./en.js";
import { ko } from "./ko.js";
import { getLocale, type Locale } from "./locale.js";

export * from "./locale.js";
export { josa, type Particle } from "./josa.js";
export type { CoreMessages } from "./en.js";

const catalogs: Record<Locale, CoreMessages> = { en, ko };

/** Core messages in the current locale (see `withLocale` / `setLocale`). */
export function coreMessages(locale: Locale = getLocale()): CoreMessages {
  return catalogs[locale];
}

/**
 * Translations of design-system content (component and token descriptions). The base text is
 * English; other locales sit next to it, e.g. `"i18n": { "ko": { "description": "…" } }` in a
 * registry item or `$extensions.pottery.i18n` on a token.
 */
export type ContentTranslations = Partial<Record<Exclude<Locale, "en">, { title?: string; description?: string }>>;

/** The field in the current locale, falling back to the base (English) text. */
export function localized(base: string | undefined, i18n: ContentTranslations | undefined, field: "title" | "description", locale: Locale = getLocale()): string | undefined {
  if (locale === "en") return base;
  return i18n?.[locale]?.[field] ?? base;
}

/**
 * Pick the message for the current locale from an inline `{ en, ko }` pair. For packages with only a
 * handful of strings (the CLI, the dashboard server) a catalog file would be more ceremony than help.
 */
export function pick<T>(texts: Record<Locale, T>, locale: Locale = getLocale()): T {
  return texts[locale];
}
