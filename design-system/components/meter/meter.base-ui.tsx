import { Meter as Base } from "@base-ui/react/meter";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { near: "Close to the limit", over: "Over the limit" };
const koreanLabels: typeof defaultLabels = { near: "한도에 가까워요", over: "한도를 넘었어요" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface MeterProps {
  value: number;
  min?: number;
  max?: number;
  label?: string;
  /** The value in words, e.g. "8,200 / 10,000". Shown where the percentage is, and read as `aria-valuetext`. */
  valueLabel?: (value: number, max: number) => string;
  /**
   * A share of the range, from 0 to 1. With it the meter has a status: `over` when `value` is above
   * `max`, `near` when the value's share of the range is at least `warnAt`. Without it there is none.
   */
  warnAt?: number;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  /** Names the bar when there is no visible `label`. */
  "aria-label"?: string;
  unstyled?: boolean;
  classNames?: Partial<Record<"value" | "root" | "label" | "meta" | "track" | "head" | "status" | "indicator", string>>;
  className?: string;
}

export function Meter({ value, min = 0, max = 100, label, valueLabel, warnAt, labels, unstyled, classNames, className, ...props }: MeterProps) {
  const l = useLabels(allLabels, labels);
  const status = warnAt === undefined ? undefined : value > max ? "over" : max > min && (value - min) / (max - min) >= warnAt ? "near" : undefined;
  const statusText = status && l[status];
  const valueText = valueLabel?.(value, max);
  // Assistive tech reads a meter's value, not the text inside it, so the status words go into the value text.
  const ariaValueText =
    valueText !== undefined || statusText ? (formatted: string) => [valueText ?? formatted, statusText].filter(Boolean).join(", ") : undefined;
  const shown = <Base.Value className={cn(!unstyled && "cn-value", classNames?.value)}>{valueText === undefined ? undefined : () => valueText}</Base.Value>;
  return (
    <Base.Root
      data-slot="meter"
      data-status={status}
      value={value}
      min={min}
      max={max}
      getAriaValueText={ariaValueText}
      className={cn(!unstyled && "cn-root", classNames?.root, className)}
      aria-label={label ? undefined : props["aria-label"]}
    >
      {(label || statusText) && (
        <div className={cn(!unstyled && (statusText ? "cn-head-status" : "cn-head"), classNames?.head)}>
          {label && <Base.Label className={cn(!unstyled && "cn-label", classNames?.label)}>{label}</Base.Label>}
          {statusText ? (
            // The words are always beside the value, so the fill's colour is never the only sign.
            <span className={cn(!unstyled && "cn-meta", classNames?.meta)}>
              {shown}
              <span aria-hidden className={cn(!unstyled && (status === "over" ? "cn-status-over" : "cn-status-near"), classNames?.status)}>
                {statusText}
              </span>
            </span>
          ) : (
            shown
          )}
        </div>
      )}
      <Base.Track className={cn(!unstyled && "cn-track", classNames?.track)}>
        {/* Past `max` the bar stays full: Base UI clamps the fill and `aria-valuenow` to the range. */}
        <Base.Indicator className={cn(!unstyled && (status === "over" ? "cn-indicator-over" : status === "near" ? "cn-indicator-near" : "cn-indicator"), classNames?.indicator)} />
      </Base.Track>
    </Base.Root>
  );
}
