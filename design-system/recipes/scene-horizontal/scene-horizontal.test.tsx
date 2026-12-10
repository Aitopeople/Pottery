import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HorizontalItem, itemProgress, SceneHorizontal } from "./scene-horizontal";

describe("SceneHorizontal", () => {
  it("centers a focused item: its center minus half the stage, over the track's travel", () => {
    // Track 2000 wide in a 1000 stage: 1000 of travel.
    expect(itemProgress(0, 300, 2000, 1000)).toBe(0);
    expect(itemProgress(1000, 300, 2000, 1000)).toBeCloseTo(0.65);
    expect(itemProgress(1700, 300, 2000, 1000)).toBe(1);
    expect(itemProgress(100, 300, 800, 1000)).toBe(0);
  });

  it("moves the track on translateX only, items stay in a list, and it rests at the start under reduced motion", () => {
    const { container, getAllByRole } = render(
      <div data-motion="reduce">
        <SceneHorizontal id="h">
          <HorizontalItem>One</HorizontalItem>
          <HorizontalItem>Two</HorizontalItem>
        </SceneHorizontal>
      </div>,
    );
    expect(getAllByRole("listitem")).toHaveLength(2);
    const track = container.querySelector("[data-horizontal-track]") as HTMLElement;
    expect(track.dataset.animates).toBe("transform");
    expect(track.style.getPropertyValue("--to-x")).toBe("calc(-100% + 100cqw)");
    expect(track.style.getPropertyValue("--layer-rest")).toBe("0");
    expect((container.querySelector('[data-slot="scroll-scene"]') as HTMLElement).dataset.layout).toBe("list");
  });
});
