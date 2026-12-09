import * as React from "react";
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, chartColors } from "@/components/ui/chart";
import { Flex } from "@/components/ui/flex";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatCompact, formatCount, formatMoney, josa } from "@/lib/format";
import { sample } from "@/lib/sample";
import { CHART_HEIGHT } from "../../dashboard-overview/parts/DashboardSkeleton";

/** One group on the chart (a category), with each side's raw values. */
export interface ComparedGroup {
  name: string;
  a: { revenue: number; orders: number };
  b: { revenue: number; orders: number };
}

type Metric = "revenue" | "orders";

const orderWords = { en: { one: "order", other: "orders" }, ko: { noun: "주문", counter: "건" } };

/** The category axis's width, and roughly how wide a character is in its label text (Hangul about twice Latin). */
const AXIS_WIDTH = 104;
const charWidth = (c: string) => (/[ᄀ-ᇿ㄰-㆏가-힣]/.test(c) ? 12 : 6.5);

/**
 * A group name cut to one line of the axis. The full name stays within reach: in the tooltip, which the
 * chart's arrow keys and a tap open, and in the gap table's first column.
 */
function fit(name: string): string {
  let width = 0;
  for (let i = 0; i < name.length; i++) {
    width += charWidth(name[i]);
    if (width > AXIS_WIDTH - 32) return `${name.slice(0, i).trimEnd()}…`;
  }
  return name;
}

/**
 * The page's answer: both sides in one chart, side by side in each group, so the eye compares
 * neighbouring bars instead of two charts. A and B take the first two chart colors, in that order, and the
 * legend names them, so color is not the only way to tell them apart. The measure switch changes only
 * this chart, so it sits in this card; revenue and orders never share an axis.
 */
export function ComparisonChart({ groups, names }: { groups: ComparedGroup[]; names: { a: string; b: string } }) {
  const [metric, setMetric] = React.useState<Metric>("revenue");
  const write = (value: number) => (metric === "revenue" ? formatMoney(value) : formatCount(value, orderWords));
  const data = groups.map((g) => ({ name: g.name, a: g.a[metric], b: g.b[metric] }));
  const widest = groups.reduce((best, g) => (Math.abs(g.a[metric] - g.b[metric]) > Math.abs(best.a[metric] - best.b[metric]) ? g : best), groups[0]);
  const gap = widest.a[metric] - widest.b[metric];
  const ahead = gap >= 0 ? names.a : names.b;
  const title = metric === "revenue" ? sample({ en: "Revenue by category", ko: "카테고리별 매출" }) : sample({ en: "Orders by category", ko: "카테고리별 주문 수" });
  // The chart's values are not text; the card says the main difference in words (chart spec, Accessibility).
  const takeaway = sample({
    en: `Widest gap: ${widest.name}, where ${ahead} is ahead by ${write(Math.abs(gap))}`,
    ko: `차이가 가장 큰 곳: ${widest.name}, ${ahead} 쪽이 ${write(Math.abs(gap))} 더 많아요`,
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
      <ChartContainer aria-label={sample({ en: `${title}: ${names.a} and ${names.b}`, ko: `${title}: ${josa(names.a, "과/와")} ${names.b}` })} height={CHART_HEIGHT}>
        {/* Bars run sideways so category names of any length stay readable on a narrow screen. */}
        <BarChart data={data} layout="vertical">
          <CartesianGrid horizontal={false} />
          <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(v: number) => formatCompact(v)} />
          <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={AXIS_WIDTH} interval={0} tickFormatter={fit} />
          <Tooltip cursor={{ fill: "var(--color-surface-muted)" }} formatter={(v) => write(Number(v))} />
          <Legend itemSorter="dataKey" formatter={(value) => <span className="text-fg">{value}</span>} />
          <Bar dataKey="a" name={names.a} fill={chartColors[0]} radius={[0, 4, 4, 0]} />
          <Bar dataKey="b" name={names.b} fill={chartColors[1]} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ChartContainer>
    </Card>
  );
}
