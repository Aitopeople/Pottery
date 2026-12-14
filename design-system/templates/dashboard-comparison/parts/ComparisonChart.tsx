import * as React from "react";
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, chartColors } from "@/components/ui/chart";
import { Flex } from "@/components/ui/flex";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatCompact, formatCount, formatMoney, josa } from "@/lib/format";
import { sample } from "@/lib/sample";
import { CHART_HEIGHT } from "../../dashboard-overview/parts/DashboardSkeleton";
import type { ComparedGroup, ComparedMeasure } from "./types";

export interface ComparisonChartProps<S extends string> {
  /** The measures the switch offers; the first is shown first. */
  measures: ComparedMeasure<S>[];
  metric?: S;
  onMetricChange?: (key: S) => void;
  groups: ComparedGroup<S>[];
  names: { a: string; b: string };
}

/** The category label's text budget, and roughly how wide a character is in its label text (Hangul about twice Latin). */
const LABEL_WIDTH = 104;
const charWidth = (c: string) => (/[ᄀ-ᇿ㄰-㆏가-힣]/.test(c) ? 12 : 6.5);

/**
 * A group name cut to one line of the axis. The full name stays within reach: in the tooltip, which the
 * chart's arrow keys and a tap open, and in the gap table's first column.
 */
function fit(name: string): string {
  let width = 0;
  for (let i = 0; i < name.length; i++) {
    width += charWidth(name[i]);
    if (width > LABEL_WIDTH - 32) return `${name.slice(0, i).trimEnd()}…`;
  }
  return name;
}

/**
 * The page's answer: both sides in one chart, side by side in each group, so the eye compares
 * neighbouring bars instead of two charts. A and B take the first two chart colors, in that order, and the
 * legend names them, so color is not the only way to tell them apart. The measure switch changes only
 * the chart and its exact-value table; two measures never share an axis.
 */
export function ComparisonChart<S extends string>({ measures, groups, names, metric, onMetricChange }: ComparisonChartProps<S>) {
  const [local, setLocal] = React.useState<S>(measures[0].key);
  const shown = measures.find((m) => m.key === (metric ?? local)) ?? measures[0];
  const write = (value: number) => (shown.format.kind === "currency" ? formatMoney(value) : formatCount(value, shown.format.words));
  const data = groups.map((g) => ({ name: g.name, a: g.a[shown.key], b: g.b[shown.key] }));
  const widest = groups.reduce((best, g) => (Math.abs(g.a[shown.key] - g.b[shown.key]) > Math.abs(best.a[shown.key] - best.b[shown.key]) ? g : best), groups[0]);
  const gap = widest ? widest.a[shown.key] - widest.b[shown.key] : 0;
  const ahead = gap >= 0 ? names.a : names.b;
  const title = shown.title;
  // The chart's values are not text; the card says the main difference in words (chart spec, Accessibility).
  const takeaway = !widest ? sample({ en: "No groups to compare", ko: "비교할 항목이 없어요" })
    : gap === 0 ? sample({ en: "Both sides match in every group.", ko: "모든 항목에서 두 값이 같아요." }) : sample({
    en: `Widest gap: ${widest.name}, where ${ahead} is ahead by ${write(Math.abs(gap))}`,
    ko: `차이가 가장 큰 곳: ${widest.name}, ${ahead} 쪽이 ${write(Math.abs(gap))} 더 많아요`,
  });
  return (
    <Card variant="outlined">
      <Flex wrap justify="between" align="start" gap="sm">
        <CardHeader>
          <CardTitle headingLevel={2}>{title}</CardTitle>
          <CardDescription>{takeaway}</CardDescription>
        </CardHeader>
        <ToggleGroup required className="max-w-full flex-wrap" value={[shown.key]} onValueChange={(next) => { setLocal(next[0] as S); onMetricChange?.(next[0] as S); }} aria-label={sample({ en: "Measure", ko: "지표" })}>
          {measures.map((m) => (
            <ToggleGroupItem key={m.key} value={m.key}>
              {m.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Flex>
      <div className="@container">
        <ChartContainer className="@max-[14rem]:hidden" aria-label={sample({ en: `${title}: ${names.a} and ${names.b}`, ko: `${title}: ${josa(names.a, "과/와")} ${names.b}` })} height={CHART_HEIGHT}>
          {/* Bars run sideways so category names of any length stay readable on a narrow screen. */}
          <BarChart barGap={4} maxBarSize={18} data={data} layout="vertical" margin={{ top: 8, right: 18, bottom: 0, left: 4 }}>
            <CartesianGrid horizontal={false} />
            <XAxis height={44} tickMargin={10} interval="preserveStartEnd" type="number" minTickGap={16} tickLine={false} axisLine={false} tickFormatter={(v: number) => formatCompact(v)} />
            <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width="auto" interval={0} tickFormatter={fit} />
            <Tooltip cursor={{ fill: "var(--color-surface-muted)" }} formatter={(v) => write(Number(v))} />
            <Legend iconType="circle" iconSize={9} itemSorter="dataKey" formatter={(value) => <span className="text-fg">{value}</span>} />
            <Bar isAnimationActive={false} dataKey="a" name={names.a} fill={chartColors[0]} radius={[0, 4, 4, 0]} />
            <Bar isAnimationActive={false} dataKey="b" name={names.b} fill={chartColors[1]} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ChartContainer>
        {/* When the axes would crowd out the plot, keep every value for the active measure. */}
        <dl className="hidden flex-col gap-sm text-body-sm tabular-nums wrap-anywhere @max-[14rem]:flex">
          {data.map(group => (
            <div key={group.name}>
              <dt className="font-medium">{group.name}</dt>
              <dd>{names.a} · {write(group.a)}</dd>
              <dd>{names.b} · {write(group.b)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}
