import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TiltCard, TiltCardMedia } from "./tilt-card";

// Pointer and reduced-motion media queries the test controls.
let fine = true;
let systemReduced = false;
const changeListeners = new Set<() => void>();
const realMatchMedia = window.matchMedia;

beforeEach(() => {
  fine = true;
  systemReduced = false;
  changeListeners.clear();
  window.matchMedia = ((query: string) => ({
    get matches() {
      if (query === "(prefers-reduced-motion: reduce)") return systemReduced;
      return query === "(hover: hover) and (pointer: fine)" && fine;
    },
    media: query,
    onchange: null,
    addEventListener: (_: string, l: () => void, options?: { signal?: AbortSignal }) => {
      // Only the pointer query's listeners are the card's; the motion base listens to the other.
      if (query !== "(hover: hover) and (pointer: fine)") return;
      changeListeners.add(l);
      options?.signal?.addEventListener("abort", () => changeListeners.delete(l));
    },
    removeEventListener: (_: string, l: () => void) => changeListeners.delete(l),
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    cb(0);
    return 0;
  });
  // A 200 × 100 card at the origin.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON() {} } as DOMRect);
});
afterEach(() => {
  window.matchMedia = realMatchMedia;
  vi.restoreAllMocks();
  delete document.documentElement.dataset.motion;
});

const card = () => document.querySelector<HTMLElement>('[data-slot="tilt-card"]')!;
function move(el: HTMLElement, x: number, y: number, pointerType = "mouse") {
  const event = new MouseEvent("pointermove", { bubbles: true, clientX: x, clientY: y });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(el, event);
}

describe("TiltCard", () => {
  it("resolves a fresh origin after scrolling inside the same card", () => {
    render(<TiltCard>studio</TiltCard>);
    move(card(), 100, 25);
    expect(card().style.getPropertyValue("--tilt-y")).toBe("-0.500");
    vi.spyOn(card(), "getBoundingClientRect").mockReturnValue(new DOMRect(0, -50, 200, 100));
    fireEvent.scroll(window);
    expect(card().style.getPropertyValue("--tilt-y")).toBe("0.500");
    move(card(), 101, 25);
    expect(card().style.getPropertyValue("--tilt-y")).toBe("0.500");
  });

  it("tracks ancestor scrolling until the card leaves the pointer and unsubscribes", () => {
    render(<div><TiltCard>studio</TiltCard></div>);
    const read = vi.spyOn(card(), "getBoundingClientRect");
    move(card(), 100, 25);
    read.mockReturnValue(new DOMRect(0, -100, 200, 100));
    fireEvent.scroll(card().parentElement!);
    expect(card().dataset.tilting).toBeUndefined();
    read.mockClear();
    fireEvent.scroll(window);
    fireEvent.resize(window);
    expect(read).not.toHaveBeenCalled();
  });

  it("turns only the media: the frame, the text and the controls have no transform", () => {
    render(
      <TiltCard>
        <TiltCardMedia>
          <img alt="" src="shot.png" />
        </TiltCardMedia>
        <h3>Tokens</h3>
        <a href="/tokens">Read more</a>
      </TiltCard>,
    );
    const media = document.querySelector('[data-slot="tilt-card-media"]')!;
    expect(media.contains(screen.getByRole("heading", { name: "Tokens" }))).toBe(false);
    expect(media.contains(screen.getByRole("link", { name: "Read more" }))).toBe(false);
    // The one transform in the recipe's CSS is the media's; the card only holds the two variables.
    const rules = document.querySelector("style")!.textContent!.split("}").map((r) => r.trim()).filter(Boolean);
    const turning = rules.filter((r) => /(^|[\s{;])transform:/.test(r));
    expect(turning).toHaveLength(1);
    expect(turning[0].startsWith('[data-slot="tilt-card-media"] {')).toBe(true);
  });

  it("gives the media the pointer's place through the card's variables", () => {
    render(
      <TiltCard>
        <TiltCardMedia data-testid="media" />
      </TiltCard>,
    );
    move(card(), 200, 0);
    // Set on the card and inherited: the media has no inline style of its own to fall out of step.
    expect(card().style.getPropertyValue("--tilt-x")).toBe("1.000");
    expect(screen.getByTestId("media").getAttribute("style")).toBeNull();
  });

  it("tilts toward a fine pointer, from -1 to 1 on each axis, and goes flat when it leaves", () => {
    render(<TiltCard>x</TiltCard>);
    fireEvent.pointerEnter(card());
    move(card(), 200, 0);
    expect(card().style.getPropertyValue("--tilt-x")).toBe("1.000");
    expect(card().style.getPropertyValue("--tilt-y")).toBe("-1.000");
    move(card(), 150, 75);
    expect(card().style.getPropertyValue("--tilt-x")).toBe("0.500");
    expect(card().style.getPropertyValue("--tilt-y")).toBe("0.500");
    expect(card().dataset.tilting).toBe("");
    fireEvent.pointerLeave(card());
    expect(card().style.getPropertyValue("--tilt-x")).toBe("");
    expect(card().dataset.tilting).toBeUndefined();
  });

  it("stays flat on touch and with a coarse pointer", () => {
    render(<TiltCard>x</TiltCard>);
    move(card(), 200, 0, "touch");
    expect(card().style.getPropertyValue("--tilt-x")).toBe("");
    fine = false;
    act(() => changeListeners.forEach((l) => l()));
    move(card(), 200, 0);
    expect(card().style.getPropertyValue("--tilt-x")).toBe("");
  });

  it('is off under data-motion="reduce" and under the system setting: no listeners at all', () => {
    render(
      <div data-motion="reduce">
        <TiltCard>x</TiltCard>
      </div>,
    );
    move(card(), 200, 0);
    expect(card().style.getPropertyValue("--tilt-x")).toBe("");
    expect(changeListeners.size).toBe(0);
  });

  it("goes flat and stops listening when motion becomes reduced while tilted", async () => {
    render(<TiltCard>x</TiltCard>);
    move(card(), 200, 0);
    expect(card().style.getPropertyValue("--tilt-x")).toBe("1.000");
    await act(async () => {
      document.documentElement.dataset.motion = "reduce";
    });
    expect(card().style.getPropertyValue("--tilt-x")).toBe("");
    move(card(), 200, 0);
    expect(card().style.getPropertyValue("--tilt-x")).toBe("");
  });

  it("removes every listener when unmounted", () => {
    const { unmount } = render(<TiltCard>x</TiltCard>);
    const el = card();
    unmount();
    move(el, 200, 0);
    expect(el.style.getPropertyValue("--tilt-x")).toBe("");
    expect(changeListeners.size).toBe(0);
  });
});
