import * as React from "react";
import { Slider as BaseSlider } from "@base-ui/react/slider";
import { useLabels, useLocale } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = {
  /** Name of each thumb when the slider has more than one: `name` is the slider's `aria-label`. */
  thumb: (name: string | undefined, index: number, count: number) =>
    (name ? name + ", " : "") + (count === 2 ? (index === 0 ? "minimum" : "maximum") : String(index + 1)),
};
const koreanLabels: typeof defaultLabels = {
  thumb: (name, index, count) => (name ? name + ", " : "") + (count === 2 ? (index === 0 ? "최솟값" : "최댓값") : `${index + 1}번째`),
};
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface SliderProps extends Omit<React.ComponentProps<typeof BaseSlider.Root>, "className" | "children"> {
  className?: string;
  "aria-label"?: string;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  getAriaValueText?: React.ComponentProps<typeof BaseSlider.Thumb>["getAriaValueText"];
  /** Optional, non-interactive ticks or annotations inside the track. */
  marks?: React.ReactNode;
}

/** Base UI reads "20 start range", in English whatever the language; each thumb's name already says which end it is. */
const numberOnly = (formatted: string) => formatted;

/** Pass an array as `value` or `defaultValue` (`[20, 60]`) for a range: one thumb per value. */
export function Slider({ marks, getAriaValueText, className, "aria-label": ariaLabel, labels, ...props }: SliderProps) {
  const l = useLabels(allLabels, labels);
  const locale = useLocale();
  const initial = props.value ?? props.defaultValue;
  const count = Array.isArray(initial) ? initial.length : 1;
  return (
    <BaseSlider.Root data-slot="slider" className={cn("cn-root", className)} locale={locale} {...props}>
      <BaseSlider.Control className="cn-control">
        <BaseSlider.Track className="cn-track">
          <BaseSlider.Indicator className="cn-indicator" />
          {marks}
          {Array.from({ length: count }, (_, i) => (
            <BaseSlider.Thumb key={i} index={count > 1 ? i : undefined} className="cn-thumb" aria-label={count > 1 ? l.thumb(ariaLabel, i, count) : ariaLabel} getAriaValueText={getAriaValueText ?? (count > 1 ? numberOnly : undefined)} />
          ))}
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
