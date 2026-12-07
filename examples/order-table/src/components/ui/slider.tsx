import * as React from "react";
import { Slider as BaseSlider } from "@base-ui/react/slider";
import { cn } from "@/lib/utils";

export interface SliderProps extends Omit<React.ComponentProps<typeof BaseSlider.Root>, "className" | "children"> {
  className?: string;
  "aria-label"?: string;
}

export function Slider({ className, "aria-label": ariaLabel, ...props }: SliderProps) {
  return (
    <BaseSlider.Root data-slot="slider" className={cn("w-full", className)} {...props}>
      <BaseSlider.Control className="flex h-control-sm w-full touch-none items-center select-none">
        <BaseSlider.Track className="relative h-[0.375rem] w-full rounded-max bg-surface-muted">
          <BaseSlider.Indicator className="rounded-max bg-primary" />
          <BaseSlider.Thumb className="size-[1.125rem] rounded-max border-2 border-primary bg-surface shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" aria-label={ariaLabel} />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
