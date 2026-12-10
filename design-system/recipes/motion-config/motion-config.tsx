import type * as React from "react";
import { MotionConfig, type MotionConfigProps } from "motion/react";
import { useReducedMotionPreference } from "@/lib/motion";

export interface PotteryMotionConfigProps extends Omit<MotionConfigProps, "reducedMotion"> {
  /**
   * The element whose `data-motion` counts, besides the system setting and `<html>`: pass the recipe's own
   * root so a `data-motion="reduce"` section around it turns Motion's animations off too. Without it, the
   * page's preference is read.
   */
  scope?: React.RefObject<Element | null>;
}

/**
 * Motion's `MotionConfig` with `reducedMotion` taken from the motion base: `"always"` under
 * `prefers-reduced-motion: reduce` or a `data-motion="reduce"` ancestor, `"never"` otherwise (the hook has
 * already read the system setting, so Motion must not read it a second time and miss `data-motion`). Motion
 * then skips transform and layout animations by itself; opacity and colour still change. Every recipe that
 * uses Motion renders under it.
 *
 * On the server and in the hydration render the preference is "reduced", so the first HTML is the final
 * state and nothing is animated before the page is interactive.
 */
export function PotteryMotionConfig({ scope, children, ...props }: PotteryMotionConfigProps) {
  const reduced = useReducedMotionPreference(scope);
  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"} {...props}>
      {children}
    </MotionConfig>
  );
}
