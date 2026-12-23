import type { Format } from "@/lib/format";
import type { ComparisonContent, ComparisonData, ComparisonFilterValues } from "./parts/types";

// Project costs and completed tasks by category. Work on the help center began on December 1.
// Sample dates end on December 9, 2026. Replace these labels and figures with the product's own data.

/** The measures each side has. */
export type MeasureKey = "cost" | "tasks";

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): ComparisonContent<MeasureKey> => ({
  title: f.text({ en: "Project costs", ko: "프로젝트 비용 비교" }),
  loadError: f.text({ en: "Couldn't load the figures to compare", ko: "비교할 숫자를 불러오지 못했어요" }),
  periods: [
    {
      value: "this-month",
      label: f.text({ en: "This month", ko: "이번 달" }),
      description: f.text({ en: `December to date, through ${f.day(day(2026, 12, 9), "short")}`, ko: `12월 누적 (${f.day(day(2026, 12, 9), "short")}까지)` }),
    },
    { value: "last-month", label: f.text({ en: "Last month", ko: "지난달" }), description: f.days(day(2026, 11, 1), day(2026, 11, 30)) },
    { value: "last-90-days", label: f.text({ en: "Last 90 days", ko: "최근 90일" }), description: f.days(day(2026, 9, 11), day(2026, 12, 9)) },
  ],
  sides: {
    options: [
      { value: "web", label: f.text({ en: "Website", ko: "웹사이트" }) },
      { value: "app", label: f.text({ en: "Mobile app", ko: "모바일 앱" }) },
      { value: "help", label: f.text({ en: "Help center", ko: "도움말 센터" }) },
    ],
    labelA: f.text({ en: "First project", ko: "첫 번째 프로젝트" }),
    labelB: f.text({ en: "Compared with", ko: "비교할 프로젝트" }),
  },
  measures: [
    { key: "cost", label: f.text({ en: "Cost", ko: "비용" }), title: f.text({ en: "Cost by category", ko: "카테고리별 비용" }), format: { kind: "currency" } },
    {
      key: "tasks",
      label: f.text({ en: "Tasks", ko: "작업 수" }),
      title: f.text({ en: "Tasks by category", ko: "카테고리별 작업 수" }),
      format: { kind: "count", words: { en: { one: "task", other: "tasks" }, ko: { noun: "작업", counter: "건" } } },
    },
  ],
  totals: [
    { label: (side) => f.text({ en: `Cost, ${side}`, ko: `${side} 비용` }), format: "currency", value: (t) => t.cost },
    { label: (side) => f.text({ en: `Tasks, ${side}`, ko: `${side} 작업 수` }), format: "number", value: (t) => t.tasks },
    {
      label: (side) => f.text({ en: `Cost per task, ${side}`, ko: `${side} 작업당 비용` }),
      format: "currency",
      value: (t) => (t.tasks ? Math.round(t.cost / t.tasks) : null),
    },
  ],
  gaps: {
    title: f.text({ en: "Cost gap by category", ko: "카테고리별 비용 차이" }),
    description: (a, b) => f.text({ en: `${a} minus ${b}, widest gap first`, ko: `${a} − ${b} · 차이가 큰 순서` }),
    group: f.text({ en: "Category", ko: "카테고리" }),
    placeholderRows: 6,
  },
  empty: {
    when: "tasks",
    title: (side) => f.text({ en: `${side} had no tasks in this period`, ko: `이 기간에는 ${side} 작업이 없어요` }),
    description: f.text({ en: "There is nothing to compare yet. Pick another project or a later period.", ko: "아직 비교할 숫자가 없어요. 다른 프로젝트나 다른 기간을 골라 보세요." }),
  },
});

// Sample figures. Each side's totals are the sum of its categories, so the totals, the chart and the
// table agree.

/** Active days per project. Work on the help center started on December 1. */
const DAYS: Record<string, Record<string, number>> = {
  "this-month": { web: 9, app: 9, help: 9 },
  "last-month": { web: 30, app: 30, help: 0 },
  "last-90-days": { web: 90, app: 90, help: 9 },
};

const CATEGORIES = [
  { en: "Planning", ko: "기획" },
  { en: "Design", ko: "디자인" },
  { en: "Development", ko: "개발" },
  { en: "Research", ko: "조사" },
  { en: "Testing and accessibility reviews", ko: "테스트와 접근성 검토" },
  { en: "Documentation", ko: "문서 작성" },
];

/** Per side: cost on an average day, cost per task, and how its cost splits over the categories. */
const SIDES: Record<string, { daily: number; costPerTask: number; shares: number[] }> = {
  web: { daily: 3_140_000, costPerTask: 58_400, shares: [0.25, 0.29, 0.18, 0.15, 0.09, 0.04] },
  app: { daily: 2_270_000, costPerTask: 46_900, shares: [0.33, 0.17, 0.19, 0.1, 0.13, 0.08] },
  help: { daily: 640_000, costPerTask: 39_200, shares: [0.21, 0.12, 0.14, 0.26, 0.2, 0.07] },
};

const round = (n: number, to: number) => Math.round(n / to) * to;

/** Splits a total by shares so the parts add up to it exactly. */
function split(total: number, shares: number[], to: number): number[] {
  const parts = shares.map((s) => round(total * s, to));
  parts[0] += total - parts.reduce((s, p) => s + p, 0);
  return parts;
}

function side(period: string, key: string, scale: number) {
  const { daily, costPerTask, shares } = SIDES[key];
  const cost = round(daily * DAYS[period][key] * (1 + key.length / 50) * scale, 1000);
  const tasks = Math.round(cost / costPerTask);
  return { cost, tasks, byCategory: split(cost, shares, 1000), tasksByCategory: split(tasks, shares, 1) };
}

/** The sample figures for one choice of filters, with their names in the reader's language; `scale` makes a larger project. */
export function sampleFigures(f: Format, { period, a, b }: ComparisonFilterValues, scale = 1): ComparisonData<MeasureKey> {
  const sa = side(period, a, scale);
  const sb = side(period, b, scale);
  return {
    a: { cost: sa.cost, tasks: sa.tasks },
    b: { cost: sb.cost, tasks: sb.tasks },
    groups: CATEGORIES.map((c, i) => ({
      name: f.text({ en: c.en, ko: c.ko }),
      a: { cost: sa.byCategory[i], tasks: sa.tasksByCategory[i] },
      b: { cost: sb.byCategory[i], tasks: sb.tasksByCategory[i] },
    })),
  };
}

/** For the stories: filters that show the page's edge cases, and how much bigger the big project is. */
export const samples = {
  /** The help center had no activity in November. */
  oneSideEmpty: { period: "last-month", a: "web", b: "help" },
  /** A much larger project over 90 days: totals in the billions of won. */
  bigNumbers: { filters: { period: "last-90-days", a: "web", b: "app" }, scale: 4.4 },
} satisfies Record<string, ComparisonFilterValues | { filters: ComparisonFilterValues; scale: number }>;
