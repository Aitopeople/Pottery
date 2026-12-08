import * as React from "react";
import { Slider, type SliderProps } from "@/components/ui/slider";

export default {
  title: "Forms/Slider",
  component: Slider,
  args: { defaultValue: 40, "aria-label": "할인율", className: "max-w-[20rem]" },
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
