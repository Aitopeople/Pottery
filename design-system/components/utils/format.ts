import { sample, sampleLocale } from "./sample";

/**
 * Numbers, money, dates and Korean particles written the way Korean and English readers expect.
 * `Intl` alone gets several of these wrong for a Korean product: `currency: "KRW"` gives "₩1,234,567"
 * where the screen says "1,234,567원", and `dateStyle: "short"` gives a two-digit year ("15. 7. 16.").
 */
export type FormatLocale = "en" | "ko";

/** A language and an IANA time zone ("Asia/Seoul"). Without a zone a date is written in the runtime's own. */
export interface FormatOptions {
  locale?: FormatLocale;
  timeZone?: string;
}

/** The language of a tag, by its primary subtag: "KO" and "ko-KR" are Korean, "kok" (Konkani) is not. */
export function languageOf(tag: string | null | undefined): FormatLocale {
  return /^ko(-|$)/i.test(tag ?? "") ? "ko" : "en";
}

/**
 * The language to format in: the one passed, else the preview's (`sample()`'s), else the page's `lang`.
 * A server has no page, so it answers English. In a component use `useFormat()` from PotteryProvider, which
 * writes the same text on both sides; elsewhere pass the locale.
 */
export function formatLocale(locale?: FormatLocale): FormatLocale {
  if (locale) return locale;
  if ((globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__ !== undefined) return sampleLocale();
  return languageOf(typeof document === "undefined" ? undefined : document.documentElement.lang);
}

const tag = (locale: FormatLocale) => (locale === "ko" ? "ko-KR" : "en-US");

/** Preferred line breaks in formatted Korean and English amounts. Keep the
 * separator with the previous group, without changing copied or spoken text. */
export function numberGroups(text: string): string[] {
  return text.split(/(?<=\d,)(?=\d{3}(?!\d))/u);
}

/** A number with grouped digits: "1,204.5". */
export function formatNumber(value: number, locale?: FormatLocale, options?: Intl.NumberFormatOptions): string {
  const formatter = new Intl.NumberFormat(tag(formatLocale(locale)), options);
  const text = formatter.format(value);
  // ES2022 lacks signDisplay "negative". Let Intl round in the requested units
  // before comparing with negative zero, including accounting parentheses.
  if (options?.signDisplay === undefined && (value < 0 || Object.is(value, -0)) && text === formatter.format(-0)) {
    return formatter.format(0);
  }
  return text;
}

/** Money: "1,234,567원" in Korean, "₩1,234,567" in English. Won has no smaller unit, so it is rounded. */
export function formatMoney(amount: number, options: { currency?: string; locale?: FormatLocale } = {}): string {
  const locale = formatLocale(options.locale);
  const currency = options.currency ?? "KRW";
  // pottery-ignore drift locale-free-format: this is the helper the rule points to
  if (locale === "ko" && currency === "KRW") return `${formatNumber(amount, "ko", { maximumFractionDigits: 0 })}원`;
  return formatNumber(amount, locale, { style: "currency", currency });
}

/** Large numbers shortened: "1.23만", "1.23억" in Korean, "12K" in English. */
export function formatCompact(value: number, locale?: FormatLocale): string {
  const l = formatLocale(locale);
  return formatNumber(value, l, { notation: "compact", maximumFractionDigits: l === "ko" ? 2 : 1 });
}

export type DateStyle = "long" | "short" | "dots";

const DATE_OPTIONS: Record<FormatLocale, Record<DateStyle, Intl.DateTimeFormatOptions>> = {
  // 2015년 7월 16일 · 7월 16일 · 2015. 7. 16.
  ko: { long: { year: "numeric", month: "long", day: "numeric" }, short: { month: "long", day: "numeric" }, dots: { year: "numeric", month: "numeric", day: "numeric" } },
  // Jul 16, 2015 · Jul 16 · 7/16/2015
  en: { long: { year: "numeric", month: "short", day: "numeric" }, short: { month: "short", day: "numeric" }, dots: { year: "numeric", month: "numeric", day: "numeric" } },
};

const optionsOf = (options?: FormatLocale | FormatOptions): FormatOptions => (typeof options === "string" ? { locale: options } : (options ?? {}));

/** A date: `long` "2015년 7월 16일", `short` "7월 16일" (no year), `dots` "2015. 7. 16." (the final dot is part of it). */
export function formatDate(date: Date | number, style: DateStyle = "long", options?: FormatLocale | FormatOptions): string {
  const { locale, timeZone } = optionsOf(options);
  const l = formatLocale(locale);
  return new Intl.DateTimeFormat(tag(l), { ...DATE_OPTIONS[l][style], timeZone }).format(date);
}

/** A date with weekday and time: "7월 16일 (목) 오후 9:41", "Thu, Jul 16, 9:41 PM". */
export function formatDateTime(date: Date | number, options?: FormatLocale | FormatOptions): string {
  const { locale, timeZone } = optionsOf(options);
  const l = formatLocale(locale);
  return new Intl.DateTimeFormat(tag(l), { month: l === "ko" ? "long" : "short", day: "numeric", weekday: "short", hour: "numeric", minute: "2-digit", timeZone }).format(date);
}

/** The calendar date a moment falls on in a zone, as local midnight: what a calendar calls "today" there. */
export function calendarDay(date: Date | number, timeZone?: string): Date {
  const parts = new Intl.DateTimeFormat("en-US", { calendar: "gregory", year: "numeric", month: "numeric", day: "numeric", timeZone }).formatToParts(date);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(part("year"), part("month") - 1, part("day"));
}

/** How many calendar dates `date` is from `now`, whatever the hours between them. */
function calendarDays(date: Date | number, now: Date | number, timeZone?: string): number {
  const [a, b] = [calendarDay(date, timeZone), calendarDay(now, timeZone)];
  return Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86_400_000);
}

