import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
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
const amount = (value: number | null) => value === null ? sample({ en: "No data", ko: "자료 없음" }) : formatNumber(value);

// One series definition drives the marks, legend, tooltip and column headings.
function ViewsComparison() {
  const months = sample({ en: ["Jul", "Aug", "Sep", "Oct", "Nov"], ko: ["7월", "8월", "9월", "10월", "11월"] });
  const rows = [
    { views: 420_000, downloads: 90_000 }, { views: 560_000, downloads: 0 },
    { views: 485_000, downloads: null }, { views: 705_000, downloads: 130_000 },
    { views: 655_000, downloads: 65_000 },
  ].map((row, i) => ({ ...row, month: months[i] }));
  const series = [
    { key: "views", label: sample({ en: "Views", ko: "조회" }), color: chartColors[0], dash: undefined },
    { key: "downloads", label: sample({ en: "Downloads", ko: "다운로드" }), color: chartColors[1], dash: "6 4" },
  ] as const;
  return (
    <div className="@container/views flex min-w-0 max-w-(--container-md) flex-col gap-sm text-body-sm">
      <h2 className="text-heading-sm font-semibold wrap-anywhere">{comparison()}</h2>
      <ul className="flex flex-wrap gap-md">
        {series.map(line => (
          <li key={line.key} className="flex items-center gap-xs">
            <svg aria-hidden width="32" height="8">
              <path d="M0 4h32" strokeWidth="2" stroke={line.color} strokeDasharray={line.dash} className="forced-colors:stroke-current" />
            </svg>
            {line.label}
          </li>
        ))}
      </ul>
      <ChartContainer aria-label={comparison()} className="px-xs @max-[16rem]/views:[&_.recharts-xAxis-tick-labels>g:nth-child(even)]:hidden">
        <LineChart data={rows} accessibilityLayer aria-label={comparison()} margin={{ right: 30, top: 8, bottom: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} interval={0} tickMargin={20} height={56} />
          <YAxis tickFormatter={n => formatCompact(n)} width="auto" axisLine={false} tickLine={false} />
          <Tooltip filterNull={false} isAnimationActive={false} content={({ active, label }) => {
            const row = rows.find(r => r.month === label);
            return active && row ? (
              <div role="status" aria-label={row.month} className="rounded-md border border-line bg-surface-floating p-xs text-fg shadow-hint">
                <strong>{row.month}</strong>
                {series.map(line => <p key={line.key}>{line.label} · {amount(row[line.key])}</p>)}
              </div>
            ) : null;
          }} />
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
            <TableRow key={row.month}>
              <TableHead scope="row">{row.month}</TableHead>
              {series.map(line => <TableCell key={line.key} align="right">{amount(row[line.key])}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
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
