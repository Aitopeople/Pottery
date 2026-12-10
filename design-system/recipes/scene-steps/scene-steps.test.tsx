import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SceneStep } from "@/components/ui/recipes/scroll-scene";
import { stepBinding, StepCard, StepScene, useStepBinding } from "./scene-steps";

describe("scene-steps", () => {
  it("binds a prop from one step's preset to the next over the progress between them", () => {
    const progress = [0, 0.5, 1];
    expect(stepBinding("s", [2, 6, 10], 0, progress)).toEqual({ bind: "scroll", scene: "s", from: [0, 0.5], to: [2, 6], ease: "in-out" });
    expect(stepBinding("s", [2, 6, 10], 1, progress)).toEqual({ bind: "scroll", scene: "s", from: [0.5, 1], to: [6, 10], ease: "in-out" });
    // The last step holds its value.
    expect(stepBinding("s", [2, 6, 10], 2, progress)).toEqual({ bind: "scroll", scene: "s", from: [1, 1], to: [10, 10] });
    // Before the steps are measured: the first value.
    expect(stepBinding("s", [2, 6, 10], 0, [])).toEqual({ bind: "scroll", scene: "s", from: [0, 0], to: [2, 2] });
  });

  it("holds the last step's preset under reduced motion", () => {
    let seen: unknown;
    function Probe() {
      seen = useStepBinding([1, 2, 3]);
      return null;
    }
    const { container } = render(
      <div data-motion="reduce">
        <StepScene id="r" visual={<Probe />}>
          {["a", "b", "c"].map((id) => (
            <SceneStep key={id} id={id}>
              <StepCard>{id}</StepCard>
            </SceneStep>
          ))}
        </StepScene>
      </div>,
    );
    expect((container.querySelector('[data-slot="scroll-scene"]') as HTMLElement).dataset.step).toBe("c");
    expect(seen).toMatchObject({ bind: "scroll", scene: "r", to: [3, 3] });
  });
});
