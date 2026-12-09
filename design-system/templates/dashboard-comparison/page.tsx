import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { PageShell } from "@/components/ui/page-shell";
import type { SelectOption } from "@/components/ui/select";
import { josa } from "@/lib/format";
import { sample } from "@/lib/sample";
import { DashboardSkeleton } from "../dashboard-overview/parts/DashboardSkeleton";
import { LoadError } from "../dashboard-overview/parts/LoadError";
import { ComparisonChart, type ComparedGroup } from "./parts/ComparisonChart";
import { ComparisonFilters, type ComparisonFilterValues } from "./parts/ComparisonFilters";
import { ComparisonKpis, type SideTotals } from "./parts/ComparisonKpis";
import { DifferenceTable } from "./parts/DifferenceTable";

/** Both sides for one choice of filters, as raw values. */
export interface ComparisonData {
  a: SideTotals;
  b: SideTotals;
  /** The same groups for both sides, in the order the chart draws them. */
  groups: ComparedGroup[];
}

/** Where the figures come from: your data layer. It answers at once, later (a Promise), or fails. */
export type ComparisonSource = (filters: ComparisonFilterValues) => ComparisonData | Promise<ComparisonData>;

/** A period people can pick, and the subtitle it gives the page. */
export interface PeriodOption extends SelectOption {
  /** A running period says so ("December to date"); a closed one gives its dates. */
  description: string;
}

export interface DashboardComparisonPageProps {
  source: ComparisonSource;
  /** The first is the default. */
  periods: PeriodOption[];
  /** What can be compared; the first two are the default sides. */
  sides: SelectOption[];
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
  sourceRef.current = source;
  React.useEffect(() => {
    let current = true;
    try {
      const answer = sourceRef.current(filters);
      if (answer instanceof Promise) {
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
    // filters is compared by its fields, so a new object with the same choices does not load again.
  }, [filters.period, filters.a, filters.b, attempt]);
  return figures;
}

/**
 * "How do A and B differ?": both sides in one chart, then the exact gaps. The totals strip above the
 * chart is optional, for when the gap in totals is itself the answer.
 */
export function DashboardComparisonPage({ source, periods, sides, initialFilters }: DashboardComparisonPageProps) {
  const [filters, setFilters] = React.useState<ComparisonFilterValues>(initialFilters ?? { period: periods[0].value, a: sides[0].value, b: sides[1].value });
  const [attempt, setAttempt] = React.useState(0);
  const figures = useFigures(source, filters, attempt);
  const period = periods.find((p) => p.value === filters.period) ?? periods[0];
  const nameOf = (value: string) => sides.find((s) => s.value === value)?.label ?? value;
  const names = { a: nameOf(filters.a), b: nameOf(filters.b) };

  let body: React.ReactNode = null;
  if (figures.status === "loading") body = <DashboardSkeleton kpis={3} rows={6} />;
  if (figures.status === "error")
    body = <LoadError title={sample({ en: "Couldn't load the figures to compare", ko: "비교할 숫자를 불러오지 못했어요" })} onRetry={() => setAttempt((n) => n + 1)} />;
  if (figures.status === "ready") {
    const { a, b, groups } = figures.data;
    // One empty side leaves nothing to compare: say which, and offer a side that has figures.
    const emptySide = a.orders === 0 ? "a" : b.orders === 0 ? "b" : null;
    if (emptySide) {
      const other = emptySide === "a" ? filters.b : filters.a;
      const replacement = sides.find((s) => s.value !== other && s.value !== filters[emptySide]);
      body = (
        <Card>
          <Empty
            headingLevel={2}
            title={sample({ en: `${names[emptySide]} had no orders in this period`, ko: `이 기간에는 ${names[emptySide]} 주문이 없어요` })}
            description={sample({ en: "There is nothing to compare yet. Pick another channel or a later period.", ko: "아직 비교할 숫자가 없어요. 다른 채널이나 다른 기간을 골라 보세요." })}
            action={
              replacement && (
                <Button variant="secondary" onClick={() => setFilters({ ...filters, [emptySide]: replacement.value })}>
                  {sample({ en: `Compare with ${replacement.label}`, ko: `${replacement.label} 비교하기` })}
                </Button>
              )
            }
          />
        </Card>
      );
    } else {
      body = (
        <>
          {/* Optional. When it is here it goes first: then the gap in totals is the answer, and the chart explains it. */}
          <ComparisonKpis a={a} b={b} names={names} label={sample({ en: `Totals, ${names.a} and ${names.b}`, ko: `${josa(names.a, "과/와")} ${names.b} 합계` })} />
          <ComparisonChart groups={groups} names={names} />
          <DifferenceTable groups={groups} names={names} />
        </>
      );
    }
  }

  return (
    <PageShell
      title={sample({ en: "Sales by channel", ko: "채널별 매출 비교" })}
      description={sample({ en: `${names.a} vs ${names.b} · ${period.description}`, ko: `${josa(names.a, "과/와")} ${names.b} · ${period.description}` })}
      filters={
        <ComparisonFilters
          value={filters}
          onChange={setFilters}
          periods={periods}
          sides={sides}
          labels={{
            period: sample({ en: "Period", ko: "기간" }),
            a: sample({ en: "First channel", ko: "첫 번째 채널" }),
            b: sample({ en: "Compared with", ko: "비교할 채널" }),
          }}
        />
      }
    >
      {body}
    </PageShell>
  );
}
