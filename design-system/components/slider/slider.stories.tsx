import * as React from "react";
import { Slider, type SliderProps } from "@/components/ui/slider";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Slider",
  component: Slider,
  argTypes: {
    min: { control: { type: "number", min: -100, max: 19 } },
    max: { control: { type: "number", min: 61, max: 200 } },
    step: { control: { type: "number", min: 1, max: 20 } },
    defaultValue: { control: { type: "number", min: 20, max: 60 } },
  },
  args: { defaultValue: 40, min: 0, max: 100, step: 1, disabled: false, "aria-label": sample({ en: "Volume", ko: "음량" }), className: "max-w-[20rem]" },
};

export const Default = {
  keyboardFlow: () => {
    const thumb = { role: "slider", name: sample({ en: "Volume", ko: "음량" }) };
    return [
      { press: "Tab" }, { expectFocus: { ...thumb, value: "40" } },
      { press: "ArrowRight" }, { expectFocus: { ...thumb, value: "41" } },
      { press: "End" }, { expectFocus: { ...thumb, value: "100" } },
      { press: "Home" }, { expectFocus: { ...thumb, value: "0" } },
    ];
  },
};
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

export const Vertical = { args: { orientation: "vertical", className: "h-[12rem]" } };

/** Two values make a range with two thumbs, named "minimum" and "maximum" after the slider's label. */
export const Range = {
  args: {
    defaultValue: [20, 60],
    "aria-label": sample({ en: "Score range", ko: "점수 범위" }),
    labels: sample({ en: undefined, ko: { thumb: (name: string | undefined, index: number) => (name ? name + ", " : "") + (index === 0 ? "최솟값" : "최댓값") } }),
  },
};
