import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer, chartColors } from "@/components/ui/chart";
import { sample } from "@/lib/sample";

const data = [
  { day: sample({ en: "Mon", ko: "월" }), orders: 18 },
  { day: sample({ en: "Tue", ko: "화" }), orders: 24 },
  { day: sample({ en: "Wed", ko: "수" }), orders: 21 },
  { day: sample({ en: "Thu", ko: "목" }), orders: 30 },
  { day: sample({ en: "Fri", ko: "금" }), orders: 27 },
];

export default { title: "Data Display/Chart", component: ChartContainer };

export const Bars = {
  render: () => (
    <ChartContainer aria-label={sample({ en: "Orders by weekday", ko: "요일별 주문 수" })} className="max-w-[28rem]">
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width={32} />
        <Tooltip cursor={{ fill: "var(--color-surface-muted)" }} />
        <Bar dataKey="orders" name={sample({ en: "Orders", ko: "주문" })} fill={chartColors[0]} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  ),
};
