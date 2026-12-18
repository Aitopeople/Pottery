import { sampleLocale } from "./sample";

/**
 * Numbers, money, dates and Korean particles written the way Korean and English readers expect.
 * `Intl` alone gets several of these wrong for a Korean product: `currency: "KRW"` gives "₩1,234,567"
 * where the screen says "1,234,567원", and `dateStyle: "short"` gives a two-digit year ("15. 7. 16.").
 */
export type FormatLocale = "en" | "ko";

/**
 * The language to format in: the one passed, else the preview's (`sample()`'s), else the page's `lang`.
 * A product with its own i18n passes its locale.
 */
export function formatLocale(locale?: FormatLocale): FormatLocale {
  if (locale) return locale;
  if ((globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__ !== undefined) return sampleLocale();
  const lang = typeof document === "undefined" ? "" : document.documentElement.lang;
  return lang.startsWith("ko") ? "ko" : "en";
}

const tag = (locale: FormatLocale) => (locale === "ko" ? "ko-KR" : "en-US");

/** Preferred line breaks in formatted Korean and English amounts. Keep the
 * separator with the previous group, without changing copied or spoken text. */
export function numberGroups(text: string): string[] {
  return text.split(/(?<=\d,)(?=\d{3}(?!\d))/u);
}

/** Money: "1,234,567원" in Korean, "₩1,234,567" in English. Other currencies use `Intl` as is. */
export function formatMoney(amount: number, options: { currency?: string; locale?: FormatLocale } = {}): string {
  const locale = formatLocale(options.locale);
  const currency = options.currency ?? "KRW";
  // pottery-ignore drift locale-free-format: this is the helper the rule points to
  if (locale === "ko" && currency === "KRW") return `${new Intl.NumberFormat("ko-KR").format(amount)}원`;
  return new Intl.NumberFormat(tag(locale), { style: "currency", currency }).format(amount);
}

/** Large numbers shortened: "1.23만", "1.23억" in Korean, "12K" in English. */
export function formatCompact(value: number, locale?: FormatLocale): string {
  const l = formatLocale(locale);
  return new Intl.NumberFormat(tag(l), { notation: "compact", maximumFractionDigits: l === "ko" ? 2 : 1 }).format(value);
}

export type DateStyle = "long" | "short" | "dots";

const DATE_OPTIONS: Record<FormatLocale, Record<DateStyle, Intl.DateTimeFormatOptions>> = {
  // 2015년 7월 16일 · 7월 16일 · 2015. 7. 16.
  ko: { long: { year: "numeric", month: "long", day: "numeric" }, short: { month: "long", day: "numeric" }, dots: { year: "numeric", month: "numeric", day: "numeric" } },
  // Jul 16, 2015 · Jul 16 · 7/16/2015
  en: { long: { year: "numeric", month: "short", day: "numeric" }, short: { month: "short", day: "numeric" }, dots: { year: "numeric", month: "numeric", day: "numeric" } },
};

/** A date: `long` "2015년 7월 16일", `short` "7월 16일" (no year), `dots` "2015. 7. 16." (the final dot is part of it). */
export function formatDate(date: Date | number, style: DateStyle = "long", locale?: FormatLocale): string {
  const l = formatLocale(locale);
  return new Intl.DateTimeFormat(tag(l), DATE_OPTIONS[l][style]).format(date);
}

/** A date with weekday and time: "7월 16일 (목) 오후 9:41", "Thu, Jul 16, 9:41 PM". */
export function formatDateTime(date: Date | number, locale?: FormatLocale): string {
  const l = formatLocale(locale);
  return new Intl.DateTimeFormat(tag(l), { month: l === "ko" ? "long" : "short", day: "numeric", weekday: "short", hour: "numeric", minute: "2-digit" }).format(date);
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** Time since or until a moment: "방금", "3분 전", "어제" · "just now", "3 minutes ago", "yesterday". */
export function formatRelative(date: Date | number, options: { now?: Date | number; locale?: FormatLocale } = {}): string {
  const l = formatLocale(options.locale);
  const seconds = (Number(date) - Number(options.now ?? Date.now())) / 1000;
  if (Math.abs(seconds) < 60) return l === "ko" ? "방금" : "just now";
  const [unit, size] = UNITS.find(([, s]) => Math.abs(seconds) >= s) ?? UNITS[UNITS.length - 1];
  return new Intl.RelativeTimeFormat(tag(l), { numeric: "auto" }).format(Math.round(seconds / size), unit);
}

/**
 * A date range: "2015. 7. 16. ~ 7. 20." in Korean, "Jul 16 – 20, 2015" in English. `mark` replaces
 * Korean's tilde when the design system writes ranges another way (its copy settings say which).
 */
export function formatRange(start: Date | number, end: Date | number, options: { locale?: FormatLocale; mark?: string } = {}): string {
  const l = formatLocale(options.locale);
  const text = new Intl.DateTimeFormat(tag(l), DATE_OPTIONS[l][l === "ko" ? "dots" : "long"]).formatRange(start, end);
  return l === "ko" && options.mark ? text.replace(" ~ ", ` ${options.mark} `) : text;
}

/**
 * A count with its noun: Korean puts the noun first and a counter after the number ("후기 3개"),
 * English the number first with a plural ("3 reviews").
 */
export function formatCount(value: number, words: { en: { one: string; other: string }; ko: { noun: string; counter: string } }, locale?: FormatLocale): string {
  const l = formatLocale(locale);
  const n = new Intl.NumberFormat(tag(l)).format(value);
  if (l === "ko") return `${words.ko.noun} ${n}${words.ko.counter}`;
  return `${n} ${new Intl.PluralRules("en-US").select(value) === "one" ? words.en.one : words.en.other}`;
}

export type Particle = "을/를" | "이/가" | "은/는" | "과/와" | "으로/로" | "이나/나" | "이랑/랑" | "아/야";

/** Final consonant of the last sound, read the way a Korean speaker says it: 0 none, else the jongseong index. */
function finalConsonant(word: string): number {
  const last = word.trim().replace(/[\s)\]"'’”.,!?]+$/, "").slice(-1);
  if (!last) return 0;
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28;
  // Digits as read in Sino-Korean: 0 영, 1 일, 3 삼, 6 육, 7 칠, 8 팔 end in a consonant.
  const digit: Record<string, number> = { "0": 21, "1": 8, "3": 16, "6": 1, "7": 8, "8": 8 };
  if (last in digit) return digit[last];
  // Latin letters by their usual reading: L and R end in ㄹ, M and N in a nasal. An approximation for words.
  const letter = last.toLowerCase();
  if (letter === "l" || letter === "r") return 8;
  if (letter === "m") return 16;
  if (letter === "n") return 4;
  return 0;
}

/**
 * The word with the particle that fits it: `josa("사과", "을/를")` → "사과를", `josa("귤", "을/를")` → "귤을",
 * `josa("서울", "으로/로")` → "서울로". Use it after any value inserted into Korean text.
 */
export function josa(word: string | number, particle: Particle): string {
  const text = String(word);
  const [withFinal, withoutFinal] = particle.split("/");
  const final = finalConsonant(text);
  // 으로/로 takes 로 after ㄹ too: 서울로, 칼로.
  const usesFirst = particle === "으로/로" ? final !== 0 && final !== 8 : final !== 0;
  return text + (usesFirst ? withFinal : withoutFinal);
}
