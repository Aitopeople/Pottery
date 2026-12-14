import * as React from "react";
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, chartColors } from "@/components/ui/chart";
import { Flex } from "@/components/ui/flex";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatCompact, formatCount, formatDate, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import { CHART_HEIGHT } from "./DashboardSkeleton";
import type { DailyPoint, SeriesDefinition } from "./types";

export interface TrendCardProps<S extends string> {
  /** The measures the switch offers; the first is shown first. */
  series: SeriesDefinition<S>[];
  points: DailyPoint<S>[];
}

/**
 * The main trend, explaining the headline numbers above it: how the period got there, day by day. The
 * measure switch changes only this chart, so it sits in this card, not in the page's filters. Two
 * measures are never on one axis: their units differ, so the switch shows one at a time.
 */
export function TrendCard<S extends string>({ series, points }: TrendCardProps<S>) {
  const [metric, setMetric] = React.useState<S>(series[0].key);
  const shown = series.find((s) => s.key === metric) ?? series[0];
  const write = (value: number) => (shown.format.kind === "currency" ? formatMoney(value) : formatCount(value, shown.format.words));
  const data = points.map((p) => ({ day: formatDate(p.date, "short"), value: p[metric] }));
  const peak = points.reduce((best, p) => (p[metric] > best[metric] ? p : best), points[0]);
  const title = shown.title;
  // The chart's values are not text; the card says its main point in words (chart spec, Accessibility).
  const takeaway = sample({
    en: `Highest on ${formatDate(peak.date, "short")}: ${write(peak[metric])}`,
    ko: `가장 많은 날: ${formatDate(peak.date, "short")}, ${write(peak[metric])}`,
  });
  return (
    <Card variant="flat">
      <Flex wrap justify="between" align="start" gap="sm">
        <CardHeader>
          <CardTitle headingLevel={2}>{title}</CardTitle>
          <CardDescription>{takeaway}</CardDescription>
        </CardHeader>
        <ToggleGroup required className="max-w-full flex-wrap" value={[metric]} onValueChange={(next) => setMetric(next[0] as S)} aria-label={sample({ en: "Measure", ko: "지표" })}>
          {series.map((s) => (
            <ToggleGroupItem key={s.key} value={s.key}>
              {s.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Flex>
      <div className="@container">
        <ChartContainer className="@max-[14rem]:hidden" aria-label={title} height={CHART_HEIGHT}>
          <LineChart data={data} margin={{ top: 16, right: 52, bottom: 0, left: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis height={44} tickMargin={10} interval="preserveStartEnd" dataKey="day" tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis tickLine={false} axisLine={false} width="auto" tickFormatter={(v: number) => formatCompact(v)} />
            <Tooltip formatter={(v) => write(Number(v))} />
            <Line isAnimationActive={false} dataKey="value" name={title} stroke={chartColors[0]} strokeWidth={2} dot={false} type="monotone" />
          </LineChart>
        </ChartContainer>
        {/* When the axes would crowd out the plot, keep every value for the active measure. */}
        <dl className="hidden flex-col gap-sm text-body-sm tabular-nums wrap-anywhere @max-[14rem]:flex">
          {data.map((point, i) => (
            <div key={points[i].date.getTime()}>
              <dt className="font-medium">{point.day}</dt>
              <dd>{write(point.value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}
