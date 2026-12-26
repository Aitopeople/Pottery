/**
 * Dashboard UI language. Two locales for now (English, Korean). Each screen keeps its strings in
 * messages/<area>.ts as an `en` object and a `ko` object typed as `typeof en`, so a missing or
 * mistyped translation fails the typecheck instead of showing up blank.
 *
 * The chosen locale is also sent to the server (x-pottery-lang), so Drift findings and error
 * messages come back in the same language.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import * as app from "./messages/app.ts";
import * as changes from "./messages/changes.ts";
import * as cleanup from "./messages/cleanup.ts";
import * as components from "./messages/components.ts";
import * as controls from "./messages/controls.ts";
import * as drift from "./messages/drift.ts";
import * as inspect from "./messages/inspect.ts";
import * as pages from "./messages/pages.ts";
import * as preview from "./messages/preview.ts";
import * as project from "./messages/project.ts";
import * as theme from "./messages/theme.ts";

export type Locale = "en" | "ko";
export const LOCALES: { id: Locale; label: string }[] = [
  { id: "en", label: "English" },
  { id: "ko", label: "한국어" },
];

const areas = { app, changes, cleanup, components, controls, drift, inspect, pages, preview, project, theme };
type Areas = typeof areas;
export type Messages = { [K in keyof Areas]: Areas[K]["en"] };

const catalogs: Record<Locale, Messages> = {
  en: Object.fromEntries(Object.entries(areas).map(([k, v]) => [k, v.en])) as Messages,
  ko: Object.fromEntries(Object.entries(areas).map(([k, v]) => [k, v.ko])) as Messages,
};

const STORAGE_KEY = "pottery.locale";

export function parseLocale(tag: string | null | undefined): Locale | undefined {
  const t = tag?.toLowerCase();
  if (!t) return undefined;
  if (t === "ko" || t.startsWith("ko-")) return "ko";
  if (t === "en" || t.startsWith("en-")) return "en";
  return undefined;
}

/** Saved choice, then the browser's preferred languages, then English. */
function initialLocale(): Locale {
  try {
    const saved = parseLocale(localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // Storage blocked: fall through to the browser language.
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const l = parseLocale(tag);
    if (l) return l;
  }
  return "en";
}

// Module-level copy for code outside React (the API client, helpers called during render).
let current: Locale = initialLocale();
document.documentElement.lang = current;

export const currentLocale = (): Locale => current;
/** Messages for code that is not a component. Components use `useT()` so they re-render on a switch. */
export const messages = (): Messages => catalogs[current];

const LocaleContext = createContext<{ locale: Locale; t: Messages; setLocale: (l: Locale) => void }>({
  locale: current,
  t: catalogs[current],
  setLocale: () => undefined,
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setState] = useState<Locale>(current);
  const setLocale = useCallback((l: Locale) => {
    current = l;
    document.documentElement.lang = l;
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // Without storage the choice lasts until the page reloads.
    }
    setState(l);
  }, []);
  const value = useMemo(() => ({ locale, t: catalogs[locale], setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);
export const useT = (): Messages => useContext(LocaleContext).t;
