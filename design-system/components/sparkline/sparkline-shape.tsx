import type { SparkPlot } from "./sparkline";

export function sparkShape({ curve = "linear", area = false, baseline }: {
  curve?: "linear" | "step" | "smooth";
  area?: boolean;
  baseline?: number;
} = {}) {
  return ({ points, low, y }: SparkPlot) => {
    const floor = y(baseline ?? low);
    let line = "", shade = "", start = 0;
    const ends = points.map((point, i) => {
      if (!point) return null;
      const previous = points[i - 1];
      const xy = point.x + " " + point.y;
      let segment = "M" + xy;
      if (!previous) start = point.x;
      else if (curve === "step") segment = "H" + point.x + "V" + point.y;
      else if (curve === "smooth") {
        const mid = (previous.x + point.x) / 2;
        segment = "C" + mid + " " + previous.y + " " + mid + " " + point.y + " " + xy;
      } else segment = "L" + xy;
      line += segment;
      if (area) shade += segment;
      if (points[i + 1]) return null;
      if (area) shade += "V" + floor + "H" + start + "Z";
      return <circle key={i} cx={point.x} cy={point.y} r="2" />;
    });
    return <>
      {area && <path d={shade} fillOpacity={0.18} />}
      <path d={line} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none" />
      {ends}
    </>;
  };
}
