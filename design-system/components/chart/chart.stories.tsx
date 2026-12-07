import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer, chartColors } from "@/components/ui/chart";

const data = [
  { day: "월", orders: 18 },
  { day: "화", orders: 24 },
  { day: "수", orders: 21 },
  { day: "목", orders: 30 },
  { day: "금", orders: 27 },
];

export default { title: "Data Display/Chart", component: ChartContainer };

export const Bars = {
  render: () => (
    <ChartContainer aria-label="요일별 주문 수" className="max-w-[28rem]">
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width={32} />
        <Tooltip cursor={{ fill: "var(--color-surface-muted)" }} />
        <Bar dataKey="orders" name="주문" fill={chartColors[0]} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  ),
};
