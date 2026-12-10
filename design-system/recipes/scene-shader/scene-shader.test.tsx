import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sceneProgress } from "@/lib/effects";
import { sceneBinding, ShaderScene } from "./scene-shader";

describe("ShaderScene", () => {
  it("binds effect props to its scene's progress", () => {
    expect(sceneBinding("g", [0.2, 1])).toEqual({ bind: "scroll", scene: "g", from: [0, 1], to: [0.2, 1], ease: "linear" });
    expect(sceneBinding("g", [0, 1], [0.25, 0.75], "out")).toMatchObject({ from: [0.25, 0.75], ease: "out" });
  });

  it("registers the scene its canvas follows, and is a list under reduced motion", () => {
    const { container, unmount } = render(
      <div data-motion="reduce">
        <ShaderScene id="g" layers={null}>
          <p>Copy</p>
        </ShaderScene>
      </div>,
    );
    expect(sceneProgress("g", 0)).not.toBeNull();
    expect((container.querySelector('[data-slot="scroll-scene"]') as HTMLElement).dataset.layout).toBe("list");
    unmount();
    expect(sceneProgress("g", 0)).toBeNull();
  });
});
