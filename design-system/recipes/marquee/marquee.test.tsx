import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Marquee } from "./marquee";

// An IntersectionObserver the test drives, to put the rail on screen.
const observers: { cb: IntersectionObserverCallback; el: Element | null; disconnected: boolean }[] = [];
class FakeIO {
  record: (typeof observers)[number];
  constructor(cb: IntersectionObserverCallback) {
    this.record = { cb, el: null, disconnected: false };
    observers.push(this.record);
  }
  observe(el: Element) {
    this.record.el = el;
  }
  unobserve() {}
  disconnect() {
    this.record.disconnected = true;
  }
  takeRecords() {
    return [];
  }
}
function onScreen(isIntersecting: boolean) {
  act(() => {
    for (const o of observers) if (!o.disconnected) o.cb([{ isIntersecting, target: o.el } as IntersectionObserverEntry], o as unknown as IntersectionObserver);
  });
}

const realIO = globalThis.IntersectionObserver;
beforeEach(() => {
  observers.length = 0;
  globalThis.IntersectionObserver = FakeIO as unknown as typeof IntersectionObserver;
});
afterEach(() => {
  globalThis.IntersectionObserver = realIO;
  delete document.documentElement.dataset.motion;
});

const Rail = (props: { reduce?: boolean }) => (
  <div data-motion={props.reduce ? "reduce" : undefined}>
    <Marquee label="Customers">
      <span>Lumenfold</span>
      <span>Orbitra</span>
      <span>Kestrela</span>
    </Marquee>
  </div>
);

const rail = () => document.querySelector<HTMLElement>('[data-slot="marquee"]')!;

describe("Marquee", () => {
  it("keeps nested links stationary before pointerdown and removes their duplicate hit targets", async () => {
    const Link = () => <a href="#studio">Studio</a>;
    const user = userEvent.setup();
    const { rerender } = render(<Marquee label="Studios"><Link /></Marquee>);
    onScreen(true);
    expect(document.querySelectorAll('a[href="#studio"]')).toHaveLength(1);
    expect(rail().dataset.playing).toBeUndefined();
    expect(screen.queryByRole("button")).toBeNull();
    expect(rail().dataset.interactive).toBe("true");
    expect(rail().dataset.reduced).toBeUndefined();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link"));
    rerender(<Marquee label="Studios"><span>Studio</span></Marquee>);
    await act(async () => {});
    expect(rail().dataset.playing).toBe("true");
  });

  it("reads the list once: one named list, and a copy that is aria-hidden and inert", () => {
    render(<Rail />);
    const lists = document.querySelectorAll('[data-slot="marquee-list"]');
    expect(lists).toHaveLength(2);
    expect(screen.getAllByRole("list")).toHaveLength(1);
    expect(screen.getByRole("list", { name: "Customers" }).querySelectorAll("li")).toHaveLength(3);
    const copy = lists[1] as HTMLElement;
    expect(copy.getAttribute("aria-hidden")).toBe("true");
    expect(copy.hasAttribute("inert")).toBe(true);
  });

  it("plays only once on screen, and stops off screen", () => {
    render(<Rail />);
    expect(rail().dataset.playing).toBeUndefined();
    onScreen(true);
    expect(rail().dataset.playing).toBe("true");
    onScreen(false);
    expect(rail().dataset.playing).toBeUndefined();
  });

  it("has a pause toggle by default that stops it from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Rail />);
    onScreen(true);
    const toggle = screen.getByRole("button", { name: "Pause animation" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    await user.tab();
    expect(document.activeElement).toBe(toggle);
    await user.keyboard("{Enter}");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(rail().dataset.playing).toBeUndefined();
    await user.keyboard(" ");
    expect(rail().dataset.playing).toBe("true");
  });

  it("is a static list under reduced motion: no copy, no toggle, never playing", () => {
    render(<Rail reduce />);
    onScreen(true);
    expect(document.querySelectorAll('[data-slot="marquee-list"]')).toHaveLength(1);
    expect(screen.queryByRole("button")).toBeNull();
    expect(rail().dataset.reduced).toBe("true");
    expect(rail().dataset.playing).toBeUndefined();
  });

  it("server HTML is the static list", () => {
    const html = renderToString(<Rail />);
    expect(html.match(/<ul data-slot="marquee-list"/g)).toHaveLength(1);
    expect(html).toMatch(/<div data-slot="marquee" data-reduced="true"/);
    expect(html).not.toMatch(/<div[^>]*data-playing/);
  });

  it("stops observing when unmounted", () => {
    const { unmount } = render(<Rail />);
    expect(observers.some((o) => !o.disconnected)).toBe(true);
    unmount();
    expect(observers.every((o) => o.disconnected)).toBe(true);
  });

  it("sets the loop length and direction on the rail", () => {
    render(<Marquee label="Customers" seconds={60} reverse>a</Marquee>);
    expect(rail().style.getPropertyValue("--pottery-marquee-seconds")).toBe("60");
    expect(rail().dataset.reverse).toBe("true");
  });
});
