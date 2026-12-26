import { FlowField } from "@/components/ui/effects/flow-field";
import { EffectCanvas } from "@/lib/effects";

const colors = ["--color-graphic-1", "--color-graphic-2", "--color-graphic-3", "--color-graphic-4"] as const;

/**
 * The one material of the page. The hero cuts it to the chart, the scene raises it. One level of folding: both
 * canvases are in view while the hero scrolls away, and a viewport holds one T2 effect.
 */
export function Water() {
  return (
    <EffectCanvas className="absolute inset-0">
      <FlowField colors={colors} levels={1} scale={3} warp={1.8} speed={0.4} />
    </EffectCanvas>
  );
}
