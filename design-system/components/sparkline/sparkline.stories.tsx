import { useState } from "react";
import { sparkShape } from "@/components/ui/sparkline-shape";
import { sparkMarks, sparkTrend } from "@/components/ui/sparkline-marks";
import { SparkCursor } from "@/components/ui/sparkline-cursor";
import { Sparkline, MiniBar } from "@/components/ui/sparkline";
import { sample } from "@/lib/sample";

export default { title: "Data Display/Sparkline", component: Sparkline };

const values = [12, 24, 18, null, 32, 28, 36];
export const TrendWithGap = {
  render: () => <div className="flex flex-wrap items-center gap-sm text-body-sm">
    <span>{sample({ en: "Visits · 7 days", ko: "방문 수 · 7일" })}</span>
    <Sparkline values={values} aria-label={sample({ en: "12, 24, 18, no data, 32, 28, 36", ko: "12, 24, 18, 자료 없음, 32, 28, 36" })} />
    <strong>36</strong>
  </div>,
};
export const SignedMiniBars = {
  render: () => <div className="flex flex-wrap items-center gap-sm text-body-sm">
    <span>{sample({ en: "Daily change", ko: "일별 변화" })}</span>
    <MiniBar values={[-4, 2, 6, -2, 3, 5]} aria-label="−4, +2, +6, −2, +3, +5" />
    <strong>+5</strong>
  </div>,
};

const series = [12, 24, 18, 27, null, 24, 30, 28, 36];
const label = () => sample({ en: "12, 24, 18, 27, missing, 24, 30, 28, 36", ko: "12, 24, 18, 27, 결측, 24, 30, 28, 36" });
export const SmoothArea = {
  render: () => <div className="flex flex-wrap items-center gap-sm text-body-sm">
    <span>{sample({ en: "Weekly signups", ko: "주간 가입자" })}</span>
    <Sparkline values={series} aria-label={label()} domain={[0, 40]} width={153} height={48}
      draw={sparkShape({ curve: "smooth", area: true })}
      color={sparkTrend(series, { up: "var(--color-graphic-1)", down: "var(--color-graphic-2)", flat: "currentColor" })} />
    <strong>12 → 36</strong>
  </div>,
};
export const StepExtremes = {
  render: () => <div className="flex flex-wrap items-center gap-sm text-body-sm">
    <span>{sample({ en: "Seats · target 25", ko: "좌석 · 목표 25" })}</span>
    <Sparkline values={series} aria-label={label()} domain={[0, 40]} width={153} height={48}
      draw={sparkShape({ curve: "step" })} overlay={sparkMarks({ extrema: true, reference: 25 })} />
    <strong>12–36</strong>
  </div>,
};

function Inspect({ bars = false }: { bars?: boolean }) {
  const [selected, setSelected] = useState(3);
  const rows = bars ? [-4, 2, null, 6, -2, 3, 5] : series;
  const Plot = bars ? MiniBar : Sparkline;
  const format = (i: number, v: number) => sample({ en: "Day " + (i + 1), ko: (i + 1) + "일" }) + " · " + v;
  const name = sample({ en: "Daily change", ko: "일별 변화" });
  return <div className="grid gap-xs pt-lg text-body-sm">
    <div className="flex flex-wrap items-center gap-sm">
      <SparkCursor aria-label={name} values={rows} format={format} selected={selected} onSelect={setSelected} bars={bars}>
        {active => <Plot values={rows} aria-label={name} width={153} height={48} overlay={sparkMarks({ active })} />}
      </SparkCursor>
      <strong>{sample({ en: "Selected", ko: "선택" })} · {format(selected, rows[selected]!)}</strong>
    </div>
    <span className="text-fg-subtle">{sample({ en: "Tap a point or use arrows and Enter.", ko: "지점을 누르거나 방향키로 이동한 뒤 Enter로 선택하세요." })}</span>
  </div>;
}
export const SelectableTrend = { render: () => <Inspect /> };
export const SelectableBars = { render: () => <Inspect bars /> };
