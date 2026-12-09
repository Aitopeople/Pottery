import type { SelectOption } from "@/components/ui/select";
import { formatDate, formatRange } from "@/lib/format";
import { sample } from "@/lib/sample";
import { DashboardComparisonPage, type ComparisonData, type ComparisonSource, type PeriodOption } from "./page";
import type { ComparisonFilterValues } from "./parts/ComparisonFilters";

// Sample figures for a clothing and lifestyle store that sells through its own site, an app and, from
// December 1, open marketplaces. "Today" is December 9, 2026. Each side's totals are the sum of its
// categories, so the totals, the chart and the table agree.

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

const periods = (): PeriodOption[] => [
  {
    value: "this-month",
    label: sample({ en: "This month", ko: "이번 달" }),
    description: sample({ en: `December to date, through ${formatDate(day(2026, 12, 9), "short")}`, ko: `12월 누적 (${formatDate(day(2026, 12, 9), "short")}까지)` }),
  },
  { value: "last-month", label: sample({ en: "Last month", ko: "지난달" }), description: formatRange(day(2026, 11, 1), day(2026, 11, 30)) },
  { value: "last-90-days", label: sample({ en: "Last 90 days", ko: "최근 90일" }), description: formatRange(day(2026, 9, 11), day(2026, 12, 9)) },
];

const sides = (): SelectOption[] => [
  { value: "store", label: sample({ en: "Online store", ko: "온라인 스토어" }) },
  { value: "app", label: sample({ en: "Mobile app", ko: "모바일 앱" }) },
  { value: "marketplace", label: sample({ en: "Marketplaces", ko: "오픈마켓" }) },
];

/** Days each side sold in each period: marketplaces only opened on December 1. */
const DAYS: Record<string, Record<string, number>> = {
  "this-month": { store: 9, app: 9, marketplace: 9 },
  "last-month": { store: 30, app: 30, marketplace: 0 },
  "last-90-days": { store: 90, app: 90, marketplace: 9 },
};

const CATEGORIES = [
  { en: "Tops", ko: "상의" },
  { en: "Outerwear", ko: "아우터" },
  { en: "Bottoms", ko: "하의" },
  { en: "Shoes", ko: "신발" },
  { en: "Kitchen, dining and everyday living accessories", ko: "주방·다이닝 소품과 생활잡화" },
  { en: "Pet supplies", ko: "반려동물 용품" },
];

/** Per side: revenue on an average day, average order, and how its revenue splits over the categories. */
const SIDES: Record<string, { daily: number; order: number; shares: number[] }> = {
  store: { daily: 3_140_000, order: 58_400, shares: [0.25, 0.29, 0.18, 0.15, 0.09, 0.04] },
  app: { daily: 2_270_000, order: 46_900, shares: [0.33, 0.17, 0.19, 0.1, 0.13, 0.08] },
  marketplace: { daily: 640_000, order: 39_200, shares: [0.21, 0.12, 0.14, 0.26, 0.2, 0.07] },
};

const round = (n: number, to: number) => Math.round(n / to) * to;

/** Splits a total by shares so the parts add up to it exactly. */
function split(total: number, shares: number[], to: number): number[] {
  const parts = shares.map((s) => round(total * s, to));
  parts[0] += total - parts.reduce((s, p) => s + p, 0);
  return parts;
}

function side(period: string, key: string, scale: number) {
  const { daily, order, shares } = SIDES[key];
  const revenue = round(daily * DAYS[period][key] * (1 + key.length / 50) * scale, 1000);
  const orders = Math.round(revenue / order);
  return { revenue, orders, byCategory: split(revenue, shares, 1000), ordersByCategory: split(orders, shares, 1) };
}

function build({ period, a, b }: ComparisonFilterValues, scale = 1): ComparisonData {
  const sa = side(period, a, scale);
  const sb = side(period, b, scale);
  return {
    a: { revenue: sa.revenue, orders: sa.orders },
    b: { revenue: sb.revenue, orders: sb.orders },
    groups: CATEGORIES.map((c, i) => ({
      name: sample({ en: c.en, ko: c.ko }),
      a: { revenue: sa.byCategory[i], orders: sa.ordersByCategory[i] },
      b: { revenue: sb.byCategory[i], orders: sb.ordersByCategory[i] },
    })),
  };
}

