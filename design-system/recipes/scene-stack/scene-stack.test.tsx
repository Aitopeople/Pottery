import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cardRange, SceneStack, StackCard } from "./scene-stack";

const Stack = (props: { reduce?: boolean }) => (
  <div data-motion={props.reduce ? "reduce" : undefined}>
    <SceneStack id="s">
      {["a", "b", "c"].map((id) => (
        <StackCard key={id}>
          <a href={`#${id}`}>{id}</a>
        </StackCard>
      ))}
    </SceneStack>
  </div>
);

describe("SceneStack", () => {
  afterEach(() => vi.restoreAllMocks());

  it("gives each card its slice of the scene", () => {
    expect(cardRange(0, 3)).toEqual([0, 0]);
    expect(cardRange(1, 3)).toEqual([0, 0.5]);
    expect(cardRange(2, 3)).toEqual([0.5, 1]);
    expect(cardRange(0, 1)).toEqual([0, 1]);
  });

  it("slides later cards in, pushes earlier ones back, and rests them at the start under reduced motion", () => {
    const { container } = render(<Stack reduce />);
    expect((container.querySelector('[data-slot="scroll-scene"]') as HTMLElement).dataset.layout).toBe("list");
    const slides = [...container.querySelectorAll<HTMLElement>("[data-stack-index]")];
    expect(slides.map((s) => s.style.getPropertyValue("--from-y"))).toEqual(["0px", "100svh", "100svh"]);
    // The push-back and the shade of the first two cards rest at `from`: no card is shrunk or dark in the list.
    const pushed = slides.slice(0, 2).flatMap((s) => [...s.querySelectorAll<HTMLElement>('[data-slot="scene-layer"]')]);
    expect(pushed).toHaveLength(4);
    expect(pushed.every((l) => l.style.getPropertyValue("--layer-rest") === "0")).toBe(true);
  });

  it("scrolls to where a card is on top when the keyboard focuses it", async () => {
    const user = userEvent.setup();
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 0, height: 3000, bottom: 3000, left: 0, right: 0, width: 0, x: 0, y: 0, toJSON() {} } as DOMRect);
    render(<Stack />);
    await user.tab();
    await user.tab();
    // Card 2 of 3 is on top at progress 0.5 of the scene's 3000 - innerHeight px.
    expect(scrollTo).toHaveBeenLastCalledWith({ top: Math.round(0.5 * (3000 - window.innerHeight)), behavior: "instant" });
  });
});
