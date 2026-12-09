import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { PageShell } from "@/components/ui/page-shell";
import type { SelectOption } from "@/components/ui/select";
import { sample } from "@/lib/sample";
import { BreakdownTable, type CategoryRow } from "./parts/BreakdownTable";
import { DashboardSkeleton } from "./parts/DashboardSkeleton";
import { KpiStrip, type Kpis } from "./parts/KpiStrip";
import { LoadError } from "./parts/LoadError";
import { OverviewFilters, type OverviewFilterValues } from "./parts/OverviewFilters";
import { TrendCard, type DailyPoint } from "./parts/TrendCard";

/** Everything the page shows for one choice of filters, as raw values. */
export interface OverviewData {
  kpis: Kpis;
  daily: DailyPoint[];
  categories: CategoryRow[];
}

/** Where the figures come from: your data layer. It answers at once, later (a Promise), or fails. */
export type OverviewSource = (filters: OverviewFilterValues) => OverviewData | Promise<OverviewData>;

/** A period people can pick, and how the page talks about it. */
export interface PeriodOption extends SelectOption {
  /** The subtitle: a running period says so ("December to date"), a closed one gives its dates. */
  description: string;
  /** What each change is measured against: "vs the same days in November". */
  compareLabel: string;
}

export interface DashboardOverviewPageProps {
  source: OverviewSource;
  /** The first is the default. */
  periods: PeriodOption[];
  /** The first is the default, and means every channel. */
  channels: SelectOption[];
  initialFilters?: OverviewFilterValues;
}

type Figures = { status: "loading" } | { status: "error" } | { status: "ready"; data: OverviewData };

/**
 * The seam between the page and your data layer (replace it with your own query hook). It asks the
 * source again when a filter changes or the person retries, and shows the newest answer only.
 */
function useFigures(source: OverviewSource, filters: OverviewFilterValues, attempt: number): Figures {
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
  }, [filters.period, filters.channel, attempt]);
  return figures;
}

/**
 * "How are we doing right now?": the answer (headline numbers) first, then the trend that explains it,
 * then the detail to explore. Every filter in the filters row changes all three.
 */
export function DashboardOverviewPage({ source, periods, channels, initialFilters }: DashboardOverviewPageProps) {
  const [filters, setFilters] = React.useState<OverviewFilterValues>(initialFilters ?? { period: periods[0].value, channel: channels[0].value });
  const [attempt, setAttempt] = React.useState(0);
  const figures = useFigures(source, filters, attempt);
  const period = periods.find((p) => p.value === filters.period) ?? periods[0];

  return (
    <PageShell
      title={sample({ en: "Store sales", ko: "스토어 매출" })}
      description={period.description}
      filters={
        <OverviewFilters
          value={filters}
          onChange={setFilters}
          periods={periods}
          channels={channels}
          labels={{ period: sample({ en: "Period", ko: "기간" }), channel: sample({ en: "Sales channel", ko: "판매 채널" }) }}
        />
      }
    >
      {figures.status === "loading" && <DashboardSkeleton kpis={5} rows={6} />}
      {figures.status === "error" && (
        <LoadError title={sample({ en: "Couldn't load the sales figures", ko: "매출 숫자를 불러오지 못했어요" })} onRetry={() => setAttempt((n) => n + 1)} />
      )}
      {figures.status === "ready" && (
        <>
          <KpiStrip kpis={figures.data.kpis} label={period.description} compareLabel={period.compareLabel} />
          {figures.data.kpis.orders.value ? (
            <>
              <TrendCard points={figures.data.daily} />
              <BreakdownTable rows={figures.data.categories} />
            </>
          ) : (
            <Card>
              <Empty
                headingLevel={2}
                title={sample({ en: "No orders in this period", ko: "이 기간에는 주문이 없어요" })}
                description={
                  filters.channel === channels[0].value
                    ? sample({ en: "Orders show here as they come in. Pick a longer period to see earlier ones.", ko: "주문이 들어오면 여기에 보여요. 지난 주문은 기간을 넓혀서 볼 수 있어요." })
                    : sample({ en: "Look at every channel, or pick another period.", ko: "전체 채널을 보거나 다른 기간을 골라 보세요." })
                }
                action={
                  filters.channel !== channels[0].value && (
                    <Button variant="secondary" onClick={() => setFilters({ ...filters, channel: channels[0].value })}>
                      {sample({ en: "Show every channel", ko: "전체 채널 보기" })}
                    </Button>
                  )
                }
              />
            </Card>
          )}
        </>
      )}
    </PageShell>
  );
}