const answersNow: ComparisonSource = (filters) => build(filters);
/** Never answers: the page stays in its loading state. */
const neverAnswers: ComparisonSource = () => new Promise<ComparisonData>(() => undefined);
/** Answers the first time, then never again: the state right after a filter changes. */
const slowAfterFirst = (): ComparisonSource => {
  let calls = 0;
  return (filters) => (calls++ === 0 ? build(filters) : new Promise<ComparisonData>(() => undefined));
};
/** Fails every time. */
const fails: ComparisonSource = () => Promise.reject(new Error("The sales service timed out"));
/** Fails the first time and answers when the person tries again. */
const failsOnce = (): ComparisonSource => {
  let calls = 0;
  return (filters) => (calls++ === 0 ? Promise.reject(new Error("The sales service timed out")) : build(filters));
};

const comparedWith = () => sample({ en: "Compared with", ko: "비교할 채널" });
const gapTable = () => sample({ en: "Revenue gap by category", ko: "카테고리별 매출 차이" });

export default {
  title: "Templates/Dashboard comparison",
  component: DashboardComparisonPage,
};

/** The online store against the app, December so far: totals, both sides in one chart, then the gaps. */
export const Default = {
  render: () => <DashboardComparisonPage source={answersNow} periods={periods()} sides={sides()} />,
};

/** The figures are on their way: every section holds its place. */
export const Loading = {
  render: () => <DashboardComparisonPage source={neverAnswers} periods={periods()} sides={sides()} />,
};

/** Picking another side in the filters row redraws every section against it. */
export const SideChanged = {
  render: () => <DashboardComparisonPage source={answersNow} periods={periods()} sides={sides()} />,
  flow: () => [
    { select: { label: comparedWith(), option: sample({ en: "Marketplaces", ko: "오픈마켓" }) } },
    { waitFor: { role: "table", name: gapTable() } },
  ],
};

/** Right after a filter changes, while the new figures load. */
export const ChangePending = {
  render: () => <DashboardComparisonPage source={slowAfterFirst()} periods={periods()} sides={sides()} />,
  flow: () => [
    { select: { label: sample({ en: "Period", ko: "기간" }), option: sample({ en: "Last 90 days", ko: "최근 90일" }) } },
    { waitFor: { role: "status", name: sample({ en: "Loading the figures…", ko: "숫자를 불러오고 있어요…" }) } },
  ],
};

/** The chart's own switch changes only the chart: orders instead of revenue. */
export const ChartShowsOrders = {
  render: () => <DashboardComparisonPage source={answersNow} periods={periods()} sides={sides()} />,
  flow: () => [{ click: { role: "button", name: sample({ en: "Orders", ko: "주문 수" }) } }],
};

/** Loading failed: what happened and a way to try again, with the filters still there. */
export const LoadFailed = {
  render: () => <DashboardComparisonPage source={fails} periods={periods()} sides={sides()} />,
};

/** Trying again after a failure loads the figures. */
export const RetryAfterFailure = {
  render: () => <DashboardComparisonPage source={failsOnce()} periods={periods()} sides={sides()} />,
  flow: () => [
    { click: { role: "button", name: sample({ en: "Try again", ko: "다시 시도" }) } },
    { waitFor: { role: "table", name: gapTable() } },
  ],
};

/** One side sold nothing in the period (marketplaces in November), so there is nothing to compare with. */
export const OneSideEmpty = {
  render: () => <DashboardComparisonPage source={answersNow} periods={periods()} sides={sides()} initialFilters={{ period: "last-month", a: "store", b: "marketplace" }} />,
};

/** A much bigger store over 90 days: totals in the billions of won. */
export const BigNumbers = {
  render: () => <DashboardComparisonPage source={(filters) => build(filters, 4.4)} periods={periods()} sides={sides()} initialFilters={{ period: "last-90-days", a: "store", b: "app" }} />,
};
