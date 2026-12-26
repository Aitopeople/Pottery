import type { Format } from "@/lib/format";
import type { DashboardContent, DashboardData, DashboardFilters } from "./parts/types";

// Campaign signups and spend by acquisition channel. Video campaigns began on December 1.
// Sample dates end on December 9, 2026. Replace these labels and figures with the product's own data.

/** The headline measures. */
export type Kpi = "spend" | "signups" | "costPerSignup" | "conversion" | "unsubscribeRate";
/** The measures charted day by day and broken down by category. */
export type Series = "spend" | "signups";

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const range = (start: Date, count: number) => Array.from({ length: count }, (_, i) => new Date(start.getTime() + i * 86_400_000));

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): DashboardContent<Kpi, Series> => ({
  title: f.text({ en: "Campaign performance", ko: "캠페인 성과" }),
  loadError: f.text({ en: "Couldn't load campaign data", ko: "캠페인 데이터를 불러오지 못했어요" }),
  periods: [
    {
      value: "this-month",
      label: f.text({ en: "This month", ko: "이번 달" }),
      description: f.text({ en: `December to date, through ${f.day(day(2026, 12, 9), "short")}`, ko: `12월 누적 (${f.day(day(2026, 12, 9), "short")}까지)` }),
      compareLabel: f.text({ en: "vs the same days in November", ko: "11월 같은 기간 대비" }),
    },
    {
      value: "last-month",
      label: f.text({ en: "Last month", ko: "지난달" }),
      description: f.days(day(2026, 11, 1), day(2026, 11, 30)),
      compareLabel: f.text({ en: "vs October", ko: "10월 대비" }),
    },
    {
      value: "last-90-days",
      label: f.text({ en: "Last 90 days", ko: "최근 90일" }),
      description: f.days(day(2026, 9, 11), day(2026, 12, 9)),
      compareLabel: f.text({ en: "vs the 90 days before", ko: "직전 90일 대비" }),
    },
  ],
  segment: {
    label: f.text({ en: "Acquisition channel", ko: "유입 채널" }),
    options: [
      { value: "all", label: f.text({ en: "All channels", ko: "전체 채널" }) },
      { value: "search", label: f.text({ en: "Search", ko: "검색" }) },
      { value: "social", label: f.text({ en: "Social media", ko: "소셜 미디어" }) },
      { value: "video", label: f.text({ en: "Video", ko: "동영상" }) },
    ],
  },
  kpis: [
    { key: "spend", label: f.text({ en: "Spend", ko: "지출" }), format: "currency" },
    { key: "signups", label: f.text({ en: "Signups", ko: "가입 수" }), format: "number" },
    { key: "costPerSignup", label: f.text({ en: "Cost per signup", ko: "가입당 비용" }), format: "currency", goodWhen: "down" },
    {
      key: "conversion",
      label: f.text({ en: "Signup rate", ko: "가입 전환율" }),
      format: "percent",
      hint: f.text({ en: "Visits that led to a signup", ko: "방문 후 가입한 비율" }),
    },
    {
      key: "unsubscribeRate",
      label: f.text({ en: "Unsubscribe rate", ko: "수신 거부율" }),
      format: "percent",
      goodWhen: "down",
      hint: f.text({ en: "New members who opted out of email", ko: "신규 가입자 중 이메일을 수신 거부한 비율" }),
    },
  ],
  series: [
    { key: "spend", label: f.text({ en: "Spend", ko: "지출" }), title: f.text({ en: "Spend by day", ko: "일별 지출" }), format: { kind: "currency" } },
    {
      key: "signups",
      label: f.text({ en: "Signups", ko: "가입 수" }),
      title: f.text({ en: "Signups by day", ko: "일별 가입 수" }),
      format: { kind: "count", words: { en: { one: "signup", other: "signups" }, ko: { noun: "가입", counter: "건" } } },
    },
  ],
  breakdown: {
    title: f.text({ en: "Spend by campaign", ko: "캠페인별 지출" }),
    description: f.text({ en: "Highest spend first", ko: "지출이 큰 순서" }),
    group: f.text({ en: "Campaign", ko: "캠페인" }),
    change: f.text({ en: "Change in spend", ko: "지출 변화" }),
    isNew: f.text({ en: "New this period", ko: "신규 캠페인" }),
    placeholderRows: 6,
  },
  empty: {
    when: "signups",
    title: f.text({ en: "No signups in this period", ko: "이 기간에는 가입한 사람이 없어요" }),
    description: f.text({ en: "Choose a longer period to see earlier signups.", ko: "기간을 넓혀 이전 가입 내역을 확인해 보세요." }),
    segmentDescription: f.text({ en: "Look at every channel, or pick another period.", ko: "전체 채널을 보거나 다른 기간을 골라 보세요." }),
    showAll: f.text({ en: "Show every channel", ko: "전체 채널 보기" }),
  },
});

// Sample figures. Every number is derived from the daily figures, so the headline numbers, the chart and
// the table agree with each other.

const VIDEO_START = day(2026, 12, 1).getTime();

