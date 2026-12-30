import * as React from "react";
import { createFormat, formatLocale, type Format, type FormatLocale, type FormatOptions } from "@/lib/format";
import { sampleLocale } from "@/lib/sample";

const Context = React.createContext<FormatOptions>({});

export interface PotteryProviderProps {
  /** The language components write in. Without it, the page's `lang`. */
  locale?: FormatLocale;
  /** The zone moments are shown in, as an IANA name ("Asia/Seoul"). Without it, the browser's. */
  timeZone?: string;
  children?: React.ReactNode;
}

/**
 * The language and time zone of everything inside. The server cannot see the reader's page or clock, so put
 * one at the root of a server-rendered app: both sides then write the same text from the first paint.
 * A nested provider changes only what it is given.
 */
export function PotteryProvider({ locale, timeZone, children }: PotteryProviderProps) {
  const outer = React.useContext(Context);
  const l = locale ?? outer.locale;
  const zone = timeZone ?? outer.timeZone;
  return <Context.Provider value={React.useMemo(() => ({ locale: l, timeZone: zone }), [l, zone])}>{children}</Context.Provider>;
}

const never = () => () => {};
// All controls following <html lang> share one observer. Explicit scopes need none.
const listeners = new Set<() => void>();
let observer: MutationObserver | undefined;
function followLanguage(notify: () => void) {
  if (!observer) {
    observer = new MutationObserver(() => listeners.forEach(update => update()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}
const previewing = () => (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__ !== undefined;

/**
 * The language to write in: the one passed, the preview's, the provider's, else the page's. Without a
 * provider, hydration starts from the server's answer (English) and then takes the page's, so the markup matches.
 */
export function useLocale(locale?: FormatLocale): FormatLocale {
  const given = React.useContext(Context).locale;
  const page = React.useSyncExternalStore<FormatLocale>(locale || given || previewing() ? never : followLanguage, formatLocale, sampleLocale);
  return locale ?? (previewing() ? page : (given ?? page));
}

/** The zone to show moments in: the one passed, the provider's, else the browser's (UTC on the server and while hydrating). */
export function useTimeZone(timeZone?: string): string | undefined {
  const page = React.useSyncExternalStore<string | undefined>(never, () => undefined, () => "UTC");
  const given = React.useContext(Context).timeZone;
  return timeZone ?? given ?? page;
}

/** A component's built-in text in the current language, with the caller's entries on top. An entry left undefined keeps the built-in one. */
export function useLabels<T extends object>(text: { en: T; ko: T }, labels?: Partial<T>, locale?: FormatLocale): T {
  const l = { ...text[useLocale(locale)] };
  for (const key in labels) if (labels[key] !== undefined) l[key] = labels[key];
  return l;
}

/** `@/lib/format` with the provider's language and time zone filled in, and `text` to pick your own words. */
export function useFormat(overrides: FormatOptions = {}): Format {
  const locale = useLocale(overrides.locale);
  const timeZone = useTimeZone(overrides.timeZone);
  return React.useMemo(() => createFormat({ locale, timeZone }), [locale, timeZone]);
}
