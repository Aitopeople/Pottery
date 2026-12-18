import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EdgeGlint } from "./edge-glint";

describe("edge-glint", () => {
  it("does not change the action's name, focus or activation", () => {
    const click = vi.fn();
    render(<button onClick={click}><EdgeGlint />Open</button>);
    const action = screen.getByRole("button", { name: "Open" });
    const glint = action.querySelector('[data-slot="edge-glint"]')!;
    expect(glint.getAttribute("aria-hidden")).toBe("true");
    expect(glint.hasAttribute("tabindex")).toBe(false);
    expect(glint.hasAttribute("data-auto")).toBe(true);
    fireEvent.click(action);
    expect(click).toHaveBeenCalledOnce();
  });

  it("keeps controlled feedback independent from hover and suppresses it under reduced motion", () => {
    const { container, rerender } = render(<EdgeGlint active={false} />);
    const glint = container.querySelector('[data-slot="edge-glint"]')!;
    expect(glint.hasAttribute("data-auto")).toBe(false);
    expect(glint.hasAttribute("data-active")).toBe(false);
    rerender(<EdgeGlint active />);
    expect(glint.hasAttribute("data-active")).toBe(true);
    rerender(<div data-motion="reduce"><EdgeGlint active /></div>);
    const reduced = container.querySelector('[data-slot="edge-glint"]')!;
    expect(reduced.hasAttribute("data-active")).toBe(false);
    expect(reduced.hasAttribute("data-auto")).toBe(false);
  });
});
