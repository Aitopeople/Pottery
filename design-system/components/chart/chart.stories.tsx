import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer, chartColors } from "@/components/ui/chart";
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
    <ChartContainer aria-label={sample({ en: "Visitors by weekday", ko: "요일별 방문자 수" })} className="max-w-[28rem]">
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
