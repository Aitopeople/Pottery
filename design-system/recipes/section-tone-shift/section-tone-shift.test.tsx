import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SectionToneShift, toneRange } from "./section-tone-shift";

describe("SectionToneShift", () => {
  it("shifts while the boundary moves from 65 % to 35 % of the viewport", () => {
    // First section 1000 tall, both 2000, viewport 800: a passing scene spans 2800 px of scroll.
    const [a, b] = toneRange(1000, 2000, 800);
    // The boundary at 65 % of the viewport: scrolled 1000 - 520 = 480 past the scene's top, + 800 from its start.
    expect(a).toBeCloseTo((1000 + 0.35 * 800) / 2800);
    expect(b).toBeCloseTo((1000 + 0.65 * 800) / 2800);
  });

  it("gives the next section its color scheme, and drops the backdrop under reduced motion", () => {
    let mixed: unknown;
    const { container } = render(
      <div data-motion="reduce">
        <SectionToneShift
          id="tone"
          first={<p>Day</p>}
          second={<p>Night</p>}
          effect={(mix) => {
            mixed = mix;
            return null;
          }}
        />
      </div>,
    );
    expect(container.querySelector('[data-tone-section="second"]')?.getAttribute("data-color-scheme")).toBe("dark");
    expect((container.querySelector('[data-slot="scroll-scene"]') as HTMLElement).dataset.layout).toBe("list");
    expect(container.querySelector("[data-tone-backdrop]")?.getAttribute("aria-hidden")).toBe("true");
    expect(mixed).toMatchObject({ bind: "scroll", scene: "tone", to: [0, 1] });
  });
});
