import * as React from "react";
import { Slider, type SliderProps } from "@/components/ui/slider";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Slider",
  component: Slider,
  args: { defaultValue: 40, "aria-label": sample({ en: "Discount rate", ko: "할인율" }), className: "max-w-[20rem]" },
};

export const Default = {};
export const Disabled = { args: { disabled: true } };

/** Focuses the thumb on mount, as keyboard focus would. React applies `autoFocus` only to form controls. */
function FocusFirst({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLElement>('input[type="range"]')?.focus(), []);
  return <div ref={ref}>{children}</div>;
}

export const FocusVisible = {
  render: (args: SliderProps) => (
    <FocusFirst>
      <Slider {...args} />
    </FocusFirst>
  ),
};

/** Two values make a range with two thumbs, named "minimum" and "maximum" after the slider's label. */
export const Range = {
  args: {
    defaultValue: [20, 60],
    "aria-label": sample({ en: "Price range", ko: "가격 범위" }),
    labels: sample({ en: undefined, ko: { thumb: (name: string | undefined, index: number) => (name ? name + ", " : "") + (index === 0 ? "최솟값" : "최댓값") } }),
  },
};
