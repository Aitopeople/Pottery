import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sceneProgress } from "@/lib/effects";
import { SceneExpand } from "./scene-expand";

describe("SceneExpand", () => {
  it("registers its scene, and puts the title on a surface plate inside a layer that moves back", () => {
    const { container, unmount } = render(<SceneExpand id="x" title={<h2>Title</h2>}>{null}</SceneExpand>);
    expect(sceneProgress("x", 0)).not.toBeNull();
    const layer = container.querySelector('[data-slot="scene-layer"]') as HTMLElement;
    expect(layer.dataset.animates).toBe("transform");
    expect(layer.style.getPropertyValue("--to-scale")).toBe("0.86");
    expect(layer.querySelector("h2")?.parentElement?.className).toContain("bg-surface");
    unmount();
    expect(sceneProgress("x", 0)).toBeNull();
  });

  it("is a list under reduced motion, with the media's canvas following the scene", () => {
    const { container } = render(
      <div data-motion="reduce">
        <SceneExpand id="y" title={<h2>Title</h2>} label="Preview">
          {null}
        </SceneExpand>
      </div>,
    );
    expect((container.querySelector('[data-slot="scroll-scene"]') as HTMLElement).dataset.layout).toBe("list");
    expect(container.querySelector('[role="img"]')?.getAttribute("aria-label")).toBe("Preview");
  });
});
