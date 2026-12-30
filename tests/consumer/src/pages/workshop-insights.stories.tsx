import { useState } from "react";
import { LineChart, Line, XAxis, YAxis } from "recharts";
import { sample } from "@/lib/sample";
import { DatePicker } from "@/components/ui/date-picker";
import { useFormat } from "@/components/ui/pottery-provider";
import { PageShell } from "@/components/ui/page-shell";
import { Sidebar, SidebarContent, SidebarGroup, SidebarItem } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ChartContainer, chartColors } from "@/components/ui/chart";
import { useChartNavigation } from "@/components/ui/chart-navigation";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";

const t = (en: string, ko: string) => sample({ en, ko });
export default { title: "Pages/Workshop insights", component: ChartContainer };

function AttendanceExample() {
  const [compare, show] = useState(true);
  const points = [
    { day: t("Mon", "월"), morning: 8, evening: 4 },
    { day: t("Tue", "화"), morning: null, evening: 0 },
    { day: t("Wed", "수"), morning: 5, evening: 9 },
  ];
  const series = ([
    { key: "morning", label: t("AM", "오전") },
    { key: "evening", label: t("PM", "오후") },
  ] as const).filter(s => compare || s.key === "morning");
  const cells = points.flatMap((point, row) => series.flatMap(({ key, label }, column) => {
    const value = point[key];
    return value === null ? [] : [{ row, column, id: row + key, name: [point.day, label, value].join(" ") }];
  }));
  const nav = useChartNavigation(cells.map(cell => cell.id));
  const [selected, choose] = useState("");
  const title = t("Attendance by session", "시간대별 출석 인원");
  return <section className="grid grid-cols-1 gap-sm sm:p-sm">
    <h2 className="text-lg font-semibold">{title}</h2>
    <Button className="justify-self-start" aria-pressed={compare}
      onClick={() => { show(!compare); if (selected.endsWith("evening")) choose(""); }}>
      {t("Compare PM", "오후 비교")}
    </Button>
    <div className="hidden md:block">
      <ChartContainer aria-label={title}>
        <LineChart data={points} accessibilityLayer={false}>
          <XAxis dataKey="day" /><YAxis width="auto" />
          {series.map(({ key, label }, i) => <Line key={key} dataKey={key} name={label}
            stroke={chartColors[i]} dot={i === 0} strokeDasharray={i ? "5 3" : undefined} connectNulls={false} isAnimationActive={false} />)}
        </LineChart>
      </ChartContainer>
      <p>{compare ? t("Dots · AM, dashed · PM", "점 · 오전, 점선 · 오후") : t("AM", "오전")}</p>
    </div>
    <p>{t("Use ↑ ↓ for days and ← → for sessions. A dash means no record.", "↑ ↓로 요일을, ← →로 시간대를 옮깁니다. 대시는 해당 시간대의 기록이 없다는 뜻입니다.")}</p>
    <Table aria-label={title} density="compact" layout="fixed" className="max-sm:[&_th]:px-1! max-sm:[&_td]:px-1!">
      <TableHeader><TableRow><TableHead scope="col">{t("Day", "요일")}</TableHead>
        {series.map(s => <TableHead scope="col" key={s.key}>{s.label}</TableHead>)}
      </TableRow></TableHeader>
      <TableBody>{points.map((point, row) => <TableRow key={point.day}>
        <TableHead scope="row">{point.day}</TableHead>
        {series.map(({ key }, column) => {
          const cell = cells.find(c => c.id === row + key);
          if (!cell) return <TableCell key={key}>—</TableCell>;
          const item = nav.item(cell.id);
          return <TableCell key={key}>
            <Button {...item} variant="ghost" size="sm" aria-label={cell.name} aria-pressed={selected === cell.id}
              onClick={() => choose(selected === cell.id ? "" : cell.id)}
              onKeyDown={event => {
                if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                const arrow = event.key;
                if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(arrow)) return item.onKeyDown(event);
                event.preventDefault();
                const next = cells.filter(c => arrow === "ArrowUp" ? c.column === column && c.row < row
                  : arrow === "ArrowDown" ? c.column === column && c.row > row
                  : arrow === "ArrowLeft" ? c.row === row && c.column < column : c.row === row && c.column > column);
                const target = next.at(arrow === "ArrowUp" || arrow === "ArrowLeft" ? -1 : 0);
                if (target) nav.focus(target.id);
              }}>{point[key]}</Button>
          </TableCell>;
        })}
      </TableRow>)}</TableBody>
    </Table>
    <p role="status">{cells.find(cell => cell.id === selected)?.name}</p>
  </section>;
}

