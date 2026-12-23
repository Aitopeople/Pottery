import * as React from "react";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { PageShell } from "@/components/ui/page-shell";
import { useFormat } from "@/components/ui/pottery-provider";
import { josa } from "@/lib/format";
import { DashboardSkeleton } from "../shared/parts/DashboardSkeleton";
import { LoadError } from "../shared/parts/LoadError";
import { contentIn, type MeasureKey } from "./content";
import { ComparisonChart } from "./parts/ComparisonChart";
import { ComparisonFilters } from "./parts/ComparisonFilters";
import { ComparisonKpis } from "./parts/ComparisonKpis";
import { DifferenceTable } from "./parts/DifferenceTable";
import type { ComparisonContent, ComparisonData as Data, ComparisonFilterValues } from "./parts/types";

/** Both sides for one choice of filters, as raw values. */
export type ComparisonData = Data<MeasureKey>;

/** Where the figures come from: your data layer. It answers at once, later (a Promise), or fails. */
export type ComparisonSource = (filters: ComparisonFilterValues) => ComparisonData | Promise<ComparisonData>;

export interface DashboardComparisonPageProps {
  source: ComparisonSource;
  /** What is compared: the title, periods, sides, measures, totals and gap table (content.ts). */
  content?: ComparisonContent<MeasureKey>;
  initialFilters?: ComparisonFilterValues;
}

type Figures = { status: "loading" } | { status: "error" } | { status: "ready"; data: ComparisonData };

/**
 * The seam between the page and your data layer (replace it with your own query hook). It asks the
 * source again when a filter changes or the person retries, and shows the newest answer only.
 */
function useFigures(source: ComparisonSource, filters: ComparisonFilterValues, attempt: number): Figures {
  const [figures, setFigures] = React.useState<Figures>({ status: "loading" });
  const sourceRef = React.useRef(source);
  React.useLayoutEffect(() => {
    sourceRef.current = source;
  });
  // By field, so a new filters object with the same choices does not load again.
  const { period, a, b } = filters;
  React.useEffect(() => {
    let current = true;
    try {
      const answer = sourceRef.current({ period, a, b });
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
  }, [period, a, b, attempt]);
  return figures;
}

/**
 * "How do A and B differ?": both sides in one chart, then the exact gaps. The totals strip above the
 * chart is optional, for when the gap in totals is itself the answer. Everything the page says about what
 * it compares comes from `content`.
 */
export function DashboardComparisonPage({ source, content: given, initialFilters }: DashboardComparisonPageProps) {
  const f = useFormat();
  const content = React.useMemo(() => given ?? contentIn(f), [given, f]);
  const { periods, measures, totals, gaps, empty } = content;
  const [metric, setMetric] = React.useState<MeasureKey>(measures[0].key);
  const measure = measures.find(m => m.key === metric) ?? measures[0];
  const sides = content.sides.options;
  const [filters, setFilters] = React.useState<ComparisonFilterValues>(initialFilters ?? { period: periods[0].value, a: sides[0].value, b: sides[1].value });
  const [attempt, setAttempt] = React.useState(0);
  const figures = useFigures(source, filters, attempt);
  const period = periods.find((p) => p.value === filters.period) ?? periods[0];
  const nameOf = (value: string) => sides.find((s) => s.value === value)?.label ?? value;
  const names = { a: nameOf(filters.a), b: nameOf(filters.b) };

  let body: React.ReactNode = null;
  if (figures.status === "loading") body = <DashboardSkeleton kpis={totals?.length ?? 0} labels={totals?.map(total => total.label(names.a))} title={measure.title} rows={gaps?.placeholderRows ?? 0} />;
  if (figures.status === "error") body = <LoadError title={content.loadError} onRetry={() => setAttempt((n) => n + 1)} />;
  if (figures.status === "ready") {
    const { a, b, groups } = figures.data;
    // One empty side leaves nothing to compare: say which, and offer a side that has figures.
    const emptySide = a[empty.when] === 0 ? "a" : b[empty.when] === 0 ? "b" : null;
    if (emptySide) {
      const other = emptySide === "a" ? filters.b : filters.a;
      const replacement = sides.find((s) => s.value !== other && s.value !== filters[emptySide]);
      body = (
        <Empty
          headingLevel={2}
          title={empty.title(names[emptySide])}
          description={empty.description}
          action={
            replacement && (
              <Button variant="secondary" onClick={() => setFilters({ ...filters, [emptySide]: replacement.value })}>
                {f.text({ en: `Compare with ${replacement.label}`, ko: `${replacement.label} 비교하기` })}
              </Button>
            )
          }
        />
      );
    } else {
      body = (
        <>
          {/* Optional. When it is here it goes first: then the gap in totals is the answer, and the chart explains it. */}
          {totals && (
            <ComparisonKpis totals={totals} a={a} b={b} names={names} label={f.text({ en: `Totals, ${names.a} and ${names.b}`, ko: `${josa(names.a, "과/와")} ${names.b} 합계` })} />
          )}
          <ComparisonChart metric={measure.key} onMetricChange={setMetric} measures={measures} groups={groups} names={names} />
          {gaps && <DifferenceTable text={measure === measures[0] ? gaps : { ...gaps, title: measure.title }} measure={measure} groups={groups} names={names} />}
        </>
      );
    }
  }

  return (
    <PageShell scrollbarGutter="stable"
      title={content.title}
      description={f.text({ en: `${names.a} vs ${names.b} · ${period.description}`, ko: `${josa(names.a, "과/와")} ${names.b} · ${period.description}` })}
      actions={
        <div className="grid w-[32rem] max-w-full grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-xs">
          <ComparisonFilters
            value={filters}
            onChange={setFilters}
            // The dates are the page's description. Keep them out of each option's name.
            periods={periods.map(({ value, label }) => ({ value, label }))}
            sides={sides}
            labels={{
              period: f.text({ en: "Period", ko: "기간" }),
              a: content.sides.labelA,
              b: content.sides.labelB,
            }}
          />
        </div>
      }
    >
      {body}
    </PageShell>
  );
}
