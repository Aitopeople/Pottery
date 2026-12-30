import { useChartNavigation } from "@/components/ui/chart-navigation";
import { memo } from "react";
import { AnimationControllerProvider, matchByDataKey } from "recharts";
import { createChartMotion } from "@/components/ui/chart-motion";
import { useChartCursor } from "@/components/ui/chart-cursor";
import { useChartDrill } from "@/components/ui/chart-drill";
import { useRef } from "react";
import { chartThreshold } from "@/components/ui/chart-scale";
import { Brush, Legend, ReferenceArea, ReferenceDot, LabelList, ErrorBar } from "recharts";
import { useId } from "react";
import { useChartMultiSelection } from "@/components/ui/chart-multi";
import { useChartFocus } from "@/components/ui/chart-focus";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart, Funnel, FunnelChart, Label, Line,
  LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart,
  RadialBar, RadialBarChart, ReferenceLine, Sankey, Scatter, ScatterChart, SunburstChart, Tooltip,
  Treemap, XAxis, YAxis, ZAxis, usePlotArea, useXAxisInverseDataSnapScale,
} from "recharts";
import { chartFlow } from "@/components/ui/chart-flow";
import { chartHierarchy } from "@/components/ui/chart-hierarchy";
import { chartInterval, chartPercent } from "@/components/ui/chart-parts";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useChartSelection } from "@/components/ui/chart-selection";
import { useChartVisibility } from "@/components/ui/chart-visibility";
import { useChartRange } from "@/components/ui/chart-range";
import { ChartState } from "@/components/ui/chart-state";
import { ChartValues } from "@/components/ui/chart-values";
import { chartScale, chartShare } from "@/components/ui/chart-scale";
import { ChartFrame } from "@/components/ui/chart-frame";
import { ChartScaleLegend } from "@/components/ui/chart-scale-legend";
import { ChartLegend } from "@/components/ui/chart-legend";
import { ChartTooltip } from "@/components/ui/chart-tooltip";
import { chartSeries, chartValue } from "@/components/ui/chart-series";
import { ChartContainer, chartColors } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCompact, formatNumber } from "@/lib/format";
import { sample } from "@/lib/sample";

const data = [
  { day: sample({ en: "Mon", ko: "월" }), visitors: 18 },
  { day: sample({ en: "Tue", ko: "화" }), visitors: 24 },
  { day: sample({ en: "Wed", ko: "수" }), visitors: 21 },
  { day: sample({ en: "Thu", ko: "목" }), visitors: 30 },
  { day: sample({ en: "Fri", ko: "금" }), visitors: 27 },
];

export default { title: "Data Display/Chart", component: ChartContainer };

