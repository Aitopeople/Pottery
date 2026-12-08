export type SampleLocale = "en" | "ko";

const current = () => (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__;

/**
 * The language sample content is shown in. Pottery's preview sets `globalThis.__POTTERY_LOCALE__` to the
 * dashboard's language before any story loads. Anywhere else (Storybook, the product app) it is unset and
 * English is used; set it yourself, for example in .storybook/preview.ts, to see Korean.
 */
export function sampleLocale(): SampleLocale {
  return current() === "ko" ? "ko" : "en";
}

/** Sample content in the preview's language: `sample({ en: "Save", ko: "저장" })`. Any value works: text, lists, rows. */
export function sample<T>(content: { en: T; ko: T }): T {
  if (current() === "pseudo") return pseudo(content.en, content.ko);
  return content[sampleLocale()];
}

/**
 * How much longer a translation of Korean text gets, by the Korean text's length (Daangn SEED's
 * international design guide): short labels grow the most. The upper end of each range, to find
 * what breaks first.
 */
export function expansion(koreanLength: number): number {
  if (koreanLength <= 10) return 2.5;
  if (koreanLength <= 20) return 1.5;
  if (koreanLength <= 30) return 1.3;
  if (koreanLength <= 50) return 1.1;
  return 1;
}

const ACCENTS: Record<string, string> = { a: "á", e: "é", i: "í", o: "ó", u: "ú", c: "ç", n: "ñ", s: "š", y: "ý", z: "ž", A: "Á", E: "É", I: "Í", O: "Ó", U: "Ú", C: "Ç", N: "Ñ", S: "Š", Y: "Ý", Z: "Ž" };

/**
 * Pseudo-translation for `pottery verify`'s `lang:pseudo` condition: the English text with accents,
 * padded to the length a translation of the Korean text may reach, in brackets so a cut-off end shows.
 * The padding is short words, so it wraps like real text instead of forcing overflow.
 */
export function pseudoText(en: string, ko?: string): string {
  const accented = en.replace(/[a-zA-Z]/g, (c) => ACCENTS[c] ?? c);
  const target = ko ? Math.max(en.length, Math.ceil(ko.length * expansion(ko.length))) : Math.ceil(en.length * 1.4);
  let padding = "";
  while (en.length + padding.length < target) padding += padding.length % 4 === 3 ? " " : "·";
  return `[${accented}${padding ? ` ${padding.trim()}` : ""}]`;
}

function pseudo<T>(en: T, ko: T): T {
  if (typeof en === "string") return pseudoText(en, typeof ko === "string" ? ko : undefined) as T;
  if (typeof en === "function") return ((...args: unknown[]) => pseudo((en as (...a: unknown[]) => unknown)(...args), typeof ko === "function" ? (ko as (...a: unknown[]) => unknown)(...args) : undefined)) as T;
  if (Array.isArray(en)) return en.map((item, i) => pseudo(item, Array.isArray(ko) ? ko[i] : undefined)) as T;
  // Plain objects (labels, rows); React elements and other values pass through.
  if (en && typeof en === "object" && Object.getPrototypeOf(en) === Object.prototype && !("$$typeof" in en)) {
    const other = (ko && typeof ko === "object" ? ko : {}) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(en).map(([k, v]) => [k, pseudo(v, other[k])])) as T;
  }
  // No English (labels written only in Korean) means the component's own English defaults, as in English.
  return en;
}
