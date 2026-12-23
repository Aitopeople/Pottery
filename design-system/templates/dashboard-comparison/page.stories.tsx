import { createFormat } from "@/lib/format";
import { contentIn, sampleFigures, samples } from "./content";
import { DashboardComparisonPage, type ComparisonData, type ComparisonSource } from "./page";

const f = createFormat();
const content = contentIn(f);

const answersNow: ComparisonSource = (filters) => sampleFigures(f, filters);
/** Never answers: the page stays in its loading state. */
const neverAnswers: ComparisonSource = () => new Promise<ComparisonData>(() => undefined);
/** Answers the first time, then never again: the state right after a filter changes. */
const slowAfterFirst = (): ComparisonSource => {
  let calls = 0;
  return (filters) => (calls++ === 0 ? sampleFigures(f, filters) : new Promise<ComparisonData>(() => undefined));
};
/** Fails every time. */
const fails: ComparisonSource = () => Promise.reject(new Error("The service timed out"));
/** Fails the first time and answers when the person tries again. */
const failsOnce = (): ComparisonSource => {
  let calls = 0;
  return (filters) => (calls++ === 0 ? Promise.reject(new Error("The service timed out")) : sampleFigures(f, filters));
};

// The flows name what they pick and wait for from content, so they still work when content.ts is rewritten.
const gapTable = content.gaps?.title ?? "";

export default {
  title: "Templates/Dashboard comparison",
  component: DashboardComparisonPage,
};

/** The first two sides over the first period: totals, both sides in one chart, then the gaps. */
export const Default = {
  tags: ["reflow"],
  render: () => <DashboardComparisonPage source={answersNow} content={content} />,
};

export const MeasureChanged = content.measures[1] && content.gaps ? {
  ...Default,
  flow: () => [
    { click: { role: "button", name: content.measures[1].label } },
    { waitFor: { role: "table", name: content.measures[1].title } },
  ],
} : {};

/** The figures are on their way: every section holds its place. */
export const Loading = {
  render: () => <DashboardComparisonPage source={neverAnswers} content={content} />,
};

/** Picking another side in the filters row redraws every section against it. */
export const SideChanged = {
  render: () => <DashboardComparisonPage source={answersNow} content={content} />,
  flow: () => [
    { select: { label: content.sides.labelB, option: content.sides.options[2].label } },
    { waitFor: { role: "table", name: gapTable } },
  ],
};

/** Right after a filter changes, while the new figures load. */
export const ChangePending = {
  render: () => <DashboardComparisonPage source={slowAfterFirst()} content={content} />,
  flow: () => [
    { select: { label: f.text({ en: "Period", ko: "기간" }), option: content.periods[2].label } },
    { waitFor: { role: "status", name: f.text({ en: "Loading the figures…", ko: "숫자를 불러오고 있어요…" }) } },
  ],
};

/** The chart's own switch changes only the chart: the second measure instead of the first. */
export const ChartShowsTasks = {
  render: () => <DashboardComparisonPage source={answersNow} content={content} />,
  flow: () => [{ click: { role: "button", name: content.measures[1].label } }],
};

/** Loading failed: what happened and a way to try again, with the filters still there. */
export const LoadFailed = {
  render: () => <DashboardComparisonPage source={fails} content={content} />,
};

/** Trying again after a failure loads the figures. */
export const RetryAfterFailure = {
  render: () => <DashboardComparisonPage source={failsOnce()} content={content} />,
  flow: () => [
    { click: { role: "button", name: f.text({ en: "Try again", ko: "다시 시도" }) } },
    { waitFor: { role: "table", name: gapTable } },
  ],
};

/** One side has nothing in the period, so there is nothing to compare with. */
export const OneSideEmpty = {
  render: () => <DashboardComparisonPage source={answersNow} content={content} initialFilters={samples.oneSideEmpty} />,
};

/** A much bigger business over a long period: totals in the billions. */
export const BigNumbers = {
  render: () => (
    <DashboardComparisonPage source={(filters) => sampleFigures(f, filters, samples.bigNumbers.scale)} content={content} initialFilters={samples.bigNumbers.filters} />
  ),
};
