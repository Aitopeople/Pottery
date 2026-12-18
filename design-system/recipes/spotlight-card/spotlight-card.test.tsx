import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SpotlightCard } from "./spotlight-card";

// A pointer media query the test controls.
let fine = true;
const changeListeners = new Set<() => void>();
const realMatchMedia = window.matchMedia;
function setFine(value: boolean) {
  fine = value;
  act(() => changeListeners.forEach((l) => l()));
}

beforeEach(() => {
  fine = true;
  changeListeners.clear();
  window.matchMedia = ((query: string) => ({
    get matches() {
      return query === "(hover: hover) and (pointer: fine)" && fine;
    },
    media: query,
    onchange: null,
    addEventListener: (_: string, l: () => void, options?: { signal?: AbortSignal }) => {
      changeListeners.add(l);
      options?.signal?.addEventListener("abort", () => changeListeners.delete(l));
    },
    removeEventListener: (_: string, l: () => void) => changeListeners.delete(l),
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 100));
  // Run the frame callback at once, so the style write is visible to the test.
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    cb(0);
    return 0;
  });
});
afterEach(() => {
  window.matchMedia = realMatchMedia;
  vi.restoreAllMocks();
});

const card = () => document.querySelector<HTMLElement>('[data-slot="spotlight-card"]')!;
function move(el: HTMLElement, x: number, y: number, pointerType = "mouse") {
  const event = new MouseEvent("pointermove", { bubbles: true, clientX: x, clientY: y });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(el, event);
}

describe("SpotlightCard", () => {
  it("keeps its content and hides the light from assistive technology", () => {
    render(
      <SpotlightCard>
        <h3>Team</h3>
        <button type="button">Choose Team</button>
      </SpotlightCard>,
    );
    expect(screen.getByRole("heading", { name: "Team" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Choose Team" })).toBeTruthy();
    const layers = card().querySelectorAll('[data-slot^="spotlight-"]');
    expect(layers).toHaveLength(2);
    layers.forEach((l) => expect(l.getAttribute("aria-hidden")).toBe("true"));
  });

  it("follows a fine pointer: lights up and moves the light to the pointer", () => {
    render(<SpotlightCard>x</SpotlightCard>);
    move(card(), 40, 25);
    expect(card().dataset.lit).toBe("");
    expect(card().style.getPropertyValue("--spotlight-x")).toBe("40px");
    expect(card().style.getPropertyValue("--spotlight-y")).toBe("25px");
    fireEvent.pointerLeave(card());
    expect(card().dataset.lit).toBeUndefined();
  });

  it("keeps a stationary light under the pointer across scroll and resize, then clears on blur", () => {
    render(<SpotlightCard>x</SpotlightCard>);
    move(card(), 40, 25);
    const read = vi.spyOn(card(), "getBoundingClientRect").mockReturnValue(new DOMRect(10, -20, 200, 100));
    fireEvent.scroll(window);
    expect(card().style.getPropertyValue("--spotlight-y")).toBe("45px");
    read.mockReturnValue(new DOMRect(20, -20, 160, 100));
    fireEvent.resize(window);
    expect(card().style.getPropertyValue("--spotlight-x")).toBe("20px");
    fireEvent.blur(window);
    fireEvent.scroll(window);
    expect(card().dataset.lit).toBeUndefined();
  });

  it("clears cancelled input and disables tracking when motion is reduced at runtime", async () => {
    const view = (motion: string) => <div data-motion={motion}><SpotlightCard>x</SpotlightCard></div>;
    const { rerender } = render(view("normal"));
    move(card(), 40, 25);
    fireEvent.pointerCancel(card());
    expect(card().dataset.lit).toBeUndefined();
    expect(card().style.getPropertyValue("--spotlight-x")).toBe("");
    await act(async () => rerender(view("reduce")));
    move(card(), 10, 30);
    expect(card().dataset.lit).toBeUndefined();
  });

  it("ignores touch, and does nothing at all where the pointer is coarse", () => {
    render(<SpotlightCard>x</SpotlightCard>);
    move(card(), 10, 10, "touch");
    expect(card().dataset.lit).toBeUndefined();
    setFine(false);
    move(card(), 10, 10);
    expect(card().dataset.lit).toBeUndefined();
    expect(card().style.getPropertyValue("--spotlight-x")).toBe("");
  });

  it("starts listening when a fine pointer appears", () => {
    fine = false;
    render(<SpotlightCard>x</SpotlightCard>);
    move(card(), 10, 10);
    expect(card().dataset.lit).toBeUndefined();
    setFine(true);
    move(card(), 12, 14);
    expect(card().dataset.lit).toBe("");
  });

  it("removes every listener when unmounted", () => {
    const { unmount } = render(<SpotlightCard>x</SpotlightCard>);
    const el = card();
    unmount();
    move(el, 10, 10);
    expect(el.dataset.lit).toBeUndefined();
    expect(changeListeners.size).toBe(0);
  });
});
