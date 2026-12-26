import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArtStage, type ArtFrame, type Artwork, type ArtTools } from "./art-stage";

type Values = { on: boolean } | undefined;
let frames: Map<number, FrameRequestCallback>;
let clock = 0;
let observers: { cb: IntersectionObserverCallback; el?: Element }[];

/** Runs the frames that are waiting, once. */
const tick = (ms = 16) =>
  act(() => {
    clock += ms;
    const due = [...frames.values()];
    frames.clear();
    for (const f of due) f(clock);
  });
const onScreen = (isIntersecting: boolean) =>
  act(() => {
    for (const o of observers) if (o.el) o.cb([{ isIntersecting, target: o.el } as IntersectionObserverEntry], {} as IntersectionObserver);
  });

beforeEach(() => {
  frames = new Map();
  observers = [];
  clock = 1000;
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => (frames.set(++id, f), id));
  vi.stubGlobal("cancelAnimationFrame", (n: number) => frames.delete(n));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      record: { cb: IntersectionObserverCallback; el?: Element };
      constructor(cb: IntersectionObserverCallback) {
        this.record = { cb };
        observers.push(this.record);
      }
      observe(el: Element) {
        this.record.el = el;
      }
      disconnect() {
        this.record.el = undefined;
      }
    },
  );
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ width: 200, height: 100 } as DOMRect);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as never);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.motion;
});

function setup(frame: (f: ArtFrame<Values>) => boolean | void = () => {}) {
  const seen: ArtFrame<Values>[] = [];
  const dispose = vi.fn();
  const tools: ArtTools<unknown>[] = [];
  const draw = vi.fn((t: ArtTools<CanvasRenderingContext2D>): Artwork<Values> => {
    tools.push(t);
    return { frame: (f) => (seen.push({ ...f }), frame(f)), dispose };
  });
  return { draw, seen, dispose, tools };
}
const stage = () => document.querySelector<HTMLElement>('[data-slot="art-stage"]')!;
const last = <T,>(list: T[]) => list[list.length - 1];

describe("ArtStage", () => {
  it("puts the named fallback in the server's HTML and the drawing in its place after the first frame", () => {
    const { draw } = setup();
    const ui = <ArtStage context="2d" draw={draw} label="A boat" fallback={<svg data-testid="still" />} />;
    expect(renderToString(ui)).toContain('aria-label="A boat"');
    render(ui);
    expect(screen.getByRole("img", { name: "A boat" })).toBeTruthy();
    expect(stage().dataset.live).toBe("true");
    expect(document.querySelector('[data-slot="art-stage-fallback"]')!.className).toContain("invisible");
  });

  it("runs the clock only while the picture is seen, and stops it on the pause toggle", async () => {
    const { draw, seen } = setup();
    render(<ArtStage context="2d" draw={draw} label="A boat" fallback={null} />);
    expect(frames.size).toBeLessThanOrEqual(1);
    tick();
    expect(last(seen).time).toBe(0);
    onScreen(true);
    for (let i = 0; i < 5; i++) tick();
    expect(last(seen).time).toBeGreaterThan(0.05);
    onScreen(false);
    tick();
    expect(frames.size).toBe(0);
    onScreen(true);
    tick();
    await userEvent.setup({ delay: null }).click(screen.getByRole("button", { name: "Pause animation" }));
    tick();
    const stopped = last(seen).time;
    tick();
    expect(frames.size).toBe(0);
    expect(last(seen).time).toBe(stopped);
  });

  it("redraws for new values without building the drawing again, and finishes a change while nothing plays", () => {
    let left = 3;
    const { draw, seen } = setup((f) => (f.values?.on ? --left > 0 : false));
    const ui = (on: boolean) => <ArtStage context="2d" draw={draw} values={{ on }} loops={false} label="A boat" fallback={null} />;
    const { rerender } = render(ui(false));
    tick();
    const before = seen.length;
    rerender(ui(true));
    for (let i = 0; i < 6; i++) tick();
    expect(seen.length - before).toBe(3);
    expect(last(seen).values).toEqual({ on: true });
    expect(draw).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("draws finished pictures under reduced motion, with no loop and no pause toggle", () => {
    document.documentElement.dataset.motion = "reduce";
    const { draw, seen } = setup(() => true);
    render(<ArtStage context="2d" draw={draw} label="A boat" fallback={null} />);
    onScreen(true);
    tick();
    tick();
    expect(last(seen)).toMatchObject({ still: true, time: 0 });
    expect(frames.size).toBe(0);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the fallback without a context, and after an error in the drawing", () => {
    const report = vi.fn();
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    const { draw } = setup();
    const { unmount } = render(<ArtStage context="webgl2" draw={draw as never} label="A boat" fallback={<svg />} onLiveChange={report} />);
    expect(draw).not.toHaveBeenCalled();
    expect(stage().dataset.live).toBeUndefined();
    unmount();

    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue({} as never);
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    let broken = false;
    const second = setup(() => {
      if (broken) throw new Error("drawing");
    });
    render(<ArtStage context="2d" draw={second.draw} label="A boat" fallback={<svg />} onLiveChange={report} />);
    broken = true;
    onScreen(true);
    tick();
    expect(stage().dataset.live).toBeUndefined();
    expect(second.dispose).toHaveBeenCalledTimes(1);
    expect(second.tools[0].signal.aborted).toBe(true);
    expect(report.mock.calls.map(([v]) => v)).toEqual([true, false]);
    expect(quiet).toHaveBeenCalled();
  });

  it("gives up a lost context for the fallback and draws again when it returns", () => {
    const { draw, dispose } = setup();
    render(<ArtStage context="webgl2" draw={draw as never} label="A boat" fallback={null} />);
    const canvas = document.querySelector("canvas")!;
    const event = new Event("webglcontextlost", { cancelable: true });
    act(() => void canvas.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(true);
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(stage().dataset.live).toBeUndefined();
    act(() => void canvas.dispatchEvent(new Event("webglcontextrestored")));
    tick();
    expect(draw).toHaveBeenCalledTimes(2);
    expect(stage().dataset.live).toBe("true");
  });

  it("cleans up when it leaves, and hides a decorative picture from assistive technology", () => {
    const { draw, dispose, tools } = setup();
    const { unmount } = render(<ArtStage context="2d" draw={draw} decorative fallback={null} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(document.querySelector('[data-slot="art-stage-picture"]')!.getAttribute("aria-hidden")).toBe("true");
    unmount();
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(tools[0].signal.aborted).toBe(true);
    expect(frames.size).toBe(0);
  });

  it("holds a very large canvas to the pixel budget", () => {
    vi.mocked(Element.prototype.getBoundingClientRect).mockReturnValue({ width: 8000, height: 4000 } as DOMRect);
    const { draw, seen } = setup();
    render(<ArtStage context="2d" draw={draw} label="A boat" fallback={null} />);
    const canvas = document.querySelector("canvas")!;
    expect(canvas.width * canvas.height).toBeLessThanOrEqual(3840 * 2160 * 1.001);
    expect(last(seen)).toMatchObject({ width: 8000, height: 4000 });
  });
});
