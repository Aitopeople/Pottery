import * as React from "react";
import { Slider as BaseSlider } from "@base-ui/react/slider";
import { cn } from "@/lib/utils";

const defaultLabels = {
  /** Name of each thumb when the slider has more than one: `name` is the slider's `aria-label`. */
  thumb: (name: string | undefined, index: number, count: number) =>
    (name ? name + ", " : "") + (count === 2 ? (index === 0 ? "minimum" : "maximum") : String(index + 1)),
};

export interface SliderProps extends Omit<React.ComponentProps<typeof BaseSlider.Root>, "className" | "children"> {
  className?: string;
  "aria-label"?: string;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
}

/** Pass an array as `value` or `defaultValue` (`[20, 60]`) for a range: one thumb per value. */
export function Slider({ className, "aria-label": ariaLabel, labels, ...props }: SliderProps) {
  const l = { ...defaultLabels, ...labels };
  const initial = props.value ?? props.defaultValue;
  const count = Array.isArray(initial) ? initial.length : 1;
  return (
    <BaseSlider.Root data-slot="slider" className={cn("cn-root", className)} {...props}>
      <BaseSlider.Control className="cn-control">
        <BaseSlider.Track className="cn-track">
          <BaseSlider.Indicator className="cn-indicator" />
          {Array.from({ length: count }, (_, i) => (
            <BaseSlider.Thumb key={i} index={count > 1 ? i : undefined} className="cn-thumb" aria-label={count > 1 ? l.thumb(ariaLabel, i, count) : ariaLabel} />
          ))}
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
