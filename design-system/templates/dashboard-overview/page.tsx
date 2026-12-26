import * as React from "react";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { PageShell } from "@/components/ui/page-shell";
import { useFormat } from "@/components/ui/pottery-provider";
import { contentIn, type Kpi, type Series } from "./content";
import { BreakdownTable } from "./parts/BreakdownTable";
import { DashboardSkeleton } from "../shared/parts/DashboardSkeleton";
import { KpiStrip } from "./parts/KpiStrip";
import { LoadError } from "../shared/parts/LoadError";
import { OverviewFilters } from "./parts/OverviewFilters";
import { TrendCard } from "./parts/TrendCard";
import type { DashboardContent, DashboardData, DashboardFilters } from "./parts/types";

/** Everything the page shows for one choice of filters, as raw values. */
export type OverviewData = DashboardData<Kpi, Series>;

/** Where the figures come from: your data layer. It answers at once, later (a Promise), or fails. */
export type OverviewSource = (filters: DashboardFilters) => OverviewData | Promise<OverviewData>;

export interface DashboardOverviewPageProps {
  source: OverviewSource;
  /** What the page measures: its title, periods, segment, headline numbers, charted measures and breakdown (content.ts). */
  content?: DashboardContent<Kpi, Series>;
  initialFilters?: DashboardFilters;
}

type Figures = { status: "loading" } | { status: "error" } | { status: "ready"; data: OverviewData };

/**
 * The seam between the page and your data layer (replace it with your own query hook). It asks the
 * source again when a filter changes or the person retries, and shows the newest answer only.
 */
function useFigures(source: OverviewSource, filters: DashboardFilters, attempt: number): Figures {
  const [figures, setFigures] = React.useState<Figures>({ status: "loading" });
  const sourceRef = React.useRef(source);
  React.useLayoutEffect(() => {
    sourceRef.current = source;
  });
  // By field, so a new filters object with the same choices does not load again.
  const { period, segment } = filters;
  React.useEffect(() => {
    let current = true;
    try {
      const answer = sourceRef.current({ period, segment });
      if (answer instanceof Promise) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- only the source's answer tells whether there is anything to wait for
        setFigures({ status: "loading" });
        answer.then(
          (data) => current && setFigures({ status: "ready", data }),
          () => current && setFigures({ status: "error" }),
        );
      } else {
        setFigures({ status: "ready", data: answer });
      }
    } catch {
      setFigures({ status: "error" });
    }
    return () => {
      current = false;
    };
  }, [period, segment, attempt]);
  return figures;
}

/**
 * "How are we doing right now?": the answer (headline numbers) first, then the trend that explains it,
 * then the detail to explore. Every filter in the filters row changes all three. Everything the page
 * says about what it measures comes from `content`.
 */
export function DashboardOverviewPage({ source, content: given, initialFilters }: DashboardOverviewPageProps) {
  const f = useFormat();
  const content = React.useMemo(() => given ?? contentIn(f), [given, f]);
  const { periods, segment, kpis, series, breakdown, empty } = content;
  const everySegment = segment?.options[0].value ?? "";
  const [filters, setFilters] = React.useState<DashboardFilters>(initialFilters ?? { period: periods[0].value, segment: everySegment });
  const [attempt, setAttempt] = React.useState(0);
  const figures = useFigures(source, filters, attempt);
  const period = periods.find((p) => p.value === filters.period) ?? periods[0];

  return (
    <PageShell scrollbarGutter="stable"
      title={content.title}
      description={period.description}
      actions={
        <div className={segment ? "grid w-[21rem] max-w-full grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-xs" : "min-w-0 max-w-full"}>
          <OverviewFilters
            value={filters}
            onChange={setFilters}
            // The dates are the page's description. Keep them out of each option's name.
            periods={periods.map(({ value, label }) => ({ value, label }))}
            segments={segment?.options}
            labels={{ period: f.text({ en: "Period", ko: "기간" }), segment: segment?.label }}
          />
        </div>
      }
    >
      {figures.status === "loading" && <DashboardSkeleton kpis={kpis.length} labels={kpis.map(kpi => kpi.label)} hints={kpis.map(kpi => kpi.hint)} title={series[0]?.title} rows={breakdown?.placeholderRows ?? 0} />}
      {figures.status === "error" && <LoadError title={content.loadError} onRetry={() => setAttempt((n) => n + 1)} />}
      {figures.status === "ready" && (
        <>
          <KpiStrip definitions={kpis} kpis={figures.data.kpis} label={period.description} compareLabel={period.compareLabel} />
          {figures.data.kpis[empty.when].value ? (
            <>
              <TrendCard series={series} points={figures.data.daily} />
              {breakdown && <BreakdownTable text={breakdown} series={series} rows={figures.data.breakdown} />}
            </>
          ) : (
            <Empty
              headingLevel={2}
              title={empty.title}
              description={filters.segment === everySegment ? empty.description : empty.segmentDescription}
              action={
                filters.segment !== everySegment && (
                  <Button variant="secondary" onClick={() => setFilters({ ...filters, segment: everySegment })}>
                    {empty.showAll}
                  </Button>
                )
              }
            />
          )}
        </>
      )}
    </PageShell>
  );
}