/** Each period's days and the days it is compared with. */
const SPANS: Record<string, { days: Date[]; before: Date[] }> = {
  "this-month": { days: range(day(2026, 12, 1), 9), before: range(day(2026, 11, 1), 9) },
  "last-month": { days: range(day(2026, 11, 1), 30), before: range(day(2026, 10, 1), 31) },
  "last-90-days": { days: range(day(2026, 9, 11), 90), before: range(day(2026, 6, 13), 90) },
};

/** Per channel: spend on an average day, cost per signup, conversion and unsubscribe rate (percentage points). */
const CHANNELS = {
  search: { daily: 3_140_000, cost: 58_400, conversion: 2.8, unsubscribes: 2.1 },
  social: { daily: 2_270_000, cost: 46_900, conversion: 3.6, unsubscribes: 1.6 },
  video: { daily: 640_000, cost: 39_200, conversion: 1.9, unsubscribes: 3.4 },
} as const;
type Channel = keyof typeof CHANNELS;

const CATEGORIES = [
  { en: "Getting started", ko: "시작 가이드", share: 0.27, before: 0.29 },
  { en: "Weekly newsletter", ko: "주간 뉴스레터", share: 0.24, before: 0.18 },
  { en: "Open classes", ko: "공개 강의", share: 0.17, before: 0.2 },
  { en: "Free trial", ko: "무료 체험", share: 0.14, before: 0.16 },
  { en: "Community events and workshops", ko: "커뮤니티 행사와 워크숍", share: 0.12, before: 0.17 },
  { en: "Winter launch", ko: "겨울 신제품 발표", share: 0.06, before: 0 },
];

/** A steady, repeatable wiggle so the days differ without random numbers. */
const wiggle = (i: number, seed: number) => 1 + 0.17 * Math.sin(i * 1.7 + seed) + 0.09 * Math.sin(i * 0.45 + seed * 2);
const round = (n: number, to: number) => Math.round(n / to) * to;

function totals(dates: Date[], chans: Channel[], seed: number, scale: number) {
  const daily = dates.map((date, i) => {
    let spend = 0;
    let signups = 0;
    for (const c of chans) {
      if (c === "video" && date.getTime() < VIDEO_START) continue;
      const r = round(CHANNELS[c].daily * wiggle(i, seed + c.length) * scale, 100);
      spend += r;
      signups += Math.round(r / CHANNELS[c].cost);
    }
    return { date, spend, signups };
  });
  const spend = daily.reduce((s, d) => s + d.spend, 0);
  const signups = daily.reduce((s, d) => s + d.signups, 0);
  const live = chans.filter((c) => c !== "video" || dates.some((d) => d.getTime() >= VIDEO_START));
  const weigh = (key: "conversion" | "unsubscribes") => (live.length ? Math.round((live.reduce((s, c) => s + CHANNELS[c][key], 0) / live.length) * (1 + seed / 40) * 10) / 10 : null);
  return { daily, spend, signups, conversion: weigh("conversion"), unsubscribes: weigh("unsubscribes") };
}

/** Splits a total by shares so the parts add up to it exactly. */
function split(total: number, shares: number[], to: number): number[] {
  const parts = shares.map((s) => round(total * s, to));
  parts[0] += total - parts.reduce((s, p) => s + p, 0);
  return parts;
}

/** The sample figures for one choice of filters, with their names in the reader's language; `scale` makes a larger campaign. */
export function sampleFigures(f: Format, { period, segment }: DashboardFilters, scale = 1): DashboardData<Kpi, Series> {
  const span = SPANS[period];
  const chans: Channel[] = segment === "all" ? ["search", "social", "video"] : [segment as Channel];
  const now = totals(span.days, chans, 1, scale);
  const then = totals(span.before, chans, -2, scale * 0.93);
  const compares = then.spend > 0;
  const measure = (value: number | null, previous: number | null) => ({ value, previous: compares ? previous : undefined });
  const average = (t: typeof now) => (t.signups ? Math.round(t.spend / t.signups) : null);
  const spending = split(now.spend, CATEGORIES.map((c) => c.share), 1000);
  const signups = split(now.signups, CATEGORIES.map((c) => c.share), 1);
  const before = split(then.spend, CATEGORIES.map((c) => c.before), 1000);
  return {
    kpis: {
      spend: measure(now.spend, then.spend),
      signups: measure(now.signups, then.signups),
      costPerSignup: measure(average(now), average(then)),
      conversion: measure(now.signups ? now.conversion : null, then.conversion),
      unsubscribeRate: measure(now.signups ? now.unsubscribes : null, then.unsubscribes),
    },
    daily: now.daily,
    breakdown: CATEGORIES.map((c, i) => ({
      name: f.text({ en: c.en, ko: c.ko }),
      values: { spend: spending[i], signups: signups[i] },
      previous: compares ? (c.before ? before[i] : null) : undefined,
    })),
  };
}

/** For the stories: filters that show the page's edge cases, and how much bigger the big campaign is. */
export const samples = {
  /** A channel with no signups in the period: video campaigns in November. */
  noData: { period: "last-month", segment: "video" },
  /** No period before to compare with: video campaigns started this month. */
  nothingToCompare: { period: "this-month", segment: "video" },
  /** A much larger campaign over 90 days: spend in the billions of won. */
  bigNumbers: { filters: { period: "last-90-days", segment: "all" }, scale: 2.3 },
} satisfies Record<string, DashboardFilters | { filters: DashboardFilters; scale: number }>;
