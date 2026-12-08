/**
 * Language for messages Pottery writes: Drift findings, CLI output, dashboard server errors.
 * English and Korean for now; anything else falls back to English.
 *
 * The locale is per call chain, not per process: the dashboard server runs each request inside
 * `withLocale`, so two browser tabs in different languages each get their own. Outside such a
 * chain (the CLI), `setLocale` or the environment decides.
 */
import { AsyncLocalStorage } from "node:async_hooks";

export type Locale = "en" | "ko";
export const LOCALES: readonly Locale[] = ["en", "ko"];

/** "ko", "ko-KR", "ko_KR.UTF-8" → "ko"; "en-US" → "en"; anything else → undefined. */
export function parseLocale(tag: string | null | undefined): Locale | undefined {
  const t = tag?.trim().toLowerCase().replace(/_/g, "-");
  if (!t) return undefined;
  if (t === "ko" || t.startsWith("ko-") || t.startsWith("ko.")) return "ko";
  if (t === "en" || t.startsWith("en-") || t.startsWith("en.")) return "en";
  return undefined;
}

/** The first supported language in an Accept-Language header, by quality. */
export function localeFromAcceptLanguage(header: string | undefined): Locale | undefined {
  if (!header) return undefined;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => /^\s*q=([\d.]+)/.exec(p)?.[1]).find(Boolean);
      return { tag, q: q === undefined ? 1 : Number(q) };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const l = parseLocale(tag);
    if (l) return l;
  }
  return undefined;
}

/**
 * POTTERY_LANG, then the POSIX locale variables, then the OS locale Node reports (Windows rarely sets
 * LANG), then English.
 */
export function detectLocale(env: NodeJS.ProcessEnv = process.env): Locale {
  for (const name of ["POTTERY_LANG", "LC_ALL", "LC_MESSAGES", "LANG"]) {
    const value = env[name];
    if (!value) continue;
    const l = parseLocale(value);
    if (l) return l;
    // An explicit POTTERY_LANG or LC_ALL in another language means "not Korean": stop at English.
    if (name === "POTTERY_LANG" || name === "LC_ALL") return "en";
  }
  try {
    return parseLocale(Intl.DateTimeFormat().resolvedOptions().locale) ?? "en";
  } catch {
    return "en";
  }
}

const scoped = new AsyncLocalStorage<Locale>();
let processLocale: Locale | undefined;

/** Set the locale for this process (the CLI does this once from --lang or the environment). */
export function setLocale(locale: Locale): void {
  processLocale = locale;
}

export function getLocale(): Locale {
  return scoped.getStore() ?? (processLocale ??= detectLocale());
}

/** Run `fn` (and everything it awaits) in `locale`. */
export function withLocale<T>(locale: Locale, fn: () => T): T {
  return scoped.run(locale, fn);
}
