import * as React from "react";
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, chartColors } from "@/components/ui/chart";
import { Flex } from "@/components/ui/flex";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatCompact, formatCount, formatDate, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import { CHART_HEIGHT } from "./DashboardSkeleton";

/** One day of the period: raw values, formatted only where they are shown. */
export interface DailyPoint {
  date: Date;
  revenue: number;
  orders: number;
}

type Metric = "revenue" | "orders";

const orderWords = { en: { one: "order", other: "orders" }, ko: { noun: "주문", counter: "건" } };

/**
 * The main trend, explaining the headline numbers above it: how the period got there, day by day. The
 * measure switch changes only this chart, so it sits in this card, not in the page's filters. Revenue
 * and orders are never on one axis: their units differ, so the switch shows one at a time.
 */
export function TrendCard({ points }: { points: DailyPoint[] }) {
  const [metric, setMetric] = React.useState<Metric>("revenue");
  const write = (value: number) => (metric === "revenue" ? formatMoney(value) : formatCount(value, orderWords));
  const data = points.map((p) => ({ day: formatDate(p.date, "short"), value: p[metric] }));
  const peak = points.reduce((best, p) => (p[metric] > best[metric] ? p : best), points[0]);
  const title = metric === "revenue" ? sample({ en: "Revenue by day", ko: "일별 매출" }) : sample({ en: "Orders by day", ko: "일별 주문 수" });
  // The chart's values are not text; the card says its main point in words (chart spec, Accessibility).
  const takeaway = sample({
    en: `Highest on ${formatDate(peak.date, "short")}: ${write(peak[metric])}`,
    ko: `가장 많은 날: ${formatDate(peak.date, "short")}, ${write(peak[metric])}`,
  });
  return (
    <Card>
      <Flex wrap justify="between" align="start" gap="sm">
        <CardHeader>
          <CardTitle headingLevel={2}>{title}</CardTitle>
          <CardDescription>{takeaway}</CardDescription>
        </CardHeader>
        <ToggleGroup required value={[metric]} onValueChange={(next) => setMetric(next[0] as Metric)} aria-label={sample({ en: "Measure", ko: "지표" })}>
          <ToggleGroupItem value="revenue">{sample({ en: "Revenue", ko: "매출" })}</ToggleGroupItem>
          <ToggleGroupItem value="orders">{sample({ en: "Orders", ko: "주문 수" })}</ToggleGroupItem>
        </ToggleGroup>
      </Flex>
      <ChartContainer aria-label={title} height={CHART_HEIGHT}>
        <LineChart data={data}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => formatCompact(v)} />
          <Tooltip formatter={(v) => write(Number(v))} />
          <Line dataKey="value" name={title} stroke={chartColors[0]} strokeWidth={2} dot={false} type="monotone" />
        </LineChart>
      </ChartContainer>
    </Card>
  );
}
