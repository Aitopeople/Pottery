import { afterEach, describe, expect, it } from "vitest";
import { calendarDay, formatCompact, formatCount, formatDate, formatDateTime, formatLocale, formatMoney, formatNumber, formatRange, formatRelative, josa, numberGroups } from "@/lib/format";

it("keeps signed amounts, decimal places and units intact across preferred line breaks", () => {
  expect(numberGroups("-₩1,234,567.89")).toEqual(["-₩1,", "234,", "567.89"]);
  expect(numberGroups("1,312,900원")).toEqual(["1,", "312,", "900원"]);
  expect(numberGroups("4857.73만")).toEqual(["4857.73만"]);
  expect(numberGroups("1,25")).toEqual(["1,25"]);
});

const day = new Date(2015, 6, 16, 21, 41);
// ICU versions differ in the spaces they use (narrow no-break before PM, thin around a range dash).
const plain = (text: string) => text.replace(/[   ]/g, " ");

afterEach(() => {
  delete (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__;
  document.documentElement.lang = "";
});

describe("formatLocale", () => {
  it("takes the argument, then the preview language, then the page's lang", () => {
    expect(formatLocale("ko")).toBe("ko");
    expect(formatLocale()).toBe("en");
    document.documentElement.lang = "ko";
    expect(formatLocale()).toBe("ko");
    document.documentElement.lang = "KO-kr";
    expect(formatLocale()).toBe("ko");
    document.documentElement.lang = "kok"; // Konkani
    expect(formatLocale()).toBe("en");
    (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__ = "en";
    expect(formatLocale()).toBe("en");
  });
});

describe("numbers and money", () => {
  it("writes won after the number in Korean, and the symbol in English", () => {
    expect(formatMoney(1234567, { locale: "ko" })).toBe("1,234,567원");
    expect(formatMoney(-10000, { locale: "ko" })).toBe("-10,000원");
    expect(formatMoney(1234567, { locale: "en" })).toBe("₩1,234,567");
    expect(formatMoney(12345.67, { locale: "en", currency: "USD" })).toBe("$12,345.67");
  });

  it("rounds won in both languages and never writes a negative zero", () => {
    expect(formatMoney(1234.56, { locale: "ko" })).toBe("1,235원");
    expect(formatMoney(1234.56, { locale: "en" })).toBe("₩1,235");
    expect(formatMoney(-0.2, { locale: "ko" })).toBe("0원");
    expect(formatMoney(-0.2, { locale: "en" })).toBe("₩0");
    expect(formatNumber(-0.02, "en", { maximumFractionDigits: 1 })).toBe("0");
    expect(formatCompact(-0, "ko")).toBe("0");
  });

  it("respects the formatter's rounding and explicit sign policies", () => {
    expect(formatNumber(-0.004, "en", { style: "percent" })).toBe("0%");
    expect(formatNumber(-0.005, "en", { style: "percent" })).toBe("-1%");
    expect(formatNumber(-0, "en", { signDisplay: "auto" })).toBe("-0");
    expect(formatNumber(0, "en", { signDisplay: "always" })).toBe("+0");
    const usd = { style: "currency", currency: "USD", currencySign: "accounting" } as const;
    expect(formatNumber(-0.004, "en", usd)).toBe("$0.00");
    expect(formatNumber(-0.005, "en", usd)).toBe("($0.01)");
    expect(formatCompact(-0.01, "en")).toBe("0");
  });

  it("shortens large numbers with 만 and 억 in Korean", () => {
    expect(formatCompact(12300, "ko")).toBe("1.23만");
    expect(formatCompact(123456789, "ko")).toBe("1.23억");
    expect(formatCompact(12300, "en")).toBe("12.3K");
  });

  it("puts the Korean noun first with a counter, and pluralizes English", () => {
    const reviews = { en: { one: "review", other: "reviews" }, ko: { noun: "후기", counter: "개" } };
    expect(formatCount(3, reviews, "ko")).toBe("후기 3개");
    expect(formatCount(1, reviews, "en")).toBe("1 review");
    expect(formatCount(1200, reviews, "en")).toBe("1,200 reviews");
  });
});

describe("dates", () => {
  it("writes long, short and dotted dates, keeping the four-digit year and the final dot", () => {
    expect(plain(formatDate(day, "long", "ko"))).toBe("2015년 7월 16일");
    expect(plain(formatDate(day, "short", "ko"))).toBe("7월 16일");
    expect(plain(formatDate(day, "dots", "ko"))).toBe("2015. 7. 16.");
    expect(plain(formatDate(day, "long", "en"))).toBe("Jul 16, 2015");
  });

  it("adds the weekday and time", () => {
    expect(plain(formatDateTime(day, "ko"))).toBe("7월 16일 (목) 오후 9:41");
    expect(plain(formatDateTime(day, "en"))).toBe("Thu, Jul 16, 9:41 PM");
  });

  it("says how long ago, with 방금 under a minute", () => {
    const now = day.getTime();
    expect(formatRelative(now - 20_000, { now, locale: "ko" })).toBe("방금");
    expect(formatRelative(now - 3 * 60_000, { now, locale: "ko" })).toBe("3분 전");
    expect(formatRelative(now - 24 * 3600_000, { now, locale: "ko" })).toBe("어제");
    expect(formatRelative(now - 3 * 60_000, { now, locale: "en" })).toBe("3 minutes ago");
  });

  it("counts days by the calendar, and picks the unit after rounding", () => {
    const wednesday = new Date(2026, 11, 23, 1).getTime();
    const ago = (ms: number, now = wednesday) => formatRelative(now - ms, { now, locale: "ko" });
    expect(ago(26 * 3600_000)).toBe("그저께"); // Monday 23:00
    expect(ago(24.9 * 3600_000)).toBe("어제");
    expect(ago(59.7 * 60_000)).toBe("1시간 전");
    expect(ago(23.8 * 3600_000)).toBe("어제");
    expect(ago(361 * 24 * 3600_000)).toBe("작년");
    // The same two moments are a day apart in Seoul and on one date in New York.
    const now = Date.UTC(2026, 11, 23, 23);
    expect(formatRelative(now - 25 * 3600_000, { now, locale: "en", timeZone: "Asia/Seoul" })).toBe("yesterday");
    expect(formatRelative(now + 3 * 86_400_000, { now, locale: "en", timeZone: "Asia/Seoul" })).toBe("in 3 days");
  });

  it("writes a moment in the given time zone", () => {
    const paidAt = Date.UTC(2026, 11, 22, 16, 30);
    expect(plain(formatDate(paidAt, "long", { locale: "ko", timeZone: "Asia/Seoul" }))).toBe("2026년 12월 23일");
    expect(plain(formatDate(paidAt, "long", { locale: "ko", timeZone: "UTC" }))).toBe("2026년 12월 22일");
    expect(plain(formatDateTime(paidAt, { locale: "ko", timeZone: "Asia/Seoul" }))).toBe("12월 23일 (수) 오전 1:30");
    const seoul = calendarDay(paidAt, "Asia/Seoul");
    expect([seoul.getFullYear(), seoul.getMonth(), seoul.getDate(), seoul.getHours()]).toEqual([2026, 11, 23, 0]);
  });

  it("writes ranges with a tilde in Korean, or the design system's mark", () => {
    const end = new Date(2015, 6, 20);
    expect(plain(formatRange(day, end, { locale: "ko" }))).toBe("2015. 7. 16. ~ 2015. 7. 20.");
    expect(plain(formatRange(day, end, { locale: "ko", mark: "-" }))).toBe("2015. 7. 16. - 2015. 7. 20.");
    expect(plain(formatRange(day, end, { locale: "en" }))).toBe("Jul 16 – 20, 2015");
  });
});

describe("josa", () => {
  it("picks the particle by the final consonant", () => {
    expect(josa("사과", "을/를")).toBe("사과를");
    expect(josa("귤", "을/를")).toBe("귤을");
    expect(josa("주문", "이/가")).toBe("주문이");
    expect(josa("배송", "은/는")).toBe("배송은");
    expect(josa("후기", "과/와")).toBe("후기와");
  });

  it("takes 로 after ㄹ and after no consonant, 으로 otherwise", () => {
    expect(josa("서울", "으로/로")).toBe("서울로");
    expect(josa("부산", "으로/로")).toBe("부산으로");
    expect(josa("대구", "으로/로")).toBe("대구로");
  });

  it("reads numbers and Latin letters the way they are said", () => {
    expect(josa(3, "을/를")).toBe("3을");
    expect(josa(2, "을/를")).toBe("2를");
    expect(josa("주문 1", "이/가")).toBe("주문 1이");
    expect(josa("URL", "을/를")).toBe("URL을");
    expect(josa("API", "을/를")).toBe("API를");
    expect(josa("(배송)", "이/가")).toBe("(배송)이");
  });

  it("fits names of products written in Latin letters", () => {
    expect(["Slack", "Notion", "Excel", "Chrome", "Google", "Figma", "Docker"].map((name) => josa(name, "을/를"))).toEqual([
      "Slack을", "Notion을", "Excel을", "Chrome을", "Google을", "Figma를", "Docker를",
    ]);
  });
});
