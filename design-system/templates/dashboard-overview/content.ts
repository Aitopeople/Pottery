import { formatDate, formatRange } from "@/lib/format";
import { sample } from "@/lib/sample";
import type { DashboardContent, DashboardData, DashboardFilters } from "./parts/types";

/*
 * The example domain: the sales of a clothing and lifestyle store that sells through its own site, an app
 * and, from December 1, open marketplaces. "Today" is December 9, 2026. This is the only file that knows
 * it. To make the page yours, rewrite this file with your own measures: the title, the periods, the one
 * segment people filter by, the headline numbers, the measures charted over time and the breakdown. A value
 * the brief does not give is asked about or marked as an assumption, never copied from here.
 */

/** The headline measures. */
export type Kpi = "revenue" | "orders" | "averageOrder" | "conversion" | "refundRate";
/** The measures charted day by day and broken down by category. */
export type Series = "revenue" | "orders";

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const range = (start: Date, count: number) => Array.from({ length: count }, (_, i) => new Date(start.getTime() + i * 86_400_000));

export const content: DashboardContent<Kpi, Series> = {
  title: sample({ en: "Store sales", ko: "스토어 매출" }),
  loadError: sample({ en: "Couldn't load the sales figures", ko: "매출 숫자를 불러오지 못했어요" }),
  periods: [
    {
      value: "this-month",
      label: sample({ en: "This month", ko: "이번 달" }),
      description: sample({ en: `December to date, through ${formatDate(day(2026, 12, 9), "short")}`, ko: `12월 누적 (${formatDate(day(2026, 12, 9), "short")}까지)` }),
      compareLabel: sample({ en: "vs the same days in November", ko: "11월 같은 기간 대비" }),
    },
    {
      value: "last-month",
      label: sample({ en: "Last month", ko: "지난달" }),
      description: formatRange(day(2026, 11, 1), day(2026, 11, 30)),
      compareLabel: sample({ en: "vs October", ko: "10월 대비" }),
    },
    {
      value: "last-90-days",
      label: sample({ en: "Last 90 days", ko: "최근 90일" }),
      description: formatRange(day(2026, 9, 11), day(2026, 12, 9)),
      compareLabel: sample({ en: "vs the 90 days before", ko: "직전 90일 대비" }),
    },
  ],
  segment: {
    label: sample({ en: "Sales channel", ko: "판매 채널" }),
    options: [
      { value: "all", label: sample({ en: "All channels", ko: "전체 채널" }) },
      { value: "store", label: sample({ en: "Online store", ko: "온라인 스토어" }) },
      { value: "app", label: sample({ en: "Mobile app", ko: "모바일 앱" }) },
      { value: "marketplace", label: sample({ en: "Marketplaces", ko: "오픈마켓" }) },
    ],
  },
  kpis: [
    { key: "revenue", label: sample({ en: "Revenue", ko: "매출" }), format: "currency" },
    { key: "orders", label: sample({ en: "Orders", ko: "주문 수" }), format: "number" },
    { key: "averageOrder", label: sample({ en: "Average order", ko: "평균 주문 금액" }), format: "currency" },
    {
      key: "conversion",
      label: sample({ en: "Conversion rate", ko: "구매 전환율" }),
      format: "percent",
      hint: sample({ en: "Of visits that ended in an order", ko: "방문 중 주문까지 간 비율" }),
    },
    {
      key: "refundRate",
      label: sample({ en: "Refund rate", ko: "환불률" }),
      format: "percent",
      goodWhen: "down",
      hint: sample({ en: "Of paid orders", ko: "결제한 주문 중" }),
    },
  ],
  series: [
    { key: "revenue", label: sample({ en: "Revenue", ko: "매출" }), title: sample({ en: "Revenue by day", ko: "일별 매출" }), format: { kind: "currency" } },
    {
      key: "orders",
      label: sample({ en: "Orders", ko: "주문 수" }),
      title: sample({ en: "Orders by day", ko: "일별 주문 수" }),
      format: { kind: "count", words: { en: { one: "order", other: "orders" }, ko: { noun: "주문", counter: "건" } } },
    },
  ],
  breakdown: {
    title: sample({ en: "Revenue by category", ko: "카테고리별 매출" }),
    description: sample({ en: "Highest revenue first", ko: "매출이 많은 순서" }),
    group: sample({ en: "Category", ko: "카테고리" }),
    change: sample({ en: "Change in revenue", ko: "매출 변화" }),
    isNew: sample({ en: "New this period", ko: "이번 기간 첫 매출" }),
    placeholderRows: 6,
  },
  empty: {
    when: "orders",
    title: sample({ en: "No orders in this period", ko: "이 기간에는 주문이 없어요" }),
    description: sample({ en: "Orders show here as they come in. Pick a longer period to see earlier ones.", ko: "주문이 들어오면 여기에 보여요. 지난 주문은 기간을 넓혀서 볼 수 있어요." }),
    segmentDescription: sample({ en: "Look at every channel, or pick another period.", ko: "전체 채널을 보거나 다른 기간을 골라 보세요." }),
    showAll: sample({ en: "Show every channel", ko: "전체 채널 보기" }),
  },
};

// Sample figures. Every number is derived from the daily figures, so the headline numbers, the chart and
// the table agree with each other.

const MARKETPLACE_START = day(2026, 12, 1).getTime();

