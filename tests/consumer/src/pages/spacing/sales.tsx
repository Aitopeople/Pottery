import { useId, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Layers3 } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { ChartContainer } from "@/components/ui/chart";
import { Grid, GridItem } from "@/components/ui/grid";
import { PageShell } from "@/components/ui/page-shell";
import { Sparkline } from "@/components/ui/sparkline";
import { useLabels } from "@/components/ui/pottery-provider";

const days = [124, 161, 115, 180, 194, 175, 164, 158, 190, 171, 227, 246, 201, 234,
  161, 208, 198, 240, 225, 260, 241, 208, 265, 243, 302, 284, 319, 355]
  .map((sales, i) => ({ date: "6/" + (i + 1), sales, orders: Math.round(sales / (4 + (i % 4) * 0.38)) }));
const money = (n: number) => "₩" + Math.round(n * 10000).toLocaleString("en-US");
function totals(data: typeof days) {
  const sales = data.reduce((n, d) => n + d.sales, 0);
  const orders = data.reduce((n, d) => n + d.orders, 0);
  return [sales, orders, sales / orders];
}

export function Sales() {
  const [period, choose] = useState(14);
  const id = useId();
  const copy = useLabels({
    ko: { title: "매출 현황", tag: "예시 데이터", periods: ["7일", "14일"], names: ["총매출", "주문 수", "평균 주문액"],
      chart: "일별 매출", unit: "만원", channel: "채널별 매출", sources: ["온라인 스토어", "오프라인 매장", "파트너몰"],
      diff: "직전 기간 대비", data: "날짜별 매출 보기", orders: "건", quantity: "기간 선택" },
    en: { title: "Sales overview", tag: "Sample data", periods: ["7 days", "14 days"], names: ["Revenue", "Orders", "Average order"],
      chart: "Daily revenue", unit: "10k KRW", channel: "Sales by channel", sources: ["Online store", "Retail stores", "Partners"],
      diff: "vs. prior period", data: "Daily sales data", orders: "", quantity: "Select period" },
  });
  const data = days.slice(-period);
  const current = totals(data);
  const previous = totals(days.slice(-period * 2, -period));
  const channels = period === 7 ? [54, 32, 14] : [58, 24, 18];
  const colors = ["#345fe5", "#13a695", "#e49c35"];
  return <PageShell width="wide" gutter="clamp(1rem, 4.2vw, 5rem)" sectionGap={{ base: "group", md: "lg" }}
    className="spacing-demo sales-page">
    <header className="demo-mast"><strong><Layers3 aria-hidden size={24}/> Folio</strong><span>{copy.tag}</span></header>
    <div className="sales-heading">
      <div><h1>{copy.title}</h1><p>2026. 06. {29 - period} — 06. 28</p></div>
      <div role="group" aria-label={copy.quantity} className="sales-period">
        {[7, 14].map((n, i) => <Button key={n} unstyled aria-pressed={period === n} onClick={() => choose(n)}>{copy.periods[i]}</Button>)}
      </div>
    </div>
    <Grid data-guide="sales" columns={{ base: 4, md: 12 }} gap={{ base: "sm", md: "group", lg: "lg" }}>
      {copy.names.map((name, i) => {
        const delta = (current[i] / previous[i] - 1) * 100;
        const Arrow = delta > 0 ? ArrowUpRight : ArrowDownRight;
        return <GridItem key={name} span={{ base: i ? 2 : 4, md: 4 }} className="sales-panel kpi">
          <h2>{name}</h2>
          <strong>{i === 1 ? current[i] + copy.orders : money(current[i])}</strong>
          <div className="kpi-line">
            <span className={delta > 0 ? "gain" : "loss"}><Arrow aria-hidden size={16}/>{delta > 0 ? "+" : ""}{delta.toFixed(1)}%</span>
            <Sparkline values={data.map(d => totals([d])[i])} aria-label={name} color={colors[i]} width={86} height={28} />
          </div>
        </GridItem>;
      })}
      <GridItem span={{ base: 4, md: 7, lg: 8 }} className="sales-panel revenue">
        <div className="chart-label"><h2>{copy.chart}</h2><span>{copy.unit}</span></div>
        <ChartContainer aria-label={copy.chart} height={216} alternative={{ label: copy.data,
          content: <ol>{data.map(d => <li key={d.date}>{d.date} · {money(d.sales)}</li>)}</ol> }}>
          <AreaChart data={data} margin={{ left: 0, right: 14, top: 8, bottom: 0 }}>
            <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={colors[0]} stopOpacity={0.24}/><stop offset="100%" stopColor={colors[0]} stopOpacity={0.01}/>
            </linearGradient></defs>
            <CartesianGrid vertical={false} strokeDasharray="3 4"/>
            <XAxis dataKey="date" axisLine={false} tickLine={false} minTickGap={22} tickMargin={10}/>
            <YAxis axisLine={false} tickLine={false} width={36} domain={[0, 400]}/>
            <Tooltip formatter={v => money(Number(v))}/>
            <Area type="monotone" name={copy.names[0]} dataKey="sales" stroke={colors[0]} strokeWidth={3} fill={`url(#${id})`} isAnimationActive={false}/>
          </AreaChart>
        </ChartContainer>
      </GridItem>
      <GridItem span={{ base: 4, md: 5, lg: 4 }} className="sales-panel channel">
        <h2>{copy.channel}</h2>
        <div aria-hidden="true" className="parts">{channels.map((v, i) =>
          <span key={i} style={{ flex: v, background: colors[i] }}/>)}</div>
        {copy.sources.map((title, i) => <div className="channel-row" key={title}>
          <div><span style={{ background: colors[i] }}/>{title}</div>
          <strong>{channels[i]}%</strong>
        </div>)}
      </GridItem>
    </Grid>
    <p className="sales-note">{copy.diff} · {copy.tag}</p>
  </PageShell>;
}
