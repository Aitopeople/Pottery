import * as React from "react";
import { Slider as BaseSlider } from "@base-ui/react/slider";
import { cn } from "@/lib/utils";

export interface SliderProps extends Omit<React.ComponentProps<typeof BaseSlider.Root>, "className" | "children"> {
  className?: string;
  "aria-label"?: string;
}

export function Slider({ className, "aria-label": ariaLabel, ...props }: SliderProps) {
  return (
    <BaseSlider.Root data-slot="slider" className={cn("cn-root", className)} {...props}>
      <BaseSlider.Control className="cn-control">
        <BaseSlider.Track className="cn-track">
          <BaseSlider.Indicator className="cn-indicator" />
          <BaseSlider.Thumb className="cn-thumb" aria-label={ariaLabel} />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