/**
 * Time since or until a moment: "방금", "3분 전", "어제" · "just now", "3 minutes ago", "yesterday".
 * From a day on it counts calendar dates in the time zone, so 23:00 on Monday is not "yesterday" at 01:00 on Wednesday.
 */
export function formatRelative(date: Date | number, options: FormatOptions & { now?: Date | number } = {}): string {
  const l = formatLocale(options.locale);
  const now = options.now ?? Date.now();
  const seconds = (Number(date) - Number(now)) / 1000;
  const size = Math.abs(seconds);
  if (size < 60) return l === "ko" ? "방금" : "just now";
  const write = (n: number, unit: Intl.RelativeTimeFormatUnit) => new Intl.RelativeTimeFormat(tag(l), { numeric: "auto" }).format(Math.sign(seconds) * n, unit);
  // Each unit is chosen after rounding, so 59.6 minutes is an hour and never "60 minutes".
  const minutes = Math.round(size / 60);
  if (minutes < 60) return write(minutes, "minute");
  const hours = Math.round(size / 3600);
  if (hours < 24) return write(hours, "hour");
  const days = Math.max(1, Math.abs(calendarDays(date, now, options.timeZone)));
  if (days < 7) return write(days, "day");
  if (days < 30) return write(Math.round(days / 7), "week");
  const months = Math.round(days / 30);
  return months < 12 ? write(months, "month") : write(Math.max(1, Math.round(days / 365)), "year");
}

/**
 * A date range: "2015. 7. 16. ~ 7. 20." in Korean, "Jul 16 – 20, 2015" in English. `mark` replaces
 * Korean's tilde when the design system writes ranges another way (its copy settings say which).
 */
export function formatRange(start: Date | number, end: Date | number, options: FormatOptions & { mark?: string } = {}): string {
  const l = formatLocale(options.locale);
  const text = new Intl.DateTimeFormat(tag(l), { ...DATE_OPTIONS[l][l === "ko" ? "dots" : "long"], timeZone: options.timeZone }).formatRange(start, end);
  return l === "ko" && options.mark ? text.replace(" ~ ", ` ${options.mark} `) : text;
}

export interface CountWords {
  en: { one: string; other: string };
  ko: { noun: string; counter: string };
}

/**
 * A count with its noun: Korean puts the noun first and a counter after the number ("후기 3개"),
 * English the number first with a plural ("3 reviews").
 */
export function formatCount(value: number, words: CountWords, locale?: FormatLocale): string {
  const l = formatLocale(locale);
  const n = formatNumber(value, l);
  if (l === "ko") return `${words.ko.noun} ${n}${words.ko.counter}`;
  return `${n} ${new Intl.PluralRules("en-US").select(value) === "one" ? words.en.one : words.en.other}`;
}