export const Bars = {
  render: () => (
    <ChartContainer
      aria-label={sample({ en: "Visitors by weekday", ko: "요일별 방문자 수" })}
      className="max-w-[28rem]"
      alternative={{
        label: sample({ en: "Daily visitor counts", ko: "요일별 방문자 수 보기" }),
        content: (
          <dl className="flex flex-col gap-xs">
            {data.map(({ day, visitors }) => (
              <div className="flex flex-wrap justify-between gap-xs" key={day}>
                <dt>{day}</dt><dd>{visitors}</dd>
              </div>
            ))}
          </dl>
        ),
      }}
    >
      <BarChart data={data} margin={{ top: 16, right: 12, bottom: 8, left: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width="auto" />
        <Tooltip cursor={{ fill: "var(--color-surface-muted)" }} />
        <Bar isAnimationActive={false} dataKey="visitors" name={sample({ en: "Visitors", ko: "방문자" })} fill={chartColors[0]} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  ),
};

const comparison = () => sample({ en: "Views and downloads by month", ko: "월별 조회 및 다운로드 횟수" });
const missing = () => sample({ en: "No data", ko: "자료 없음" });

// One series definition drives the marks, legend, tooltip and column headings.
function ViewsComparison() {
  const months = sample({ en: ["Jul", "Aug", "Sep", "Oct", "Nov"], ko: ["7월", "8월", "9월", "10월", "11월"] });
  const rows = [
    { views: 420_000, downloads: 90_000 }, { views: 560_000, downloads: 0 },
    { views: 485_000, downloads: null }, { views: 705_000, downloads: 130_000 },
    { views: 655_000, downloads: 65_000 },
  ].map((row, i) => ({ ...row, id: "month-" + i, month: months[i] }));
  const series = chartSeries([
    { key: "views", label: sample({ en: "Views", ko: "조회" }), format: formatNumber },
    { key: "downloads", label: sample({ en: "Downloads", ko: "다운로드" }), dash: "6 4", format: formatNumber },
  ]);
  return (
    <ChartFrame className="max-w-(--container-md)" series={series} missingLabel={missing()}
      heading={<h2 className="text-heading-sm font-semibold">{comparison()}</h2>}
      placement="top" legend={<ChartLegend series={series} />}>
      <ChartContainer aria-label={comparison()}>
        <LineChart data={rows} accessibilityLayer aria-label={comparison()} margin={{ right: 30, top: 8, bottom: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="id" tickFormatter={id => rows.find(r => r.id === id)?.month ?? ""} tickLine={false} axisLine={false} minTickGap={12} interval="preserveStartEnd" />
          <YAxis tickFormatter={n => formatCompact(n)} width="auto" axisLine={false} tickLine={false} />
          <Tooltip filterNull={false} isAnimationActive={false} content={({ active, activeIndex }) =>
            <ChartTooltip active={active} activeIndex={activeIndex} rows={rows} series={series} missing={missing()} label={row => row.month} />} />
          {series.map(line => <Line key={line.key} dataKey={line.key} name={line.label} stroke={line.color} strokeWidth={2}
            strokeDasharray={line.dash} connectNulls={false} isAnimationActive={false} />)}
        </LineChart>
      </ChartContainer>
      <Table aria-label={comparison()} density="compact">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">{sample({ en: "Month", ko: "월" })}</TableHead>
            {series.map(line => <TableHead key={line.key} scope="col" align="right">{line.label}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(row => (
            <TableRow key={row.id}>
              <TableHead scope="row">{row.month}</TableHead>
              {series.map(line => <TableCell key={line.key} align="right">{chartValue(line, row[line.key], missing())}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ChartFrame>
  );
}

export const ViewsAndDownloads = {
  tags: ["reflow", "density-aware"],
  render: () => <ViewsComparison />,
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "figure", name: comparison(), within: true } },
    { press: "ArrowRight" }, { press: "ArrowRight" }, { press: "ArrowLeft" },
    { waitFor: { role: "status", name: sample({ en: "Aug", ko: "8월" }) } },
  ],
};

const text = (en: string, ko: string) => sample({ en, ko });
const heading = (title: string) => <h2 className="text-heading-sm font-semibold">{title}</h2>;
const valuesLabel = () => text("View exact values", "전체 수치 보기");

export const MixedMeasures = {
  render: () => {
    const title = text("Rainfall and temperature", "강수량과 기온");
    const rows = [68, 95, 120, 245, 198, 82].map((rain, i) => ({
      month: text(["Apr", "May", "Jun", "Jul", "Aug", "Sep"][i], (i + 4) + "월"),
      rain, temp: [12, 18, 21, 26, 28, 22][i],
    }));
    const series = chartSeries([
      { key: "rain", label: text("Rainfall", "강수량"), unit: "mm", mark: "bar" },
      { key: "temp", label: text("Temperature", "기온"), unit: "°C", mark: "line" },
    ]);
    const axes = text("Left · mm / Right · °C", "왼쪽 · mm / 오른쪽 · °C");
    return <ChartFrame className="max-w-(--container-lg)" heading={heading(title)} description={axes} axisSummary={axes} series={series}
      legend={<ChartLegend series={series} />}>
      <ChartContainer aria-label={title} alternative={{ label: valuesLabel(), content: <div className="grid gap-sm">
        {rows.map(row => <ChartValues key={row.month} row={row} series={series} heading={<strong>{row.month}</strong>} />)}
      </div> }}>
        <ComposedChart data={rows} margin={{ top: 12 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false} interval="preserveStartEnd" />
          <YAxis yAxisId="rain" width="auto" tickLine={false} axisLine={false} />
          <YAxis yAxisId="temp" orientation="right" width="auto" tickLine={false} axisLine={false} />
          <Bar dataKey="rain" yAxisId="rain" fill={series[0].color} isAnimationActive={false} />
          <Line dataKey="temp" yAxisId="temp" stroke={series[1].color} strokeWidth={2} isAnimationActive={false} />
          <Tooltip isAnimationActive={false} content={({ active, activeIndex }) => <ChartTooltip active={active}
            activeIndex={activeIndex} rows={rows} label={row => row.month} series={series} />} />
        </ComposedChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const ShareBreakdown = {
  render: () => {
    const title = text("Visits by source", "방문 경로별 구성");
    const series = chartSeries([
      { key: "direct", label: text("Direct", "직접 방문"), mark: "dot" },
      { key: "search", label: text("Search", "검색"), mark: "dot" },
      { key: "other", label: text("Other", "기타"), mark: "dot" },
    ]);
    const counts: Record<string, number> = { direct: 640, search: 359, other: 1 };
    const rows = series.map(item => ({ label: item.label, value: counts[item.key], fill: item.color }));
    const total = rows.reduce((sum, r) => sum + r.value, 0);
    const totalLabel = text("Total", "합계") + " " + formatNumber(total);
    return <ChartFrame className="max-w-(--container-lg)" series={series} heading={heading(title)} placement="end"
      legend={<ChartLegend series={series} vertical value={item => {
        const n = counts[item.key];
        const ratio = chartShare(n, total);
        return formatNumber(n) + " · " + (ratio == null ? "—" : formatNumber(100 * ratio) + "%");
      }} />}>
      <ChartContainer aria-label={title}>
        <PieChart>
          <Pie data={rows} nameKey="label" dataKey="value" innerRadius="66%" outerRadius="91%" isAnimationActive={false} stroke="none">
            <Label position="center" fill="currentColor" value={totalLabel} />
          </Pie>
          <Tooltip isAnimationActive={false} />
        </PieChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const SignedStack = {
  render: () => {
    const title = text("Daily stock movements", "요일별 입출고 수량");
    const series = chartSeries([
      { key: "inbound", label: text("Received", "입고"), mark: "bar" },
      { key: "returned", label: text("Returns", "반품"), mark: "bar" },
      { key: "sent", label: text("Dispatched", "출고"), mark: "bar" },
    ]);
    const rows = data.map(({ day }, i) => ({ day, inbound: [18, 21, 14, 8, 20][i], returned: [4, 3, 1, 2, 0][i], sent: [-6, -14, -21, -12, -16][i] }));
    return <ChartFrame className="max-w-(--container-md)" heading={heading(title)} series={series}
      description={text("Units · dispatches below zero", "단위 개 · 출고는 음수로 표시")} legend={<ChartLegend series={series} />}>
      <ChartContainer aria-label={title} alternative={{ label: valuesLabel(), content: rows.map(row =>
        <ChartValues key={row.day} row={row} series={series} heading={<strong>{row.day}</strong>} />) }}>
        <BarChart data={rows} stackOffset="sign">
          <XAxis dataKey="day" /><YAxis width="auto" /><CartesianGrid vertical={false} />
          {series.map(s => <Bar key={s.key} name={s.label} dataKey={s.key} fill={s.color} stackId="stock" isAnimationActive={false} />)}
          <ReferenceLine y={0} stroke="currentColor" />
          <Tooltip isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const PointComparison = {
  render: () => {
    const title = text("Run time and distance", "달린 시간과 거리");
    const duration = text("Time", "시간"), distance = text("Distance", "거리");
    const rows = [12, 24, 20, 29, 36, 48, 33].map((min, i) => ({ min, km: [2, 4, 3, 5, 7, 8, 6][i] }));
    const axes = text("Time (min) × distance (km)", "가로 시간(분) · 세로 거리(km)");
    return <ChartFrame className="max-w-(--container-md)" heading={heading(title)} axisSummary={axes} description={axes}
      footer={text("Dashed line · 5 km target", "점선은 목표 거리 5km입니다.")}>
      <ChartContainer aria-label={title} alternative={{ label: valuesLabel(), content:
        <ul>{rows.map(r => <li key={r.min}>{r.min} {text("min", "분")} · {r.km} km</li>)}</ul> }}>
        <ScatterChart margin={{ top: 12, right: 20 }}>
          <CartesianGrid /><XAxis dataKey="min" type="number" name={duration} unit={text(" min","분")} />
          <YAxis dataKey="km" type="number" name={distance} width="auto" unit=" km" />
          <ReferenceLine y={5} stroke="currentColor" strokeDasharray="5 4" />
          <Scatter data={rows} fill={chartColors[0]} isAnimationActive={false} /><Tooltip isAnimationActive={false} />
        </ScatterChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const ActivityHeatmap = {
  render: () => {
    const title = text("Visitors by time", "시간대별 방문자 수");
    const color = chartScale([0, 40], [15, 35, 60, 85].map(n => "color-mix(in srgb, " + chartColors[0] + " " + n + "%, transparent)"));
    const times = ["09:00", "12:00", "15:00", "18:00"];
    const counts = [[8, 30, 15, 12], [15, 34, 21, 18], [0, null, 24, 21], [10, 40, 28, 30], [17, 25, 13, 8]];
    return <ChartFrame className="max-w-(--container-md)" heading={heading(title)} missingLabel={missing()}
      footer={text("Darker marks show more visits. A dash means no data.", "표시가 진할수록 방문자가 많습니다. 대시는 자료가 없는 시간입니다.")}>
      <div className="overflow-x-auto">
        <table aria-label={title} className="w-full text-center tabular-nums">
          <thead><tr><th scope="col">{text("Day", "요일")}</th>{times.map(t => <th key={t} scope="col" className="px-xs">{t}</th>)}</tr></thead>
          <tbody>{data.map(({ day }, i) => <tr key={day}><th scope="row">{day}</th>
            {counts[i].map((v, j) => <td key={times[j]} className="p-xs">
              <div aria-hidden className="h-sm rounded-sm" style={{ backgroundColor: color(v) }} />{v ?? "—"}
            </td>)}</tr>)}</tbody>
        </table>
      </div>
    </ChartFrame>;
  },
};

const readings = [
  { id: "06", indoor: 18, outdoor: 12 }, { id: "08", indoor: 19, outdoor: 16 },
  { id: "10", indoor: 21, outdoor: 20 }, { id: "12", indoor: 22, outdoor: 25 },
  { id: "14", indoor: 23, outdoor: 27 }, { id: "16", indoor: 22, outdoor: 24 },
  { id: "18", indoor: 21, outdoor: 19 }, { id: "20", indoor: 20, outdoor: 15 },
];
const hour = (id: string) => id + ":00";

/** Read the touch or click position independently of hover. The table offers the same selection by keyboard. */
function TimeHitArea({ choose }: { choose: (key: string) => void }) {
  const area = usePlotArea();
  const nearest = useXAxisInverseDataSnapScale();
  if (!area || !nearest) return null;
  return <rect aria-hidden fill="transparent" className="pointer-events-auto cursor-pointer"
    x={area.x} y={area.y} width={area.width} height={area.height} onClick={event => {
      const bounds = event.currentTarget.getBoundingClientRect();
      if (!bounds.width) return;
      const value = nearest(area.x + (event.clientX - bounds.left) * area.width / bounds.width);
      if (typeof value === "string") choose(value);
    }} />;
}

function LinkedReadings() {
  const title = text("Indoor and outdoor temperature", "실내외 온도");
  const series = chartSeries([
    { key: "indoor", label: text("Indoors", "실내"), unit: "°C" },
    { key: "outdoor", label: text("Outdoors", "실외"), unit: "°C", dash: "6 4" },
  ]);
  const visibility = useChartVisibility(series.map(s => s.key));
  const shown = series.filter(s => visibility.visible.includes(s.key));
  const range = useChartRange(readings.map(row => row.id));
  const points = readings.slice(range.start, range.end);
  const { selected, select } = useChartSelection(range.keys);
  const selectedRow = points.find(r => r.id === selected);
  const period = hour(points[0].id) + " – " + hour(points[points.length - 1].id);
  const reset = () => { range.reset(); select(null); visibility.reset(); };
  const commands = [
    ["left", ChevronLeft, text("Earlier", "이전"), range.start === 0, () => range.pan(-1)],
    ["zoomIn", ZoomIn, text("Zoom in", "확대"), points.length <= 2, () => range.zoom(2, selected ?? undefined)],
    ["zoomOut", ZoomOut, text("Zoom out", "축소"), points.length === readings.length, () => range.zoom(0.5, selected ?? undefined)],
    ["right", ChevronRight, text("Later", "다음"), range.end === readings.length, () => range.pan(1)],
    ["reset", RotateCcw, text("Reset", "초기화"), false, reset],
  ] as const;
  return <ChartFrame className="max-w-(--container-lg)" series={series} heading={heading(title)}
    description={<span role="status">{period} · °C</span>} axisSummary={period + " · °C"}
    actions={<div className="flex flex-wrap gap-2xs">
      {commands.map(([name, glyph, label, disabled, run]) =>
        <Button key={name} size="sm" iconOnly variant="ghost" aria-label={label} title={label} disabled={disabled} onClick={run}>
          <PotteryIcon name={name} glyph={glyph} />
        </Button>)}
    </div>}
    legend={<ChartLegend series={series} hiddenKeys={visibility.hiddenKeys} onActivate={visibility.activate}
      onHighlight={visibility.highlight} />} placement="top"
    footer={<Table aria-label={title} density="compact">
      <TableHeader><TableRow><TableHead scope="col">{text("Time", "시각")}</TableHead>
        {series.map(s => <TableHead key={s.key} scope="col" align="right">{s.label}</TableHead>)}
      </TableRow></TableHeader>
      <TableBody>{points.map(row => <TableRow key={row.id} selected={row.id === selected}>
        <TableHead scope="row"><Button size="sm" variant="ghost" aria-pressed={row.id === selected}
          onClick={() => select(row.id === selected ? null : row.id)}>{hour(row.id)}</Button></TableHead>
        {series.map(s => <TableCell key={s.key} align="right">{chartValue(s, row[s.key])}</TableCell>)}
      </TableRow>)}</TableBody>
    </Table>}>
    {shown.length ? <ChartContainer aria-label={title} className="[&_.recharts-surface]:pointer-events-none">
      <LineChart data={points} margin={{ top: 12, right: 22 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="id" tickFormatter={hour} interval="preserveStartEnd" minTickGap={16} />
        <YAxis domain={[0, 30]} width="auto" />
        {selected && <ReferenceLine x={selected} stroke="currentColor" strokeDasharray="3 3" />}
        {shown.map(s => <Line key={s.key} dataKey={s.key} name={s.label} strokeDasharray={s.dash}
          stroke={s.color} strokeWidth={visibility.highlighted === s.key ? 3 : 2} isAnimationActive={false} />)}
        <Tooltip isAnimationActive={false} content={({ active, activeIndex }) =>
          <ChartTooltip rows={points} series={shown} label={r => hour(r.id)} active={active} activeIndex={activeIndex} />} />
        <TimeHitArea choose={id => select(id === selected ? null : id)} />
      </LineChart>
    </ChartContainer> : <div role="status" className="grid min-h-[15rem] place-items-center">
      {text("Select a series above to show it again.", "위 범례에서 다시 표시할 계열을 선택하세요.")}
    </div>}
    <div aria-live="polite" className="flex flex-wrap gap-x-md gap-y-xs text-body-sm tabular-nums">
      {selectedRow ? <><strong>{hour(selectedRow.id)}</strong>
        {series.map(s => <span key={s.key}>{s.label} {chartValue(s, selectedRow[s.key])}</span>)}</>
        : text("Select a point or a time in the table.", "그래프의 점이나 표의 시각을 선택하세요.")}
    </div>
  </ChartFrame>;
}

export const LinkedTemperatures = {
  tags: ["reflow", "density-aware"],
  render: () => <LinkedReadings />,
};

function Results({ initial }: { initial: "empty" | "error" | "loading" }) {
  const [state, setState] = useState<"ready" | typeof initial>(initial);
  const title = text("Weekday visits", "요일별 방문자 수");
  return <ChartFrame className="max-w-(--container-md)" heading={heading(title)}>
    <ChartState state={state}
      loading={text("Loading visits…", "방문자 수를 불러오고 있습니다.")}
      empty={<>{text("No visits match these filters.", "조건에 맞는 방문 기록이 없습니다.")}
        <Button variant="secondary" onClick={() => setState("ready")}>{text("Clear filters", "필터 지우기")}</Button></>}
      error={<>{text("Visits could not be loaded.", "방문자 수를 불러오지 못했습니다.")}
        <Button variant="secondary" onClick={() => setState("ready")}>{text("Retry", "다시 시도")}</Button></>}>
      {Bars.render()}
    </ChartState>
  </ChartFrame>;
}
export const ChartLoading = { render: () => <Results initial="loading" /> };
export const ChartEmpty = { render: () => <Results initial="empty" /> };
export const ChartError = { render: () => <Results initial="error" /> };

// These helpers belong to the examples. Products compose Recharts marks directly.
function exactRows(rows: readonly { name: string; value: string }[]) {
  return { label: valuesLabel(), content: <dl data-chart-values="list" className="grid gap-xs">
    {rows.map(({ name, value }) => <div key={name} className="flex flex-wrap justify-between gap-x-sm">
      <dt>{name}</dt><dd>{value}</dd>
    </div>)}
  </dl> };
}
const plotSize = "max-w-(--container-md)";
const asPercent = (n: number) => formatNumber(n, undefined, { maximumFractionDigits: 1 }) + "%";

function Attendance({ area = false, percent = false, grouped = false }: {
  area?: boolean; percent?: boolean; grouped?: boolean;
}) {
  const title = percent ? text("Share of visits", "방문 유형별 비율") :
    area && !grouped ? text("First visits", "첫 방문 수") : text("Visits by day", "요일별 방문 수");
  const rows = data.map(({ day, visitors }, i) => {
    const repeat = [6, 9, 14, 12, 8][i];
    const [firstShare, repeatShare] = chartPercent([visitors, repeat]);
    return { day, first: percent ? firstShare : visitors, repeat: percent ? repeatShare : repeat, visitors, returning: repeat };
  });
  const series = chartSeries([
    { key: "first", label: text("First visit", "첫 방문") },
    { key: "repeat", label: text("Returning", "재방문") },
  ]).slice(0, grouped ? 2 : 1);
  const unit = percent ? "%" : text("visits", "회");
  const amount = (v: number | null) => v == null ? missing() : percent ? asPercent(v) : formatNumber(v);
  const alt = exactRows(rows.map(row => ({ name: row.day, value: series.map(s =>
    s.label + " " + amount(row[s.key]) + (percent ? " (" + (s.key === "first" ? row.visitors : row.returning) + ")" : "")
  ).join(" · ") })));
  const legend = grouped && <ChartLegend series={series} renderMark={s =>
    <span aria-hidden className="size-icon-sm rounded-sm" style={{ backgroundColor: s.color }} />} />;
  const domain = percent ? [0, 100] : undefined;
  const tick = percent ? asPercent : (n: number) => formatNumber(n);
  return <ChartFrame className={plotSize} heading={heading(title)} axisSummary={unit}
    description={text("Unit · ", "단위 · ") + unit} series={series} legend={legend || undefined} placement="top">
    <ChartContainer aria-label={title} alternative={alt}>
      {area ? <AreaChart data={rows} margin={{ right: 16, top: 10 }}>
        <CartesianGrid vertical={false} /><XAxis dataKey="day" tickLine={false} />
        <YAxis domain={domain} width="auto" tickFormatter={tick} />
        <Tooltip isAnimationActive={false} formatter={v => tick(Number(v))} />
        {series.map(s => <Area key={s.key} stackId={grouped ? "total" : undefined} dataKey={s.key} name={s.label}
          fill={s.color} stroke={s.color} fillOpacity={0.24} strokeWidth={2} type="monotone" isAnimationActive={false} />)}
      </AreaChart> : <BarChart data={rows} layout="vertical" margin={{ right: 22, top: 8 }}>
        <CartesianGrid horizontal={false} /><YAxis dataKey="day" type="category" width="auto" tickLine={false} />
        <XAxis type="number" domain={domain} tickFormatter={tick} minTickGap={12} />
        <Tooltip isAnimationActive={false} formatter={v => tick(Number(v))} />
        {series.map(s => <Bar key={s.key} stackId={percent ? "total" : undefined} dataKey={s.key} name={s.label}
          fill={s.color} isAnimationActive={false} />)}
      </BarChart>}
    </ChartContainer>
  </ChartFrame>;
}

export const DailyArea = { render: () => <Attendance area /> };
export const StackedArea = { render: () => <Attendance area grouped /> };
export const PercentArea = { render: () => <Attendance area percent grouped /> };
export const HorizontalGroups = { render: () => <Attendance grouped /> };
export const PercentBars = { render: () => <Attendance percent grouped /> };

function TemperatureBand({ bars = false }: { bars?: boolean }) {
  const title = bars ? text("Daily temperature range", "요일별 최저·최고 기온") : text("Temperature forecast", "기온 예측과 신뢰구간");
  const observed = text("Observed", "관측"), predicted = text("Forecast", "예측");
  const band = bars ? text("Low to high", "최저–최고") : text("95% confidence interval", "95% 신뢰구간");
  const rows = data.map(({ day }, i) => {
    const value = [16, 20, 19, 22, 21][i];
    const bounds = chartInterval(value - 1 - i, value + 2 + i);
    return { day, range: bars || i >= 2 ? bounds : null, measured: i <= 2 ? value : null, forecast: i >= 2 ? value : null };
  });
  const series = chartSeries([
    { key: "range", label: band, mark: "bar", color: chartColors[2], unit: "°C" },
    { key: "measured", label: observed, unit: "°C" },
    { key: "forecast", label: predicted, dash: "5 3", unit: "°C" },
  ]).slice(0, bars ? 1 : 3);
  const alt = exactRows(rows.map((r, i) => ({ name: r.day, value: [
    !bars && (i <= 2 ? observed : predicted) + " " + (r.measured ?? r.forecast) + " °C",
    r.range && band + " " + r.range.join("–") + " °C",
  ].filter(Boolean).join(" · ") })));
  const tip = <Tooltip isAnimationActive={false} content={({ active, activeIndex }) =>
    <ChartTooltip active={active} activeIndex={activeIndex} rows={rows} label={r => r.day}
      series={series.filter(s => rows[Number(activeIndex)]?.[s.key] != null)} />} />;
  return <ChartFrame className={plotSize} heading={heading(title)} series={series} axisSummary="°C"
    description={text("Sample data · °C", "예시 데이터 · °C")} legend={bars ? undefined : <ChartLegend series={series} />}>
    <ChartContainer aria-label={title} alternative={alt}>
      {bars ? <BarChart data={rows}><CartesianGrid vertical={false} /><XAxis dataKey="day" /><YAxis width="auto" />
        <Bar name={band} dataKey="range" fill={series[0].color} isAnimationActive={false} />{tip}
      </BarChart> : <ComposedChart data={rows} margin={{ right: 16, top: 12 }}>
        <CartesianGrid vertical={false} /><XAxis dataKey="day" /><YAxis width="auto" domain={["dataMin - 2", "dataMax + 2"]} />
        <Area dataKey="range" name={band} type="linear" stroke="none" fill={series[0].color} fillOpacity={0.2} isAnimationActive={false} />
        {series.slice(1).map(s => <Line key={s.key} dataKey={s.key} name={s.label} type="monotone" stroke={s.color}
          strokeDasharray={s.dash} connectNulls={false} strokeWidth={2} isAnimationActive={false} />)}
        {tip}
      </ComposedChart>}
    </ChartContainer>
  </ChartFrame>;
}
export const ForecastBand = { render: () => <TemperatureBand /> };
export const RangeBars = { render: () => <TemperatureBand bars /> };

export const StepLine = {
  render: () => {
    const title = text("Capacity changes", "수용 인원 변경");
    const rows = data.map(({ day }, i) => ({ day, seats: [20, 20, 32, 26, 36][i] }));
    return <ChartFrame className={plotSize} heading={heading(title)} description={text("Seats", "단위 · 명")}>
      <ChartContainer aria-label={title} alternative={exactRows(rows.map(r => ({ name: r.day, value: String(r.seats) })))}>
        <LineChart data={rows} margin={{ top: 10, right: 14 }}>
          <CartesianGrid vertical={false} /><XAxis dataKey="day" /><YAxis width="auto" />
          <Line type="stepAfter" dataKey="seats" name={text("Seats", "인원")} stroke={chartColors[0]} strokeWidth={2} isAnimationActive={false} />
          <Tooltip isAnimationActive={false} />
        </LineChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

function AudiencePie({ half = false, rings = false }: { half?: boolean; rings?: boolean }) {
  const title = text("Listening devices", "청취 기기별 비율");
  const series = chartSeries([
    { key: "phone", label: text("Phone", "휴대폰"), mark: "dot" },
    { key: "desktop", label: text("Computer", "컴퓨터"), mark: "dot" },
    { key: "other", label: text("Other", "기타"), mark: "dot" },
  ]);
  const rows = series.map((s, i) => ({ ...s, name: s.label, value: [55, 30, 15][i], prior: [42, 38, 20][i], fill: s.color }));
  const note = text("Inner · previous / Outer · current", "안쪽은 지난달, 바깥쪽은 이번 달");
  return <ChartFrame className={plotSize} heading={heading(title)} series={series} description={rings ? note : undefined}
    legend={<ChartLegend series={series} value={s => {
      const r = rows.find(item => item.key === s.key)!;
      return (rings ? r.prior + "% → " : "") + r.value + "%";
    }} />}>
    <ChartContainer aria-label={title} height={half ? 176 : 248}>
      <PieChart>
        {rings && <Pie data={rows} dataKey="prior" nameKey="name" outerRadius="52%" innerRadius="24%" isAnimationActive={false} />}
        <Pie data={rows} dataKey="value" nameKey="name" startAngle={half ? 180 : 0} endAngle={half ? 0 : 360}
          cy={half ? "82%" : "50%"} innerRadius={rings ? "57%" : half ? "66%" : 0}
          outerRadius={rings ? "92%" : half ? "130%" : "59%"} isAnimationActive={false}
          label={rings || half ? false : { position: "outside", formatter: (v: unknown) => v + "%", fill: "currentColor" }} />
        <Tooltip isAnimationActive={false} content={({ active, payload }) =>
          <ChartTooltip active={active} resolve={() => {
            const item = payload?.[0];
            if (!item || typeof item.value !== "number") return null;
            const row = rows.find(r => r.key === item.payload?.key);
            if (rings && row) return { name: row.name, items: [
              { key: "prior", label: text("Last month", "지난달"), value: asPercent(row.prior) },
              { key: "value", label: text("This month", "이번 달"), value: asPercent(row.value) },
            ] };
            return { name: String(item.name), items: [{ key: "share", label: text("Share", "비율"), value: asPercent(item.value) }] };
          }} />} />
      </PieChart>
    </ChartContainer>
  </ChartFrame>;
}
export const LabelledPie = { render: () => <AudiencePie /> };
export const HalfDonut = { render: () => <AudiencePie half /> };
export const DoubleRing = { render: () => <AudiencePie rings /> };

export const BubbleQuadrants = { render: () => <SessionBubbles /> };

function SessionBubbles() {
  const title = text("Sessions by distance and time", "시간과 거리별 운동 기록");
  const groups = chartSeries([
    { key: "walk", label: text("Walk", "걷기"), mark: "dot" },
    { key: "run", label: text("Run", "달리기"), mark: "dot" },
  ]);
  const rows = [
    { type: "walk", min: 15, km: 1.2, count: 4 }, { type: "walk", min: 30, km: 2.4, count: 8 },
    { type: "walk", min: 44, km: 3.3, count: 5 }, { type: "run", min: 20, km: 3.8, count: 6 },
    { type: "run", min: 28, km: 5.4, count: 11 }, { type: "run", min: 48, km: 8, count: 3 },
  ];
  const visibility = useChartVisibility(groups.map(s => s.key), { mode: "isolate" });
  const axes = text("Time (min) × distance (km) · size by sessions", "가로 시간(분) · 세로 거리(km) · 크기는 운동 횟수");
  return <ChartFrame className={plotSize} heading={heading(title)} description={axes} axisSummary={axes} series={groups}
    legend={<ChartLegend series={groups} hiddenKeys={visibility.hiddenKeys} onActivate={visibility.activate} renderMark={s => <span aria-hidden style={{ backgroundColor: s.color }}
      className={s.key === "walk" ? "size-icon-sm" : "size-icon-sm rounded-full"} />} />}
    detail={<ChartScaleLegend label={text("Sessions by symbol area", "기호 넓이별 운동 횟수")} stops={[3, 7, 11]}
      mark={count => <svg width="22" height="22"><circle cx="11" cy="11"
        r={Math.sqrt((40 + (count - 3) * 300 / 8) / Math.PI)} fill="currentColor" /></svg>} format={String} />}
    footer={text("Dashed guides at 30 min and 5 km", "점선은 30분과 5km 기준입니다.")}>
    <ChartContainer aria-label={title} alternative={exactRows(rows.map(row => ({
      name: groups.find(s => s.key === row.type)!.label + " · " + row.min + text(" min", "분"),
      value: row.km + " km · " + row.count + text(" sessions", "회"),
    })))}>
      <ScatterChart margin={{ top: 16, right: 18 }}>
        <XAxis type="number" dataKey="min" domain={[0, 60]} name={text("Time", "시간")} unit={text(" min","분")} />
        <YAxis type="number" dataKey="km" domain={[0, 10]} width="auto" name={text("Distance", "거리")} unit=" km" />
        <ZAxis type="number" dataKey="count" domain={[3, 11]} range={[40, 340]} name={text("Sessions", "횟수")} />
        <ReferenceLine x={30} stroke="currentColor" strokeDasharray="4 4" />
        <ReferenceLine y={5} stroke="currentColor" strokeDasharray="4 4" />
        {groups.filter(s => visibility.visible.includes(s.key)).map(s => <Scatter key={s.key} name={s.label} data={rows.filter(r => r.type === s.key)}
          shape={s.key === "walk" ? ({ cx, cy, size }) => {
            if (cx == null || cy == null) return <g />;
            const side = Math.sqrt(size);
            return <rect x={cx - side / 2} y={cy - side / 2} width={side} height={side} fill={s.color} />;
          } : "circle"} fill={s.color} isAnimationActive={false} />)}
        <Tooltip isAnimationActive={false} content={({ active, payload }) =>
          <ChartTooltip active={active} resolve={() => {
            const row = payload?.[0]?.payload;
            const group = groups.find(s => s.key === row?.type);
            return group && { name: group.label, items: [
              { key: "time", label: text("Time", "시간"), value: row.min + text(" min", "분") },
              { key: "distance", label: text("Distance", "거리"), value: row.km + " km" },
              { key: "count", label: text("Sessions", "횟수"), value: row.count + text(" sessions", "회") },
            ] };
          }} />} />
      </ScatterChart>
    </ChartContainer>
  </ChartFrame>;
}

export const LayeredMeasures = {
  render: () => {
    const title = text("Daily energy balance", "일별 에너지 수급");
    const rows = data.map(({ day }, i) => ({ day, demand: [24, 18, 26, 32, 31][i],
      solar: [10, 11, 15, 14, 9][i], supply: [28, 24, 31, 29, 34][i] }));
    const series = chartSeries([
      { key: "demand", label: text("Demand", "수요"), unit: "kWh", mark: "bar" },
      { key: "solar", label: text("Solar", "태양광"), unit: "kWh", mark: "bar" },
      { key: "supply", label: text("Supply", "공급"), unit: "kWh" },
    ]);
    return <ChartFrame className={plotSize} heading={heading(title)} series={series} axisSummary="kWh"
      description={text("Area · demand / Bars · solar / Line · supply (kWh)", "영역 수요 · 막대 태양광 · 선 공급 (kWh)")}
      legend={<ChartLegend series={series} />}>
      <ChartContainer aria-label={title} alternative={exactRows(rows.map(r => ({ name: r.day,
        value: series.map(s => s.label + " " + chartValue(s, r[s.key])).join(" · ") })))}>
        <ComposedChart data={rows} margin={{ top: 8, right: 12 }}>
          <CartesianGrid vertical={false} /><XAxis dataKey="day" /><YAxis width="auto" />
          <Area dataKey="demand" name={series[0].label} fill={series[0].color} stroke={series[0].color} fillOpacity={0.18} isAnimationActive={false} />
          <Bar dataKey="solar" name={series[1].label} fill={series[1].color} maxBarSize={22} isAnimationActive={false} />
          <Line dataKey="supply" name={series[2].label} stroke={series[2].color} strokeWidth={2} isAnimationActive={false} />
          <Tooltip isAnimationActive={false} content={({ active, activeIndex }) =>
            <ChartTooltip active={active} activeIndex={activeIndex} rows={rows} series={series} label={r => r.day} />} />
        </ComposedChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const RadarProfiles = {
  render: () => {
    const title = text("Tasting profiles", "원두별 풍미 비교");
    const series = chartSeries([{ key: "a", label: text("Roast A", "원두 A") }, { key: "b", label: text("Roast B", "원두 B"), dash: "5 4" }]);
    const rows = [text("Aroma", "향"), text("Body", "바디"), text("Acidity", "산미"), text("Finish", "여운"), text("Sweet", "단맛")]
      .map((name, i) => ({ name, a: [8, 5, 9, 5, 7][i], b: [6, 9, 4, 8, 6][i] }));
    const unit = text("Score out of 10", "10점 만점");
    return <ChartFrame className={plotSize} heading={heading(title)} description={unit} axisSummary={unit} series={series}
      legend={<ChartLegend series={series} />} placement="top">
      <ChartContainer aria-label={title} alternative={exactRows(rows.map(r => ({ name: r.name,
        value: series.map(s => s.label + " " + r[s.key]).join(" · ") })))}>
        <RadarChart data={rows} outerRadius="61%">
          <PolarGrid stroke="var(--color-line)" /><PolarAngleAxis dataKey="name" tick={{ fill: "currentColor" }} />
          <PolarRadiusAxis domain={[0, 10]} ticks={[0, 5, 10]} angle={65} tick={{ fill: "currentColor" }} axisLine={false} />
          {series.map(s => <Radar key={s.key} name={s.label} dataKey={s.key} fill={s.color} fillOpacity={0.1}
            stroke={s.color} strokeDasharray={s.dash} strokeWidth={2} isAnimationActive={false} />)}
          <Tooltip isAnimationActive={false} />
        </RadarChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const RadialProgress = {
  render: () => {
    const title = text("Reading goals", "독서 목표 달성률");
    const series = chartSeries([
      { key: "essay", label: text("Essays", "에세이"), mark: "bar" },
      { key: "poetry", label: text("Poetry", "시"), mark: "bar" },
      { key: "fiction", label: text("Fiction", "소설"), mark: "bar" },
    ]);
    const amounts: Record<string, number> = { essay: 78, poetry: 54, fiction: 35 };
    const rows = series.map(s => ({ name: s.label, progress: amounts[s.key], fill: s.color })).reverse();
    return <ChartFrame className={plotSize} heading={heading(title)} placement="end" series={series} axisSummary="0–100%"
      description={text("Outer to inner · 0–100%", "바깥쪽부터 · 0–100%")}
      legend={<ChartLegend series={series} vertical value={s => asPercent(amounts[s.key])} />}>
      <ChartContainer aria-label={title}>
        <RadialBarChart data={rows} innerRadius="31%" outerRadius="96%" startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
          <RadialBar background={{ fill: "var(--color-surface-muted)" }} dataKey="progress" isAnimationActive={false} />
          <Tooltip isAnimationActive={false} content={({ active, activeIndex }) =>
            <ChartTooltip active={active} activeIndex={activeIndex} rows={rows} label={r => r.name}
              series={[{ key: "progress", label: text("Goal reached", "목표 달성률"), color: chartColors[0], format: asPercent }]} />} />
        </RadialBarChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const FunnelStages = {
  render: () => {
    const title = text("Registration steps", "신청 단계별 인원");
    const series = chartSeries([
      { key: "visit", label: text("Visited", "방문"), mark: "bar" },
      { key: "start", label: text("Started", "입력"), mark: "bar" },
      { key: "submit", label: text("Applied", "제출"), mark: "bar" },
      { key: "confirm", label: text("Confirmed", "확정"), mark: "bar" },
    ]);
    const counts: Record<string, number> = { visit: 500, start: 375, submit: 240, confirm: 180 };
    const rows = series.map(s => ({ name: s.label, value: counts[s.key], fill: s.color }));
    const details = rows.map((r, i) => {
      const prev = rows[i - 1]?.value;
      const share = chartShare(r.value, prev);
      return { name: r.name, value: r.value + " · " + (share == null ? "—" : asPercent(100 * share)) +
        " · " + (i ? String(prev - r.value) : "—") };
    });
    return <ChartFrame className="max-w-(--container-lg)" heading={heading(title)} placement="end" series={series}
      description={text("People · share of initial visits", "인원 · 최초 방문 대비 비율")}
      legend={<ChartLegend series={series} vertical value={s =>
        formatNumber(counts[s.key]) + " · " + asPercent(100 * counts[s.key] / rows[0].value)} />}>
      <ChartContainer aria-label={title} alternative={{ label: text("People · previous step conversion · drop-offs", "인원 · 직전 단계 전환율 · 이탈 인원"),
        content: exactRows(details).content }}>
        <FunnelChart data={rows}>
          <Funnel dataKey="value" nameKey="name" lastShapeType="rectangle" isAnimationActive={false} />
          <Tooltip isAnimationActive={false} />
        </FunnelChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const StorageTreemap = {
  render: () => {
    const title = text("Storage by folder", "폴더별 저장 공간");
    const rows = [text("Photos", "사진"), text("Video", "동영상"), text("Audio", "오디오"), text("Files", "문서")]
      .map((name, i) => ({ name, size: [48, 26, 16, 10][i], fill: chartColors[i] }));
    const series = rows.map(r => ({ key: r.name, label: r.name, mark: "bar" as const, color: r.fill, unit: "GB" }));
    return <ChartFrame className="max-w-(--container-lg)" heading={heading(title)} series={series} axisSummary="GB"
      description={text("Area represents storage in GB", "넓이는 저장 용량(GB)을 나타냅니다.")} placement="end"
      legend={<ChartLegend series={series}
        vertical value={s => rows.find(r => r.name === s.key)!.size + " GB"} />}>
      <ChartContainer aria-label={title}>
        <Treemap data={rows} nameKey="name" dataKey="size" isAnimationActive={false}
          content={({ x, y, width, height, index, depth }) => depth === 0 ? <g /> :
            <rect x={x} y={y} width={width} height={height} fill={rows[index].fill} stroke="var(--color-surface)" />}>
          <Tooltip isAnimationActive={false} formatter={v => v + " GB"} />
        </Treemap>
      </ChartContainer>
    </ChartFrame>;
  },
};

function WaterFlow() {
    const focus = useChartFocus();
    const title = text("Water use by source", "공급원별 물 사용량");
    const nodes = [
      { id: "rain", name: text("Rain", "빗물") }, { id: "tap", name: text("Tap", "수돗물") },
      { id: "garden", name: text("Garden", "정원") }, { id: "wash", name: text("Cleaning", "청소") },
    ];
    const flow = chartFlow(nodes, [
      { id: "rain-yard", source: "rain", target: "garden", value: 45 },
      { id: "rain-clean", source: "rain", target: "wash", value: 10 },
      { id: "tap-yard", source: "tap", target: "garden", value: 15 },
      { id: "tap-clean", source: "tap", target: "wash", value: 30 },
    ]);
    const rows = flow.links.map(e => ({
      key: e.id, name: nodes[e.source].name + " → " + nodes[e.target].name, value: e.value + " L",
    }));
    const totals = nodes.map((node, i) => ({
      key: node.id, name: node.name,
      value: flow.links.reduce((n, l) => n + (l.source === i || l.target === i ? l.value : 0), 0) + " L",
    }));
    const target = (key: string) => ({ key, kind: nodes.some(n => n.id === key) ? "node" as const : "link" as const });
    const choose = (key: string) => focus.pin(focus.pinned?.key === key ? null : target(key));
    const nav = useChartNavigation([...totals, ...rows].map(r => r.key), {
      onHighlight: key => focus.highlight(key == null ? null : target(key)),
      onBack: focus.pinned ? () => focus.pin(null) : undefined,
    });
    const active = focus.highlighted ?? focus.pinned;
    const related = (i: number) => {
      const link = flow.links[i];
      return !active || [link.id, nodes[link.source].id, nodes[link.target].id].includes(active.key);
    };
    return <ChartFrame className={plotSize} heading={heading(title)} axisSummary="L"
      description={text("Left to right · width shows liters", "왼쪽에서 오른쪽으로 · 선 너비는 물의 양(L)입니다.")}
      footer={<div data-chart-values="list" className="grid gap-xs">
        <span className="text-label-sm text-fg-subtle">{text("Use arrows to explore, Enter to pin, Escape to clear.", "방향키로 이동 · Enter로 고정 · Esc로 해제")}</span>
        {[totals, rows].map((set, i) => <ul key={i} aria-label={i ? text("Connections", "연결") : text("Sources and destinations", "공급원과 사용처")}
          className={i ? "grid" : "grid grid-cols-2 gap-xs"}>
          {set.map(r => <li key={r.key}>
            <Button {...nav.item(r.key)} variant={i ? "ghost" : "secondary"} aria-pressed={focus.pinned?.key === r.key}
              onClick={() => choose(r.key)} className="w-full justify-between">
              <span>{r.name}</span><strong>{r.value}</strong>
            </Button>
          </li>)}
        </ul>)}
      </div>}>
      <ChartContainer aria-label={title}>
        <Sankey accessibilityLayer={false} data={flow} sort={false} nodePadding={28} node={({ x, y, width, height, index }) =>
          <g>
            <rect x={x} y={y} width={width} height={height} fill={chartColors[0]} onClick={() => choose(nodes[index].id)} />
            <text x={index < 2 ? x - 6 : x + width + 6} y={y + height / 2}
              textAnchor={index < 2 ? "end" : "start"} dominantBaseline="middle" fill="currentColor">
              {nodes[index].name}
            </text>
          </g>}
          link={({ sourceX, sourceY, targetX, targetY, sourceControlX, targetControlX, linkWidth, index }) =>
            <path d={`M${sourceX},${sourceY} C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
              stroke={chartColors[1]} fill="none" strokeWidth={linkWidth}
              strokeOpacity={active ? related(index) ? 1 : 0.18 : 0.55}
              onClick={() => choose(rows[index].key)} />}
           margin={{ top: 8, bottom: 8, left: 48, right: 64 }}>
          <Tooltip isAnimationActive={false} content={({ active, payload }) =>
            <ChartTooltip active={active} resolve={() => {
              const item = payload?.[0];
              return item && { name: String(item.name), items: [{ key: "volume", label: text("Water", "물 사용량"), value: item.value + " L" }] };
            }} />} />
        </Sankey>
      </ChartContainer>
    </ChartFrame>;
}
export const FlowLinks = { render: () => <WaterFlow /> };

export const SunburstLevels = {
  render: () => {
    const title = text("Collection by genre", "장르별 소장 도서");
    const tree = chartHierarchy({ name: title, children: [
      { name: text("Fiction", "소설"), fill: chartColors[0], children: [
        { name: text("Mystery", "추리"), value: 30 }, { name: text("Fantasy", "판타지"), value: 25 },
      ] },
      { name: text("Nonfiction", "비소설"), fill: chartColors[1], children: [
        { name: text("Travel", "여행"), value: 20 }, { name: text("History", "역사"), value: 15 },
      ] },
    ] });
    const groups = tree.children!;
    const branches = groups.map(group => ({ ...group, children: group.children!.map(c => ({
      ...c, parent: group.name, share: asPercent(100 * c.value / group.value),
    })) }));
    const series = groups.map(g => ({ key: g.name, label: g.name, mark: "bar" as const, color: g.fill! }));
    return <ChartFrame className={plotSize} heading={heading(title)} placement="end" series={series}
      description={text("Genre → subject · books · parent / all", "장르 → 주제 · 권수 · 상위 대비 / 전체 대비")}
      legend={<ChartLegend vertical series={series}
        value={s => groups.find(g => g.name === s.key)!.value} />}>
      <ChartContainer aria-label={title} alternative={exactRows(groups.flatMap(g => g.children!.map(c =>
        ({ name: g.name + " · " + c.name, value: c.value + " · " + asPercent(100 * c.value / g.value) + " / " + asPercent(100 * c.value / tree.value) }))))}>
        <SunburstChart data={{ ...tree, children: branches }} innerRadius={24} label={false} stroke="var(--color-surface)">
          <Tooltip isAnimationActive={false} content={({ active, payload }) =>
            <ChartTooltip active={active} resolve={() => {
              const item = payload?.[0];
              if (typeof item?.value !== "number") return null;
              const parent = item.payload?.parent;
              return { name: (parent ? parent + " / " : "") + item.name, items: [
                { key: "books", label: text("Books", "권수"), value: item.value },
                { key: "all", label: text("All", "전체 대비"), value: asPercent(100 * item.value / tree.value) },
                ...(parent ? [{ key: "parent", label: text("Parent", "상위 대비"), value: item.payload.share }] : []),
              ] };
            }} />} />
        </SunburstChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

function LinkedWindow() {
  const id = useId();
  const rows = data.map((r, i) => ({ ...r, key: String(i), orders: [2, 7, 5, 8, 4][i] }));
  const keys = rows.map(r => r.key);
  const range = useChartRange(keys);
  const picked = useChartMultiSelection(keys);
  const focus = useChartFocus();
  const active = rows.find(r => r.key === focus.active?.key);
  const visits = text("Visits", "방문");
  const orders = text("Orders", "주문");
  const title = text("Visits and orders", "방문과 주문");
  const day = (key: string) => rows.find(r => r.key === key)?.day ?? "";
  const window = rows.slice(range.start, range.end);
  const actions = <div className="flex flex-wrap gap-xs">
    <Button size="sm" variant="secondary" disabled={window.length < 2} onClick={() => range.zoom(2)}>{text("Zoom in", "확대")}</Button>
    <Button size="sm" variant="secondary" disabled={!range.start} onClick={() => range.pan(-1)}>{text("Earlier", "이전")}</Button>
    <Button size="sm" variant="secondary" disabled={range.end === rows.length} onClick={() => range.pan(1)}>{text("Later", "다음")}</Button>
    <Button size="sm" variant="secondary" onClick={() => { range.reset(); picked.clear(); focus.pin(null); focus.highlight(null); }}>
      {text("Reset", "초기화")}
    </Button>
  </div>;
  const markers = () => rows.filter(r => picked.selected.includes(r.key) || active?.key === r.key).map(r =>
    <ReferenceLine key={r.key} x={r.key} stroke="currentColor" strokeDasharray={active?.key === r.key ? undefined : "3 3"} />);
  return <ChartFrame heading={heading(title)} actions={actions} className={plotSize}
    description={text("Compare days with the buttons. The last selection stays in view.", "요일 버튼으로 비교하세요. 마지막 선택의 수치를 표시합니다.")}
    detail={<div className="grid gap-sm">
      <div className="flex flex-wrap gap-xs">{rows.map(r => <Button key={r.key} size="sm" aria-pressed={picked.selected.includes(r.key)}
        variant={picked.selected.includes(r.key) ? "primary" : "secondary"}
        onFocus={() => focus.highlight({ key: r.key })} onBlur={() => focus.highlight(null)}
        onPointerEnter={() => focus.highlight({ key: r.key })} onPointerLeave={() => focus.highlight(null)}
        onClick={() => { picked.toggle(r.key); focus.pin(picked.selected.includes(r.key) ? null : { key: r.key }); }}>
        {r.day}
      </Button>)}</div>
      <div role="status">{active ? active.day + " · " + visits + " " + active.visitors + " · " + orders + " " + active.orders :
        window[0].day + " – " + window[window.length - 1].day}</div>
      {exactRows(rows.map(r => ({ name: r.day, value: visits + " " + r.visitors + " · " + orders + " " + r.orders }))).content}
    </div>}>
    <div className="text-label-sm">{visits}</div>
    <ChartContainer height={190} aria-label={visits}>
      <LineChart data={rows} syncId={id} syncMethod="value" margin={{ top: 10, right: 20 }}>
        <XAxis dataKey="key" tickFormatter={day} /><YAxis width="auto" />
        <Line dataKey="visitors" name={visits} stroke={chartColors[0]} isAnimationActive={false} />
        {markers()}<Tooltip isAnimationActive={false} content={({ active, payload }) =>
          <ChartTooltip active={active} payload={payload} rows={rows} rowKey="key" label={r => r.day}
            series={[{ key: "visitors", color: chartColors[0], label: visits }]} />} />
        <Brush dataKey="day" ariaLabel={text("Select days", "요일 범위 선택")} height={32} {...range.brush} />
      </LineChart>
    </ChartContainer>
    <div className="mt-sm text-label-sm">{orders}</div>
    <ChartContainer height={150} aria-label={orders}>
      <BarChart data={rows} syncId={id} syncMethod="value">
        <XAxis dataKey="key" tickFormatter={day} /><YAxis width="auto" />
        <Bar dataKey="orders" name={orders} fill={chartColors[1]} isAnimationActive={false} />
        {markers()}<Tooltip isAnimationActive={false} content={({ active, payload }) =>
          <ChartTooltip active={active} payload={payload} rows={rows} rowKey="key" label={r => r.day}
            series={[{ key: "orders", color: chartColors[1], label: orders }]} />} />
      </BarChart>
    </ChartContainer>
  </ChartFrame>;
}
export const LinkedBrush = { render: () => <LinkedWindow /> };

function NativePlot() {
  const id = useId().replaceAll(":", "");
  const title = text("Water level", "수위 변화");
  const rows = data.map((d, i) => ({ ...d, uncertainty: [2, 1, 3, 2, 3][i] }));
  const series = chartSeries([{ key: "visitors", label: title, unit: "cm" }]);
  return <ChartFrame className={plotSize} heading={heading(title)} series={series}
    description={text("Shaded operating range · sample uncertainty in cm", "음영은 정상 범위 · 오차 막대는 측정 불확실성(cm)")}
    axisSummary="cm" footer={text("Source · illustrative readings", "출처 · 예시 측정값")}>
    <ChartContainer aria-label={title} responsive={false} unstyled alternative={exactRows(rows.map(r =>
      ({ name: r.day, value: r.visitors + " ± " + r.uncertainty + " cm" })))}>
      <LineChart data={rows} responsive style={{ width: "100%", height: 260 }} margin={{ top: 28, right: 18 }}>
        <defs><pattern id={id} patternUnits="userSpaceOnUse" width={7} height={7}>
          <path d="M0 7L7 0" stroke={chartColors[1]} />
        </pattern></defs>
        <XAxis dataKey="day" tick={{ fill: "currentColor" }} /><YAxis width="auto" unit=" cm" domain={[0, 40]} tick={{ fill: "currentColor" }} />
        <ReferenceArea y1={18} y2={24} fill={"url(#" + id + ")"} fillOpacity={0.35} />
        <ReferenceDot x={rows[3].day} y={30} r={6} fill={chartColors[1]} />
        <Line dataKey="visitors" name={title} isAnimationActive={false} stroke={chartColors[0]}>
          <ErrorBar dataKey="uncertainty" stroke="currentColor" width={4} />
          <LabelList dataKey="visitors" position="top" offset={20} fill="currentColor" />
        </Line>
        <Legend />
        <Tooltip content={({ active, activeIndex }) => <ChartTooltip active={active} activeIndex={activeIndex}
          rows={rows} series={[...series, { key: "uncertainty", label: "±", unit: "cm", color: chartColors[0] }]} label={r => r.day} />} />
      </LineChart>
    </ChartContainer>
  </ChartFrame>;
}
export const NativeLayers = { render: () => <NativePlot /> };

interface Folder {
  id: string; name: string; value: number; fill: string; children?: Folder[];
}
function FolderView({ radial }: { radial: boolean }) {
  const title = text("Library", "자료실");
  const groups: Folder[] = [text("Print", "인쇄물"), text("Digital", "전자 자료")].map((name, i) => {
    const children = [text("Books", "도서"), text("Journals", "저널")].map((label, j) =>
      ({ name: label, id: String(j), value: [[32, 18], [28, 12]][i][j], fill: chartColors[2 * i + j] }));
    return { name, id: String(i), value: children.reduce((n, x) => n + x.value, 0), fill: children[0].fill, children };
  });
  const root: Folder = { id: "all", name: title, value: groups.reduce((n, x) => n + x.value, 0), fill: "none", children: groups };
  const { node, trail, enter, up } = useChartDrill(root);
  const back = useRef<HTMLButtonElement>(null);
  const [selected, select] = useState<string>();
  const rows = node.children ?? [];
  const parentKeys = trail.slice(1).map(n => n.id);
  const itemKey = (id: string) => JSON.stringify([...parentKeys, id]);
  const leave = () => {
    select(undefined);
    up();
    requestAnimationFrame(() => nav.focus(JSON.stringify(parentKeys)));
  };
  const nav = useChartNavigation(rows.map(r => itemKey(r.id)), { onBack: node === root ? undefined : leave });
  const open = (id: string) => {
    const item = rows.find(c => c.id === id);
    if (!item) return;
    if (!item.children?.length) {
      select(previous => previous === id ? undefined : id);
      return;
    }
    select(undefined);
    enter(id);
    requestAnimationFrame(() => back.current?.focus());
  };
  const path = trail.map(n => n.name).join(" / ");
  const describe = (n: Folder) => n.value + " · " + (node === root ? "" : asPercent(100 * n.value / node.value) + " / ") + asPercent(100 * n.value / root.value);
  const display = rows.map(child => ({ name: child.name, id: child.id, fill: selected && selected !== child.id ? "color-mix(in srgb, " + child.fill + " 25%, transparent)" : child.fill, value: child.value }));
  return <ChartFrame className={plotSize} heading={heading(path)}
    actions={node !== root && <Button ref={back} size="sm" variant="secondary" onClick={leave}>{text("Up", "상위로")}</Button>}
    description={node === root ? text("Items · share of all", "수량 · 전체 대비") :
      text("Items · share of parent / all", "수량 · 상위 항목 대비 / 전체 대비")}
    detail={<ul className="grid gap-xs tabular-nums" data-chart-values="list">
      {rows.map(r => <li key={itemKey(r.id)} className="flex flex-wrap items-center justify-between gap-xs">
        <span className="inline-flex items-center gap-xs"><span aria-hidden className="size-icon-sm" style={{ background: r.fill }} />
        <Button {...nav.item(itemKey(r.id))} size="sm" variant={selected === r.id ? "primary" : "secondary"}
          aria-pressed={r.children ? undefined : selected === r.id} aria-description={describe(r)}
          onClick={() => open(r.id)}>{r.name}</Button></span><span>{describe(r)}</span>
      </li>)}
    </ul>}>
    <ChartContainer aria-label={path}>
      {radial ? <SunburstChart data={{ name: node.name, value: node.value, children: display }} innerRadius={36} ringPadding={3}
        onClick={item => open(item.id)} label={false}>
        <Tooltip formatter={(v, key) => [v, path + " / " + key]} />
      </SunburstChart> : <Treemap data={display} dataKey="value" nameKey="name" nodeGap={4} isAnimationActive={false}
        onClick={n => open(display[n.index]?.id)}
        content={({ x, y, width, height, index, depth }) => depth === 0 ? <g /> :
          <rect x={x} y={y} width={width} height={height} fill={display[index].fill} />}>
        <Tooltip />
      </Treemap>}
    </ChartContainer>
  </ChartFrame>;
}
export const FolderMap = { render: () => <FolderView radial={false} /> };
export const FolderRings = { render: () => <FolderView radial /> };

export const TargetGauge = {
  render: () => {
    const title = text("Quota used", "할당량 사용률");
    const used = 68;
    const color = chartThreshold([60, 90], [chartColors[2], chartColors[0], chartColors[1]], "currentColor");
    const rows = [{ name: title, value: used, fill: color(used) },
      { name: text("Available", "남은 용량"), value: 100 - used, fill: "var(--color-surface-muted)" }];
    return <ChartFrame className={plotSize} heading={heading(title)}
      summary={<strong data-chart-values="summary">{asPercent(used)}</strong>}
      footer={text("Thresholds at 60% and 90%", "단계별 기준 60% · 90%")}>
      <ChartContainer aria-label={title} height={176}>
        <PieChart>
          <Pie data={rows} dataKey="value" startAngle={180} endAngle={0} innerRadius="96%" outerRadius="130%" cy="82%" isAnimationActive={false} />
          <Tooltip formatter={v => v + "%"} />
        </PieChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const BulletTargets = {
  render: () => {
    const title = text("Output vs target", "목표 대비 생산량");
    const target = 80;
    const rows = [text("East", "동부"), text("West", "서부")].map((name, i) => ({ name, value: [68, 92][i] }));
    return <ChartFrame className={plotSize} heading={heading(title)} description={text("Target · 80 units", "목표 · 80개")}>
      <ChartContainer aria-label={title} height={148} alternative={exactRows(rows.map(r => ({ name: r.name, value: r.value + " / " + target })))}>
        <BarChart data={rows} layout="vertical" margin={{ right: 15 }}>
          <YAxis type="category" dataKey="name" width="auto" /><XAxis type="number" domain={[0, 100]} />
          <ReferenceArea x1={0} x2={100} fill="var(--color-surface-muted)" fillOpacity={1} />
          <Bar dataKey="value" barSize={18} fill={chartColors[0]} isAnimationActive={false} />
          <ReferenceLine x={target} stroke="currentColor" strokeWidth={3} zIndex={600} />
        </BarChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const Waterfall = {
  render: () => {
    const title = text("Inventory changes", "재고 변화");
    let total = 0;
    const rows = [28, 12, -9, 5].map((delta, i) => {
      const previous = total;
      total += delta;
      return { name: [text("Start", "시작"), text("In", "입고"), text("Out", "출고"), text("Return", "반품")][i],
        value: [Math.min(previous, total), Math.max(previous, total)], delta, total, fill: chartColors[delta < 0 ? 1 : 0] };
    });
    rows.push({ name: text("End", "최종"), value: [0, total], total, delta: 0, fill: chartColors[2] });
    return <ChartFrame className={plotSize} heading={heading(title)} summary={text("On hand · ", "현재 재고 · ") + total}>
      <ChartContainer aria-label={title} alternative={exactRows(rows.map(r => ({ name: r.name, value: String(r.total) })))}>
        <BarChart data={rows} margin={{ top: 24 }}><XAxis dataKey="name" /><YAxis width="auto" />
          <Bar dataKey="value" isAnimationActive={false}>
            <LabelList dataKey="total" position="top" fill="currentColor" />
          </Bar>
          <Tooltip content={({ active, activeIndex }) => <ChartTooltip active={active} activeIndex={activeIndex}
            rows={rows} label={r => r.name} series={[{ key: "total", label: text("On hand", "재고"), color: chartColors[0] }]} />} />
        </BarChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const Histogram = {
  render: () => {
    const title = text("Wait times", "대기 시간 분포");
    const waits = [0, 1, 2, 5, 6, 6, 7, 8, 10, 11, 13, 16, 18, 23];
    const rows = [0, 5, 10, 15, 20].map(start => ({ name: start + "–" + (start + 4),
      count: waits.filter(w => w >= start && w < start + 5).length }));
    return <ChartFrame className={plotSize} heading={heading(title)}
      description={text("Whole minutes · people in each interval", "분 단위 기록 · 구간별 인원")}>
      <ChartContainer aria-label={title} alternative={exactRows(rows.map(r => ({ name: r.name, value: String(r.count) })))}>
        <BarChart data={rows} barCategoryGap={0}><XAxis dataKey="name" /><YAxis width="auto" allowDecimals={false} />
          <Bar dataKey="count" name={text("People", "인원")} fill={chartColors[0]} stroke="var(--color-surface)" isAnimationActive={false} />
          <Tooltip />
        </BarChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

function Distribution({ candles = false }: { candles?: boolean }) {
  const title = candles ? text("Trading range", "거래 가격 범위") : text("Delivery time", "배송 소요 시간");
  const measures = candles ? text("Low / Open / Close / High · USD", "저가 / 시가 / 종가 / 고가 · 달러") :
    text("Min / Q1 / Median / Q3 / Max · hours", "최소 / 1사분위 / 중앙값 / 3사분위 / 최대 · 시간");
  // The caller supplies the summaries. Each bar spans the complete low–high interval.
  const rows = data.map(({ day }, i) => {
    const [low, first, mid, last, high] = [[8, 11, 14, 16, 21], [10, 15, 17, 19, 20], [7, 9, 12, 15, 18],
      [12, 13, 15, 18, 24], [9, 11, 14, 20, 25]][i];
    const down = candles && i % 2 === 1;
    return { name: day, value: [low, high], low, first, mid, last, high, down,
      label: (candles ? [low, down ? last : first, down ? first : last, high] : [low, first, mid, last, high]).join(" / ") };
  });
  return <ChartFrame className={plotSize} heading={heading(title)} description={measures}>
    <ChartContainer aria-label={title} alternative={exactRows(rows.map(r => ({ name: r.name, value: r.label })))}>
      <BarChart data={rows} margin={{ top: 8 }}>
        <XAxis dataKey="name" /><YAxis width="auto" domain={[0, 30]} />
        <Bar dataKey="value" maxBarSize={32} isAnimationActive={false}
          shape={({ x, y, width, height, index }) => {
            const r = rows[index];
            const center = x + width / 2;
            const project = (n: number) => y + height * (r.high - n) / (r.high - r.low);
            const color = chartColors[r.down ? 1 : 0];
            return <g stroke={color} strokeWidth={2}>
              <line x1={center} x2={center} y1={y} y2={y + height} />
              <rect x={x} width={width} y={project(r.last)} height={project(r.first) - project(r.last)}
                fill={r.down ? color : "var(--color-surface)"} />
              {!candles && [r.low, r.mid, r.high].map(n => <line key={n} x1={x} x2={x + width} y1={project(n)} y2={project(n)} />)}
            </g>;
          }} />
        <Tooltip formatter={(_, __, entry) => [entry.payload.label, measures]} />
      </BarChart>
    </ChartContainer>
  </ChartFrame>;
}
export const BoxPlot = { render: () => <Distribution /> };
export const PriceCandles = { render: () => <Distribution candles /> };

export const ScheduleRanges = {
  render: () => {
    const title = text("Studio schedule", "작업실 일정");
    const rows = [text("Setup", "준비"), text("Shoot", "촬영"), text("Edit", "편집")].map((name, i) =>
      ({ name, value: [[9, 11], [11, 14], [13, 17]][i] }));
    return <ChartFrame className={plotSize} heading={heading(title)} axisSummary={text("Local time", "현지 시각")}>
      <ChartContainer aria-label={title} alternative={exactRows(rows.map(r => ({ name: r.name, value: r.value.map(n => hour(String(n))).join("–") })))}>
        <BarChart layout="vertical" data={rows} margin={{ right: 22 }}>
          <XAxis type="number" domain={[8, 18]} tickFormatter={hour} /><YAxis type="category" dataKey="name" width="auto" />
          <Bar dataKey="value" fill={chartColors[0]} isAnimationActive={false} />
          <Tooltip formatter={v => [Array.isArray(v) ? v.map(n => hour(String(n))).join("–") : String(v), text("Time", "시간")]} />
        </BarChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const Lollipop = {
  render: () => {
    const title = text("Daily visitors", "일별 방문자");
    return <ChartFrame className={plotSize} heading={heading(title)}>
      <ChartContainer aria-label={title} alternative={exactRows(data.map(d => ({ name: d.day, value: String(d.visitors) })))}>
        <BarChart data={data} margin={{ top: 12 }}><XAxis dataKey="day" /><YAxis width="auto" />
          <Bar dataKey="visitors" isAnimationActive={false} shape={({ x, y, width, height }) =>
            <g fill={chartColors[0]}><rect x={x + width / 2 - 1} y={y} width={2} height={height} />
              <circle cx={x + width / 2} cy={y} r={6} /></g>} />
        </BarChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const StreamLayers = {
  render: () => {
    const title = text("Listening over time", "요일별 청취량");
    const rows = data.map((d, i) => ({ ...d, radio: [7, 16, 9, 5, 10][i] }));
    const labels = [text("Music", "음악"), text("Radio", "라디오")];
    return <ChartFrame className={plotSize} heading={heading(title)}
      description={text("Minutes · compare layer thickness", "단위 분 · 각 영역의 두께를 비교하세요.")}>
      <ChartContainer aria-label={title} alternative={exactRows(rows.map(d => ({ name: d.day,
        value: labels[0] + " " + d.visitors + " · " + labels[1] + " " + d.radio })))}>
        <AreaChart data={rows} stackOffset="wiggle" margin={{ right: 12, left: 12, top: 12 }}>
          <XAxis dataKey="day" /><YAxis hide domain={["dataMin", "dataMax"]} />
          {["visitors", "radio"].map((key, i) => <Area key={key} dataKey={key} name={labels[i]} stackId="audio"
            isAnimationActive={false} stroke={chartColors[i]} fill={chartColors[i]} fillOpacity={0.65} />)}
          <Legend /><Tooltip />
        </AreaChart>
      </ChartContainer>
    </ChartFrame>;
  },
};

export const CalendarHeatmap = {
  render: () => {
    const title = text("February 2026 · reading minutes", "2026년 2월 · 독서 시간(분)");
    const shades = [15, 38, 62, 88].map(n => "color-mix(in srgb, " + chartColors[0] + " " + n + "%, transparent)");
    const thresholds = [10, 20, 30];
    const shade = chartThreshold(thresholds, shades, "transparent");
    const days = Array.from({ length: 28 }, (_, i) => ({ date: i + 1, minutes: (i * 13) % 41 }));
    return <ChartFrame className="max-w-(--container-sm)" heading={heading(title)}
      legend={<ChartScaleLegend label={text("Minutes", "분")} stops={[0, ...thresholds]} format={n => n + "+"}
        mark={n => <span className="block size-icon-sm" style={{ background: shade(n) }} />} />}>
      <ol data-chart-values="list" className="grid grid-cols-7 gap-2xs text-center text-label-sm tabular-nums">
        {days.map(d => <li key={d.date}>
          <span className="block text-fg-subtle">{d.date}</span>
          <span className="block h-sm" style={{ background: shade(d.minutes) }} />
          {d.minutes}
        </li>)}
      </ol>
    </ChartFrame>;
  },
};

const weekdays = data.map((r, i) => ({ ...r, id: ["mon", "tue", "wed", "thu", "fri"][i] }));

function CursorDemo() {
  const [native, setNative] = useState(false);
  const [reverse, setReverse] = useState(false);
  const rows = reverse ? [...weekdays].reverse() : weekdays;
  const cursor = useChartCursor(rows.map(r => r.id));
  const row = rows[cursor.index];
  const title = text("Visits by weekday", "요일별 방문 수");
  const value = row.day + " · " + row.visitors + text(" visits", "회");
  return <ChartFrame className={plotSize} heading={heading(title)}
    actions={<div className="inline-flex flex-wrap gap-xs">
      <Button size="sm" variant="secondary" aria-pressed={native} onClick={() => setNative(!native)}>
        {text("Chart sizing", "차트 자체 크기 조절")}
      </Button>
      <Button size="sm" variant="secondary" aria-pressed={reverse} onClick={() => setReverse(!reverse)}>
        {text("Reverse order", "역순")}
      </Button>
    </div>}
    detail={<label className="grid gap-xs" data-chart-values="cursor">
      <span className="tabular-nums">{value}</span>
      <input {...cursor.input} aria-label={text("Explore weekdays", "요일 탐색")} aria-valuetext={value}
        className="w-full min-h-control-sm accent-current" />
    </label>}>
    <ChartContainer aria-label={title} responsive={native ? false : { height: 220 }}>
      <BarChart data={rows} accessibilityLayer={false} responsive={native}
        style={native ? { width: "100%", height: 220 } : undefined}>
        <XAxis dataKey="day" /><YAxis width="auto" />
        <Bar dataKey="visitors" fill={chartColors[0]} isAnimationActive={false}
          onClick={(_, i) => cursor.select(rows[i].id)} />
        <ReferenceLine x={row.day} stroke="currentColor" strokeDasharray="4 2" />
      </BarChart>
    </ChartContainer>
  </ChartFrame>;
}

export const PersistentCursor = { render: () => <CursorDemo /> };

const TransitionPlot = memo(function TransitionPlot({ revision }: { revision: number }) {
  const rows = weekdays.map((r, i) => ({ ...r, visitors: weekdays[(i + revision) % weekdays.length].visitors }));
  return <ChartContainer aria-label={text("Visits by weekday", "요일별 방문 수")} height={220}
    alternative={exactRows(rows.map(r => ({ name: r.day, value: String(r.visitors) })))}>
    <BarChart data={rows}>
      <XAxis dataKey="day" /><YAxis width="auto" domain={[0, 40]} />
      <Bar dataKey="visitors" fill={chartColors[0]} name={text("Visits", "방문")}
        animationMatchBy={matchByDataKey("id")} animationBegin={0} animationDuration={850} isAnimationActive="auto" />
      <Tooltip isAnimationActive={false} />
    </BarChart>
  </ChartContainer>;
});

function MotionUpdatesDemo() {
  const [revision, setRevision] = useState(0);
  const [counts, count] = useState({ scheduled: 0, finished: 0, cancelled: 0, failed: 0 });
  const [controller] = useState(() => createChartMotion(({ phase }) => {
    count(previous => ({ ...previous, [phase]: previous[phase] + 1 }));
  }));
  const active = counts.scheduled - counts.finished - counts.cancelled - counts.failed;
  return <ChartFrame className={plotSize} heading={heading(text("Visits over time", "요일별 방문 변화"))}
    description={text("Update again during a transition to interrupt it.", "전환 중에 다시 갱신하면 이전 동작이 중단됩니다.")}
    actions={<Button size="sm" variant="secondary" onClick={() => setRevision(r => r + 1)}>{text("Update data", "데이터 갱신")}</Button>}
    summary={<span role="status">{text("Monday", "월요일")} · {weekdays[revision % weekdays.length].visitors}{text(" visits", "회")}</span>}
    footer={<div className="flex flex-wrap gap-sm tabular-nums">
      <span>{text("Running", "진행")} {active}</span>
      <span>{text("Finished", "완료")} {counts.finished}</span>
      <span>{text("Cancelled", "중단")} {counts.cancelled}</span>
      {counts.failed > 0 && <span>{text("Failed", "실패")} {counts.failed}</span>}
    </div>}>
    <AnimationControllerProvider value={controller}>
      <TransitionPlot revision={revision} />
    </AnimationControllerProvider>
  </ChartFrame>;
}
export const MotionUpdates = { render: () => <MotionUpdatesDemo /> };
