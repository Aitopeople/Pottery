import type { SelectOption } from "@/components/ui/select";
import { formatDate, formatRange } from "@/lib/format";
import { sample } from "@/lib/sample";
import { DashboardOverviewPage, type OverviewData, type OverviewSource, type PeriodOption } from "./page";
import type { OverviewFilterValues } from "./parts/OverviewFilters";

// Sample figures for a clothing and lifestyle store selling through its own site, an app and, from
// December 1, open marketplaces. "Today" is December 9, 2026; every number is derived from the daily
// figures, so the headline numbers, the chart and the table agree with each other.

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const range = (start: Date, count: number) => Array.from({ length: count }, (_, i) => new Date(start.getTime() + i * 86_400_000));
const MARKETPLACE_START = day(2026, 12, 1).getTime();

const periods = (): PeriodOption[] => [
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
];

const channels = (): SelectOption[] => [
  { value: "all", label: sample({ en: "All channels", ko: "전체 채널" }) },
  { value: "store", label: sample({ en: "Online store", ko: "온라인 스토어" }) },
  { value: "app", label: sample({ en: "Mobile app", ko: "모바일 앱" }) },
  { value: "marketplace", label: sample({ en: "Marketplaces", ko: "오픈마켓" }) },
];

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

function build({ period, channel }: OverviewFilterValues, scale = 1): OverviewData {
  const span = SPANS[period];
  const chans: Channel[] = channel === "all" ? ["store", "app", "marketplace"] : [channel as Channel];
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
    categories: CATEGORIES.map((c, i) => ({
      name: sample({ en: c.en, ko: c.ko }),
      revenue: revenues[i],
      orders: orders[i],
      previousRevenue: compares ? (c.before ? before[i] : null) : undefined,
    })),
  };
}

const answersNow: OverviewSource = (filters) => build(filters);
/** Never answers: the page stays in its loading state. */
const neverAnswers: OverviewSource = () => new Promise<OverviewData>(() => undefined);
/** Answers the first time, then never again: the state right after a filter changes. */
const slowAfterFirst = (): OverviewSource => {
  let calls = 0;
  return (filters) => (calls++ === 0 ? build(filters) : new Promise<OverviewData>(() => undefined));
};
/** Fails every time. */
const fails: OverviewSource = () => Promise.reject(new Error("The sales service timed out"));
/** Fails the first time and answers when the person tries again. */
const failsOnce = (): OverviewSource => {
  let calls = 0;
  return (filters) => (calls++ === 0 ? Promise.reject(new Error("The sales service timed out")) : build(filters));
};

export default {
  title: "Templates/Dashboard overview",
  component: DashboardOverviewPage,
};

/** December so far, every channel: the answer, the trend and the breakdown, each compared with November. */
export const Default = {
  render: () => <DashboardOverviewPage source={answersNow} periods={periods()} channels={channels()} />,
};

/** The figures are on their way: every section holds its place. */
export const Loading = {
  render: () => <DashboardOverviewPage source={neverAnswers} periods={periods()} channels={channels()} />,
};

/** Picking another period in the filters row changes every section: November, against October. */
export const PeriodChanged = {
  render: () => <DashboardOverviewPage source={answersNow} periods={periods()} channels={channels()} />,
  flow: () => [
    { select: { label: sample({ en: "Period", ko: "기간" }), option: sample({ en: "Last month", ko: "지난달" }) } },
    { waitFor: { role: "table", name: sample({ en: "Revenue by category", ko: "카테고리별 매출" }) } },
  ],
};

/** Right after a filter changes, while the new figures load. */
export const PeriodChangePending = {
  render: () => <DashboardOverviewPage source={slowAfterFirst()} periods={periods()} channels={channels()} />,
  flow: () => [
    { select: { label: sample({ en: "Period", ko: "기간" }), option: sample({ en: "Last 90 days", ko: "최근 90일" }) } },
    { waitFor: { role: "status", name: sample({ en: "Loading the figures…", ko: "숫자를 불러오고 있어요…" }) } },
  ],
};

/** The chart's own switch changes only the chart: orders by day instead of revenue. */
export const ChartShowsOrders = {
  render: () => <DashboardOverviewPage source={answersNow} periods={periods()} channels={channels()} />,
  flow: () => [{ click: { role: "button", name: sample({ en: "Orders", ko: "주문 수" }) } }],
};

/** Loading failed: what happened and a way to try again, with the filters still there. */
export const LoadFailed = {
  render: () => <DashboardOverviewPage source={fails} periods={periods()} channels={channels()} />,
};

/** Trying again after a failure loads the figures. */
export const RetryAfterFailure = {
  render: () => <DashboardOverviewPage source={failsOnce()} periods={periods()} channels={channels()} />,
  flow: () => [
    { click: { role: "button", name: sample({ en: "Try again", ko: "다시 시도" }) } },
    { waitFor: { role: "table", name: sample({ en: "Revenue by category", ko: "카테고리별 매출" }) } },
  ],
};

/** A channel with no orders in the period: the headline numbers say so, and the page offers every channel. */
export const NoOrders = {
  render: () => <DashboardOverviewPage source={answersNow} periods={periods()} channels={channels()} initialFilters={{ period: "last-month", channel: "marketplace" }} />,
};

/** Marketplaces opened this month, so there is no period before to compare with: no changes are shown. */
export const NothingToCompare = {
  render: () => <DashboardOverviewPage source={answersNow} periods={periods()} channels={channels()} initialFilters={{ period: "this-month", channel: "marketplace" }} />,
};

/** A much bigger store over 90 days: revenue in the billions of won. */
export const BigNumbers = {
  render: () => <DashboardOverviewPage source={(filters) => build(filters, 2.3)} periods={periods()} channels={channels()} initialFilters={{ period: "last-90-days", channel: "all" }} />,
};