export interface Format {
  locale: FormatLocale;
  timeZone: string | undefined;
  /** The entry in the current language: `text({ en: "Save", ko: "저장" })`. */
  text: <T>(content: { en: T; ko: T }) => T;
  number: (value: number) => string;
  money: (amount: number, currency?: string) => string;
  compact: (value: number) => string;
  /** The date of a moment (an order's time), in the time zone. */
  date: (moment: Date | number, style?: DateStyle) => string;
  /** A moment's date, weekday and time, in the time zone. */
  dateTime: (moment: Date | number) => string;
  /** How long ago. Pass the `now` the server used, so both sides write the same text. */
  relative: (moment: Date | number, now?: Date | number) => string;
  /** The dates of two moments, in the time zone. */
  range: (start: Date | number, end: Date | number, mark?: string) => string;
  /** A calendar date (a date picker's value, local midnight). No time zone applies, so the day never moves. */
  day: (date: Date, style?: DateStyle) => string;
  /** Two calendar dates. */
  days: (from: Date, to: Date, mark?: string) => string;
  count: (value: number, words: CountWords) => string;
}

/**
 * Every helper here bound to one language and time zone, for code outside React (a server handler, a file of
 * sentences, a story). Components get the same object from `useFormat()`.
 */
export function createFormat(options: FormatOptions = {}): Format {
  const locale = formatLocale(options.locale);
  const { timeZone } = options;
  return {
    locale,
    timeZone,
    // The preview's pseudo-translation lengthens text to find what breaks; it has no language of its own.
    text: (content) => ((globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__ === "pseudo" ? sample(content) : content[locale]),
    number: (value) => formatNumber(value, locale),
    money: (amount, currency) => formatMoney(amount, { currency, locale }),
    compact: (value) => formatCompact(value, locale),
    date: (moment, style) => formatDate(moment, style, { locale, timeZone }),
    dateTime: (moment) => formatDateTime(moment, { locale, timeZone }),
    relative: (moment, now) => formatRelative(moment, { now, locale, timeZone }),
    range: (start, end, mark) => formatRange(start, end, { locale, timeZone, mark }),
    day: (date, style) => formatDate(date, style, locale),
    days: (from, to, mark) => formatRange(from, to, { locale, mark }),
    count: (value, words) => formatCount(value, words, locale),
  };
}

export type Particle = "을/를" | "이/가" | "은/는" | "과/와" | "으로/로" | "이나/나" | "이랑/랑" | "아/야";

/** Final consonant of a word in Latin letters, by the way its last letters are usually read in Korean. */
function latinFinal(word: string): number {
  const w = word.toLowerCase();
  // Read letter by letter: an acronym (URL, PR), or letters without a vowel (sm, xl). L 엘, M 엠, N 엔, R 알.
  if (/(?:^|[A-Z])[A-Z]$/.test(word) || !/[aeiouy]/.test(w)) return { l: 8, m: 16, n: 4, r: 8 }[w.slice(-1)] ?? 0;
  if (/ng$/.test(w)) return 21; // 빌링
  if (/(?:l|le)$/.test(w)) return 8; // 엑셀, 구글
  if (/(?:m|[aiou]me)$/.test(w)) return 16; // 줌, 크롬
  if (/(?:n|[aiou]ne)$/.test(w)) return 4; // 노션, 라인
  // A stop is a final consonant after one short vowel (슬랙, 깃, 앱), not after another consonant or a long vowel (링크, 루트).
  if (/(?:[aeiou]ck|(?:^|[^aeiou])[aeiou][ck]|ook)$/.test(w)) return 1;
  if (/(?:^|[^aeiou])[aeiou]t$/.test(w)) return 19;
  if (/(?:^|[^aeiou])[aeiou](?:b|pp?)$/.test(w)) return 17;
  return 0;
}

/** Final consonant of the last sound, read the way a Korean speaker says it: 0 none, else the jongseong index. */
function finalConsonant(word: string): number {
  const text = word.replace(/[\s()[\]{}<>"'`’”.,:!?]+$/, "");
  const last = text.slice(-1);
  if (!last) return 0;
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28;
  // Digits as read in Sino-Korean: 0 영, 1 일, 3 삼, 6 육, 7 칠, 8 팔 end in a consonant.
  const digit: Record<string, number> = { "0": 21, "1": 8, "3": 16, "6": 1, "7": 8, "8": 8 };
  if (last in digit) return digit[last];
  const latin = /[A-Za-z]+$/.exec(text);
  return latin ? latinFinal(latin[0]) : 0;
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