/** Each period's days and the days it is compared with. */
const SPANS: Record<string, { days: Date[]; before: Date[] }> = {
  "this-month": { days: range(day(2026, 12, 1), 9), before: range(day(2026, 11, 1), 9) },
  "last-month": { days: range(day(2026, 11, 1), 30), before: range(day(2026, 10, 1), 31) },
  "last-90-days": { days: range(day(2026, 9, 11), 90), before: range(day(2026, 6, 13), 90) },
};

/** Per channel: revenue on an average day, average order, conversion and refund rate (percentage points). */
const CHANNELS = {
  store: { daily: 3_140_000, order: 58_400, conversion: 2.8, refunds: 2.1 },
  app: { daily: 2_270_000, order: 46_900, conversion: 3.6, refunds: 1.6 },
  marketplace: { daily: 640_000, order: 39_200, conversion: 1.9, refunds: 3.4 },
} as const;
type Channel = keyof typeof CHANNELS;

const CATEGORIES = [
  { en: "Tops", ko: "상의", share: 0.27, before: 0.29 },
  { en: "Outerwear", ko: "아우터", share: 0.24, before: 0.18 },
  { en: "Bottoms", ko: "하의", share: 0.17, before: 0.2 },
  { en: "Shoes", ko: "신발", share: 0.14, before: 0.16 },
  { en: "Kitchen, dining and everyday living accessories", ko: "주방·다이닝 소품과 생활잡화", share: 0.12, before: 0.17 },
  { en: "Pet supplies", ko: "반려동물 용품", share: 0.06, before: 0 },
];

/** A steady, repeatable wiggle so the days differ without random numbers. */
const wiggle = (i: number, seed: number) => 1 + 0.17 * Math.sin(i * 1.7 + seed) + 0.09 * Math.sin(i * 0.45 + seed * 2);
const round = (n: number, to: number) => Math.round(n / to) * to;

function totals(dates: Date[], chans: Channel[], seed: number, scale: number) {
  const daily = dates.map((date, i) => {
    let revenue = 0;
    let orders = 0;
    for (const c of chans) {
      if (c === "marketplace" && date.getTime() < MARKETPLACE_START) continue;
      const r = round(CHANNELS[c].daily * wiggle(i, seed + c.length) * scale, 100);
      revenue += r;
      orders += Math.round(r / CHANNELS[c].order);
    }
    return { date, revenue, orders };
  });
  const revenue = daily.reduce((s, d) => s + d.revenue, 0);
  const orders = daily.reduce((s, d) => s + d.orders, 0);
  const live = chans.filter((c) => c !== "marketplace" || dates.some((d) => d.getTime() >= MARKETPLACE_START));
  const weigh = (key: "conversion" | "refunds") => (live.length ? Math.round((live.reduce((s, c) => s + CHANNELS[c][key], 0) / live.length) * (1 + seed / 40) * 10) / 10 : null);
  return { daily, revenue, orders, conversion: weigh("conversion"), refunds: weigh("refunds") };
}

/** Splits a total by shares so the parts add up to it exactly. */
function split(total: number, shares: number[], to: number): number[] {
  const parts = shares.map((s) => round(total * s, to));
  parts[0] += total - parts.reduce((s, p) => s + p, 0);
  return parts;
}

/** The sample figures for one choice of filters; `scale` makes a bigger store. */
export function sampleFigures({ period, segment }: DashboardFilters, scale = 1): DashboardData<Kpi, Series> {
  const span = SPANS[period];
  const chans: Channel[] = segment === "all" ? ["store", "app", "marketplace"] : [segment as Channel];
  const now = totals(span.days, chans, 1, scale);
  const then = totals(span.before, chans, -2, scale * 0.93);
  const compares = then.revenue > 0;
  const measure = (value: number | null, previous: number | null) => ({ value, previous: compares ? previous : undefined });
  const average = (t: typeof now) => (t.orders ? Math.round(t.revenue / t.orders) : null);
  const revenues = split(now.revenue, CATEGORIES.map((c) => c.share), 1000);
  const orders = split(now.orders, CATEGORIES.map((c) => c.share), 1);
  const before = split(then.revenue, CATEGORIES.map((c) => c.before), 1000);
  return {
    kpis: {
      revenue: measure(now.revenue, then.revenue),
      orders: measure(now.orders, then.orders),
      averageOrder: measure(average(now), average(then)),
      conversion: measure(now.orders ? now.conversion : null, then.conversion),
      refundRate: measure(now.orders ? now.refunds : null, then.refunds),
    },
    daily: now.daily,
    breakdown: CATEGORIES.map((c, i) => ({
      name: sample({ en: c.en, ko: c.ko }),
      values: { revenue: revenues[i], orders: orders[i] },
      previous: compares ? (c.before ? before[i] : null) : undefined,
    })),
  };
}

/** For the stories: filters that show the page's edge cases, and how much bigger the big store is. */
export const samples = {
  /** A channel with no orders in the period: marketplaces in November. */
  noData: { period: "last-month", segment: "marketplace" },
  /** No period before to compare with: marketplaces opened this month. */
  nothingToCompare: { period: "this-month", segment: "marketplace" },
  /** A much bigger store over 90 days: revenue in the billions of won. */
  bigNumbers: { filters: { period: "last-90-days", segment: "all" }, scale: 2.3 },
} satisfies Record<string, DashboardFilters | { filters: DashboardFilters; scale: number }>;
