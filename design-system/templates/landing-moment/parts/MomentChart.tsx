import type { MomentLandingContent } from "./types";
import { Water } from "./Water";

const SAMPLES = 80;
/** Room left under the lowest point, and the share of the height the highest one takes, in percent. */
const FLOOR = 96;
const RISE = 93;

/**
 * The curve itself is the picture: water below it, the page above, and the moment marked where it falls. On a tall
 * screen it keeps its shape at the bottom, so the dip stays wide enough for the marks.
 */
export function MomentChart({ chart }: { chart: MomentLandingContent["chart"] }) {
  const { from, to, level, marks } = chart;
  const x = (hour: number) => ((hour - from) / (to - from)) * 100;
  const y = (hour: number) => FLOOR - level(hour) * RISE;
  const curve = Array.from({ length: SAMPLES + 1 }, (_, i) => from + ((to - from) * i) / SAMPLES).map((hour) => `${x(hour).toFixed(2)},${y(hour).toFixed(2)}`).join(" L");
  const [moment, reason] = marks;
  return (
    // Under the headline on a narrow screen; from md the headline stands in the dip.
    <div className="relative mt-auto h-[20rem] shrink-0 overflow-clip md:absolute md:inset-x-0 md:bottom-0 md:-z-10 md:h-full md:max-h-[62.5vw]">
      <Water />
      {/* A pixel past every edge, so no line of water shows around the page's surface. */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute -inset-px h-[calc(100%+2px)] w-[calc(100%+2px)] max-w-none">
        <path d={`M0,-2 L${curve} L100,-2 Z`} className="fill-surface" />
      </svg>
      <div className="absolute" style={{ left: `${x(reason.hour)}%`, top: `${y(reason.hour)}%` }}>
        <p className="absolute start-0 bottom-0 w-max border-s border-fg ps-sm pb-md text-start max-md:hidden">
          <span className="block text-heading-sm font-bold tabular-nums">{reason.time}</span>
          <span className="block text-body-sm text-fg-subtle">{reason.note}</span>
        </p>
        <span className="absolute size-icon-sm -translate-1/2 rounded-max bg-surface ring-2 ring-fg" />
      </div>
      <div className="absolute" style={{ left: `${x(moment.hour)}%`, top: `${y(moment.hour)}%` }}>
        <p className="absolute end-0 bottom-0 w-max border-e border-fg pe-sm pb-3xl text-end md:pb-xl">
          <span className="block text-heading-sm font-bold tabular-nums">{moment.time}</span>
          <span className="block pb-lg text-body-sm text-fg-subtle md:pb-0">{moment.note}</span>
        </p>
        <span className="absolute size-icon-md -translate-1/2 rounded-max bg-fg ring-4 ring-surface" />
      </div>
    </div>
  );
}
