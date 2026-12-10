import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ParallaxDepth, parallaxOffsets, PARALLAX_TRAVEL } from "./parallax-depth";

describe("ParallaxDepth", () => {
  it("moves nearer layers farther, scaled by the parallax token (0 under reduced motion)", () => {
    expect(PARALLAX_TRAVEL.back).toBeLessThan(PARALLAX_TRAVEL.middle);
    expect(PARALLAX_TRAVEL.middle).toBeLessThan(PARALLAX_TRAVEL.front);
    expect(parallaxOffsets(10)).toEqual({ from: { y: "calc(var(--motion-parallax) * 5vh)" }, to: { y: "calc(var(--motion-parallax) * -5vh)" } });
  });

  it("moves only the decorative layers, hidden from assistive technology; the content is not a layer", () => {
    const { container } = render(
      <ParallaxDepth id="p" back={<span>b</span>} front={<span>f</span>}>
        <a href="#x">Read</a>
      </ParallaxDepth>,
    );
    const layers = [...container.querySelectorAll<HTMLElement>('[data-slot="scene-layer"]')];
    expect(layers.map((l) => l.dataset.depth)).toEqual(["back", "front"]);
    expect(layers.every((l) => l.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(screen.getByRole("link").closest('[data-slot="scene-layer"]')).toBeNull();
    expect((container.querySelector('[data-slot="scroll-scene"]') as HTMLElement).dataset.mode).toBe("pass");
  });
});
