import * as React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PauseToggle as EffectsPauseToggle } from "@/lib/effects";
import { instant, PauseToggle, readReducedMotion, spring, usePlayback, useReducedMotionPreference, useSpring } from "./motion";

// A controllable `prefers-reduced-motion` media query.
let systemReduced = false;
const mqListeners = new Set<() => void>();
const realMatchMedia = window.matchMedia;
const addListener = vi.fn((_: string, l: () => void) => mqListeners.add(l));
function setSystemReduced(value: boolean) {
  systemReduced = value;
  act(() => mqListeners.forEach((l) => l()));
}

// IntersectionObserver that the test drives.
const observers: { cb: IntersectionObserverCallback; el: Element | null; disconnected: boolean; options?: IntersectionObserverInit }[] = [];
class FakeIO {
  record: (typeof observers)[number];
  constructor(cb: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.record = { cb, el: null, disconnected: false, options };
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
function intersect(isIntersecting: boolean) {
  act(() => {
    for (const o of observers) if (!o.disconnected) o.cb([{ isIntersecting, target: o.el } as IntersectionObserverEntry], o as unknown as IntersectionObserver);
  });
}

let visibility: DocumentVisibilityState = "visible";
function setVisibility(value: DocumentVisibilityState) {
  visibility = value;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

const realIO = globalThis.IntersectionObserver;
beforeEach(() => {
  systemReduced = false;
  mqListeners.clear();
  addListener.mockClear();
  observers.length = 0;
  visibility = "visible";
  window.matchMedia = ((query: string) => ({
    get matches() {
      return query === "(prefers-reduced-motion: reduce)" && systemReduced;
    },
    media: query,
    onchange: null,
    addEventListener: addListener,
    removeEventListener: (_: string, l: () => void) => mqListeners.delete(l),
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  globalThis.IntersectionObserver = FakeIO as unknown as typeof IntersectionObserver;
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
});
afterEach(() => {
  window.matchMedia = realMatchMedia;
  globalThis.IntersectionObserver = realIO;
  delete (document as { visibilityState?: unknown }).visibilityState;
  delete document.documentElement.dataset.motion;
});

function Reduced({ scoped }: { scoped?: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotionPreference(scoped ? ref : undefined);
  return (
    <span ref={ref} data-testid="reduced">
      {String(reduced)}
    </span>
  );
}

describe("readReducedMotion", () => {
  it("reads the system setting", () => {
    expect(readReducedMotion()).toBe(false);
    systemReduced = true;
    expect(readReducedMotion()).toBe(true);
  });

  it('reads data-motion="reduce" on <html>, an ancestor or the element itself, and nowhere else', () => {
    document.body.innerHTML = '<section data-motion="reduce"><p id="in"></p></section><p id="out"></p>';
    expect(readReducedMotion(document.getElementById("in"))).toBe(true);
    expect(readReducedMotion(document.querySelector("section"))).toBe(true);
    expect(readReducedMotion(document.getElementById("out"))).toBe(false);
    expect(readReducedMotion()).toBe(false);
    document.documentElement.dataset.motion = "reduce";
    expect(readReducedMotion(document.getElementById("out"))).toBe(true);
    expect(readReducedMotion()).toBe(true);
    document.body.innerHTML = "";
  });

  it("only the value reduce counts", () => {
    document.documentElement.dataset.motion = "full";
    expect(readReducedMotion()).toBe(false);
  });
});

describe("useReducedMotionPreference", () => {
  it("follows the media query", () => {
    render(<Reduced />);
    expect(screen.getByTestId("reduced").textContent).toBe("false");
    setSystemReduced(true);
    expect(screen.getByTestId("reduced").textContent).toBe("true");
    setSystemReduced(false);
    expect(screen.getByTestId("reduced").textContent).toBe("false");
  });

  it("follows data-motion on <html>", async () => {
    render(<Reduced />);
    act(() => {
      document.documentElement.dataset.motion = "reduce";
    });
    await waitFor(() => expect(screen.getByTestId("reduced").textContent).toBe("true"));
    act(() => {
      delete document.documentElement.dataset.motion;
    });
    await waitFor(() => expect(screen.getByTestId("reduced").textContent).toBe("false"));
  });

  it("with a ref, follows data-motion on an ancestor of that element only", async () => {
    function Scoped() {
      const [reduce, setReduce] = React.useState(false);
      return (
        <>
          <div data-motion={reduce ? "reduce" : undefined}>
            <Reduced scoped />
          </div>
          <button type="button" onClick={() => setReduce((r) => !r)}>
            flip
          </button>
        </>
      );
    }
    render(<Scoped />);
    expect(screen.getByTestId("reduced").textContent).toBe("false");
    act(() => screen.getByRole("button").click());
    await waitFor(() => expect(screen.getByTestId("reduced").textContent).toBe("true"));
  });

  it("reads the ancestor on mount, after the ref is attached", () => {
    render(
      <div data-motion="reduce">
        <Reduced scoped />
      </div>,
    );
    expect(screen.getByTestId("reduced").textContent).toBe("true");
  });

  it("shares one media query listener between hooks and removes it with the last", () => {
    const view = render(
      <>
        <Reduced />
        <Reduced />
        <Reduced scoped />
      </>,
    );
    expect(addListener).toHaveBeenCalledTimes(1);
    expect(mqListeners.size).toBe(1);
    view.unmount();
    expect(mqListeners.size).toBe(0);
  });

  it("renders the final state on the server", () => {
    expect(renderToString(<Reduced />)).toContain(">true<");
  });
});

function Player({ paused }: { paused?: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const playing = usePlayback(ref, { paused, rootMargin: "100px" });
  return (
    <div ref={ref} data-testid="player">
      {String(playing)}
    </div>
  );
}
const playing = () => screen.getByTestId("player").textContent;

describe("usePlayback", () => {
  it("plays only while the element is in view", () => {
    render(<Player />);
    expect(playing()).toBe("false");
    expect(observers[0].el).toBe(screen.getByTestId("player"));
    expect(observers[0].options).toMatchObject({ rootMargin: "100px" });
    intersect(true);
    expect(playing()).toBe("true");
    intersect(false);
    expect(playing()).toBe("false");
  });

  it("stops while the tab is hidden", () => {
    render(<Player />);
    intersect(true);
    setVisibility("hidden");
    expect(playing()).toBe("false");
    setVisibility("visible");
    expect(playing()).toBe("true");
  });

  it("stops under reduced motion", async () => {
    render(<Player />);
    intersect(true);
    setSystemReduced(true);
    expect(playing()).toBe("false");
    setSystemReduced(false);
    expect(playing()).toBe("true");
    act(() => {
      document.documentElement.dataset.motion = "reduce";
    });
    await waitFor(() => expect(playing()).toBe("false"));
  });

  it("stops while the user has paused", () => {
    const view = render(<Player paused />);
    intersect(true);
    expect(playing()).toBe("false");
    view.rerender(<Player paused={false} />);
    expect(playing()).toBe("true");
  });

  it("respects a host's pause choice on return, even after visibility and motion changes", async () => {
    function Host({ away }: { away: boolean }) {
      const [paused, setPaused] = React.useState(false);
      return away ? null : (
        <>
          <PauseToggle pressed={paused} onPressedChange={setPaused} />
          <Player paused={paused} />
        </>
      );
    }
    const user = userEvent.setup();
    const view = render(<Host away={false} />);
    intersect(true);
    expect(playing()).toBe("true");
    await user.tab();
    await user.keyboard(" ");
    expect(playing()).toBe("false");
    view.rerender(<Host away />);
    expect(observers[0].disconnected).toBe(true);
    view.rerender(<Host away={false} />);
    intersect(true);
    setVisibility("hidden");
    setSystemReduced(true);
    setVisibility("visible");
    setSystemReduced(false);
    expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("true");
    expect(playing()).toBe("false");
    await user.click(screen.getByRole("button"));
    expect(playing()).toBe("true");
  });

  it("disconnects its observer on unmount", () => {
    const view = render(<Player />);
    view.unmount();
    expect(observers[0].disconnected).toBe(true);
  });

  it("does not play on the server", () => {
    expect(renderToString(<Player />)).toContain(">false<");
  });
});

describe("springs", () => {
  function Spring() {
    const t = useSpring("gentle");
    return <span data-testid="spring">{JSON.stringify(t)}</span>;
  }

  it("are instant under reduced motion", () => {
    render(<Spring />);
    expect(JSON.parse(screen.getByTestId("spring").textContent!)).toEqual(spring.gentle);
    setSystemReduced(true);
    expect(JSON.parse(screen.getByTestId("spring").textContent!)).toEqual(instant);
  });
});

describe("PauseToggle", () => {
  it("is the effects runtime's control, so there is one look and one set of labels", () => {
    expect(PauseToggle).toBe(EffectsPauseToggle);
  });
});
