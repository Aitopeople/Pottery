import { createFormat } from "@/lib/format";
import { contentIn, sampleFigures, samples } from "./content";
import { DashboardOverviewPage, type OverviewData, type OverviewSource } from "./page";

const f = createFormat();
const content = contentIn(f);

const answersNow: OverviewSource = (filters) => sampleFigures(f, filters);
/** Never answers: the page stays in its loading state. */
const neverAnswers: OverviewSource = () => new Promise<OverviewData>(() => undefined);
/** Answers the first time, then never again: the state right after a filter changes. */
const slowAfterFirst = (): OverviewSource => {
  let calls = 0;
  return (filters) => (calls++ === 0 ? sampleFigures(f, filters) : new Promise<OverviewData>(() => undefined));
};
/** Fails every time. */
const fails: OverviewSource = () => Promise.reject(new Error("The service timed out"));
/** Fails the first time and answers when the person tries again. */
const failsOnce = (): OverviewSource => {
  let calls = 0;
  return (filters) => (calls++ === 0 ? Promise.reject(new Error("The service timed out")) : sampleFigures(f, filters));
};

// The flows name what they pick and wait for from content, so they still work when content.ts is rewritten.
const period = f.text({ en: "Period", ko: "기간" });
const breakdownTable = content.breakdown?.title ?? "";

export default {
  title: "Templates/Dashboard overview",
  component: DashboardOverviewPage,
};

/** The first period and every segment: the answer, the trend and the breakdown, each compared with the period before. */
export const Default = {
  tags: ["reflow"],
  render: () => <DashboardOverviewPage source={answersNow} content={content} />,
};

/** The figures are on their way: every section holds its place. */
export const Loading = {
  render: () => <DashboardOverviewPage source={neverAnswers} content={content} />,
};

/** Picking another period in the filters row changes every section. */
export const PeriodChanged = {
  render: () => <DashboardOverviewPage source={answersNow} content={content} />,
  flow: () => [
    { select: { label: period, option: content.periods[1].label } },
    { waitFor: { role: "table", name: breakdownTable } },
  ],
};

/** Right after a filter changes, while the new figures load. */
export const PeriodChangePending = {
  render: () => <DashboardOverviewPage source={slowAfterFirst()} content={content} />,
  flow: () => [
    { select: { label: period, option: content.periods[2].label } },
    { waitFor: { role: "status", name: f.text({ en: "Loading the figures…", ko: "숫자를 불러오고 있어요…" }) } },
  ],
};

/** The chart's own switch changes only the chart: the second measure by day instead of the first. */
export const ChartShowsSignups = {
  render: () => <DashboardOverviewPage source={answersNow} content={content} />,
  flow: () => [{ click: { role: "button", name: content.series[1].label } }],
};

/** Loading failed: what happened and a way to try again, with the filters still there. */
export const LoadFailed = {
  render: () => <DashboardOverviewPage source={fails} content={content} />,
};

/** Trying again after a failure loads the figures. */
export const RetryAfterFailure = {
  render: () => <DashboardOverviewPage source={failsOnce()} content={content} />,
  flow: () => [
    { click: { role: "button", name: f.text({ en: "Try again", ko: "다시 시도" }) } },
    { waitFor: { role: "table", name: breakdownTable } },
  ],
};

/** A segment with nothing in the period: the headline numbers say so, and the page offers every segment. */
export const NoSignups = {
  render: () => <DashboardOverviewPage source={answersNow} content={content} initialFilters={samples.noData} />,
};

/** No period before to compare with: no changes are shown. */
export const NothingToCompare = {
  render: () => <DashboardOverviewPage source={answersNow} content={content} initialFilters={samples.nothingToCompare} />,
};

/** A much bigger business over a long period: numbers in the billions. */
export const BigNumbers = {
  render: () => (
    <DashboardOverviewPage source={(filters) => sampleFigures(f, filters, samples.bigNumbers.scale)} content={content} initialFilters={samples.bigNumbers.filters} />
  ),
};