// Availability is supplied by the venue. Never infer an instant from an ambiguous clock reading.
const slots: Record<string, string[]> = {
  "2026-03-08": ["2026-03-08T06:30:00Z", "2026-03-08T07:30:00Z"],
  "2026-11-01": ["2026-11-01T05:30:00Z", "2026-11-01T06:30:00Z", "2026-11-02T01:30:00Z"],
};

function ReservationsExample() {
  const [date, change] = useState<Date | undefined>(new Date(2026, 10, 1));
  const [instant, select] = useState("");
  const day = date ? [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, "0")).join("-") : "";
  const local = useFormat({ timeZone: "Asia/Seoul" });
  const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit",
    timeZone: "America/New_York", timeZoneName: "shortOffset" });
  const label = t("Class date in New York", "뉴욕 수업일");
  return <form className="grid grid-cols-1 gap-sm sm:p-md wrap-anywhere" onSubmit={event => event.preventDefault()}>
    <h2>{label}</h2>
    <DatePicker required directInput name="day" aria-label={label} value={date}
      onChange={value => { change(value); select(""); }} />
    <p>{t("Try March 8 or November 1, 2026. Check the offset when the clock repeats an hour.",
      "2026년 3월 8일 또는 11월 1일을 선택하세요. 같은 시각이 두 번 나오면 시차를 확인하세요.")}</p>
    <fieldset className="grid min-w-0 gap-xs">
      <legend>{t("Available times in New York", "뉴욕 기준 예약 가능 시각")}</legend>
      {slots[day]?.map(iso => <label key={iso} className="flex min-h-touch items-center gap-xs">
        <input type="radio" name="instant" value={iso} checked={instant === iso} onChange={() => select(iso)} />
        {clock.format(new Date(iso))}
      </label>) ?? <p>{t("No times available", "예약 가능한 시각이 없습니다")}</p>}
    </fieldset>
    <output>{instant && t("Seoul · ", "서울 · ") + local.dateTime(new Date(instant))}</output>
  </form>;
}

function NavigationExample() {
  const [current, setCurrent] = useState("classes");
  const destinations = [
    { id: "classes", title: t("Classes", "수업"), body: t("Clay · 8 seats", "도예 · 8석") },
    { id: "bookings", title: t("Bookings", "예약"), body: t("3 confirmed", "3건 확정") },
  ];
  const active = destinations.find(d => d.id === current)!;
  return <PageShell title={active.title} sidebar={<Sidebar>
    <SidebarContent aria-label={t("Workshop", "공방")}>
      <SidebarGroup label={t("Workshop", "공방")}>
        {destinations.map(d => <SidebarItem key={d.id} href={"#" + d.id} active={current === d.id}
          onClick={event => { event.preventDefault(); setCurrent(d.id); }}>{d.title}</SidebarItem>)}
      </SidebarGroup>
    </SidebarContent>
  </Sidebar>}>
    <p id={current} role="status">{active.body}</p>
  </PageShell>;
}

export const Attendance = { render: () => <AttendanceExample /> };
export const Reservations = { render: () => <ReservationsExample /> };
export const Navigation = { render: () => <NavigationExample /> };
