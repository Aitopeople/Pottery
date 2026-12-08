import { en, type CoreMessages } from "./en.js";
import { ko } from "./ko.js";
import { getLocale, type Locale } from "./locale.js";

export * from "./locale.js";
export type { CoreMessages } from "./en.js";

const catalogs: Record<Locale, CoreMessages> = { en, ko };

/** Core messages in the current locale (see `withLocale` / `setLocale`). */
export function coreMessages(locale: Locale = getLocale()): CoreMessages {
  return catalogs[locale];
}

/**
 * Pick the message for the current locale from an inline `{ en, ko }` pair. For packages with only a
 * handful of strings (the CLI, the dashboard server) a catalog file would be more ceremony than help.
 */
export function pick<T>(texts: Record<Locale, T>, locale: Locale = getLocale()): T {
  return texts[locale];
}
