import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BindingSet,
  INTRO_FAST_MS,
  INTRO_SLOW_MS,
  VELOCITY_FULL,
  ease,
  isBinding,
  readScroll,
  registerScene,
  revealValue,
  sceneProgress,
  type BindingFrame,
} from "./bindings";
import type { LayerNode, PropSpec } from "./peers";
import { smoothingFactor } from "./pointer";

/** The fields a definition has that these tests do not read. */
const blank = { description: { en: "", ko: "" }, glsl: "", uses: [], mood: [], extra: {} };

const layer = (props: Record<string, unknown>, schema: Record<string, PropSpec> = {}): LayerNode => ({
  id: "0",
  effect: {
    ...blank,
    name: "test",
    kind: "generator",
    tier: "T1",
    props: { amount: { type: "number", default: 0.25, range: [-10, 10] }, ...schema },
  },
  props,
  common: { blend: "normal", opacity: 1, visible: true },
});

const frame = (over: Partial<BindingFrame> = {}): BindingFrame => ({
  dtMs: 16,
  time: 0,
  reduced: false,
  pointer: null,
  scrollY: 0,
  scrollVelocity: 0,
  progress: () => 0,
  introElapsedMs: 0,
  ...over,
});

const value = (set: BindingSet, f: BindingFrame, prop = "amount") => set.resolve(f).values.get("0")?.[prop];

describe("bindings", () => {
  it("recognises binding objects and nothing else", () => {
    expect(isBinding({ bind: "time" })).toBe(true);
    expect(isBinding({ bind: "wobble" })).toBe(false);
    expect(isBinding(0.5)).toBe(false);
    expect(isBinding(["--color-brand-500"])).toBe(false);
  });

  it("eases in, out and in-out between 0 and 1", () => {
    expect(ease("linear", 0.25)).toBe(0.25);
    expect(ease("in", 0.5)).toBeCloseTo(0.125);
    expect(ease("out", 0.5)).toBeCloseTo(0.875);
    expect(ease("in-out", 0.5)).toBeCloseTo(0.5);
    expect(ease("out", 2)).toBe(1);
  });

  it("time: the prop's default plus time × speed", () => {
    const set = new BindingSet([layer({ amount: { bind: "time", speed: 0.5 } })]);
    expect(value(set, frame({ time: 4 }))).toBeCloseTo(2.25);
  });

  it("pointer: smooths toward the pointer by 1 - exp(-dt/τ) and maps it onto `to`", () => {
    const set = new BindingSet([layer({ amount: { bind: "pointer", axis: "x", to: [0, 2], smoothing: 100 } })]);
    // The first frame starts at the target.
    expect(value(set, frame({ pointer: [0, 0] }))).toBe(0);
    const k = smoothingFactor(16, 100);
    expect(value(set, frame({ pointer: [1, 0] }))).toBeCloseTo(2 * k);
    expect(set.resolve(frame({ pointer: [1, 0] })).settling).toBe(true);
    for (let i = 0; i < 200; i++) set.resolve(frame({ pointer: [1, 0] }));
    expect(value(set, frame({ pointer: [1, 0] }))).toBe(2);
    expect(set.resolve(frame({ pointer: [1, 0] })).settling).toBe(false);
  });

  it("pointer: xy gives a vec2; reduced motion gives to[0]", () => {
    const set = new BindingSet([layer({ shift: { bind: "pointer", axis: "xy", to: [-1, 1] } }, { shift: { type: "vec2", default: [0, 0] } })]);
    expect(value(set, frame({ pointer: [1, 0.5] }), "shift")).toEqual([1, 0]);
    expect(value(set, frame({ pointer: [1, 0.5], reduced: true }), "shift")).toEqual([-1, -1]);
  });

  it("scroll: maps the scene's progress through `from`, `to` and the ease; reduced motion takes the end", () => {
    const set = new BindingSet([layer({ amount: { bind: "scroll", scene: "hero", from: [0.5, 1], to: [0, 4], ease: "in" } })]);
    const at = (p: number, reduced = false) => value(set, frame({ progress: (s) => (s === "hero" ? p : 0), reduced }));
    expect(at(0.25)).toBe(0);
    expect(at(0.75)).toBeCloseTo(4 * 0.125);
    expect(at(1)).toBe(4);
    expect(at(0, true)).toBe(4);
  });

  it("intro: 0→1 over 1.2 s (fast) or 2.4 s (slow), ease-out, 1 at once under reduced motion", () => {
    const fast = new BindingSet([layer({ amount: { bind: "intro", to: [0, 1] } })]);
    const slow = new BindingSet([layer({ amount: { bind: "intro", duration: "slow", to: [0, 1], ease: "linear" } })]);
    expect(value(fast, frame({ introElapsedMs: 0 }))).toBe(0);
    expect(value(fast, frame({ introElapsedMs: INTRO_FAST_MS / 2 }))).toBeCloseTo(0.875);
    expect(fast.resolve(frame({ introElapsedMs: INTRO_FAST_MS / 2 })).settling).toBe(true);
    expect(fast.resolve(frame({ introElapsedMs: INTRO_FAST_MS })).settling).toBe(false);
    expect(value(slow, frame({ introElapsedMs: INTRO_SLOW_MS / 2 }))).toBeCloseTo(0.5);
    expect(value(fast, frame({ reduced: true }))).toBe(1);
  });

  it("scroll-velocity: follows scroll speed, decays, and is off under reduced motion", () => {
    const set = new BindingSet([layer({ amount: { bind: "scroll-velocity", to: [0, 1], decay: 100 } })]);
    expect(value(set, frame({ scrollVelocity: VELOCITY_FULL / 2 }))).toBeCloseTo(0.5);
    const after = value(set, frame({ scrollVelocity: 0, dtMs: 100 })) as number;
    expect(after).toBeCloseTo(0.5 * Math.exp(-1));
    for (let i = 0; i < 100; i++) set.resolve(frame());
    expect(set.resolve(frame()).settling).toBe(false);
    expect(value(set, frame({ scrollVelocity: 5000, reduced: true }))).toBe(0);
  });

  it("clamps a bound value to the prop's range", () => {
    const set = new BindingSet([layer({ amount: { bind: "time", speed: 100 } })]);
    expect(value(set, frame({ time: 5 }))).toBe(10);
  });

  it("knows which kinds set the frame rate: pointer only on a fine pointer, none but time under reduced motion", () => {
    const set = new BindingSet([
      layer({ amount: { bind: "pointer", axis: "x", to: [0, 1] }, other: { bind: "time" } }, { other: { type: "number", default: 0, range: [0, 1] } }),
    ]);
    expect([...set.liveKinds({ reduced: false, fine: true })].sort()).toEqual(["pointer", "time"]);
    expect([...set.liveKinds({ reduced: false, fine: false })]).toEqual(["time"]);
    expect([...set.liveKinds({ reduced: true, fine: true })]).toEqual(["time"]);
  });

  it("Ctx.reveal eases out over 1.2 s and is 1 when held", () => {
    expect(revealValue(0, false)).toBe(0);
    expect(revealValue(INTRO_FAST_MS, false)).toBe(1);
    expect(revealValue(0, true)).toBe(1);
  });
});

describe("scroll and scenes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads scrollY once per frame timestamp and derives the velocity", () => {
    const spy = vi.spyOn(window, "scrollY", "get").mockReturnValue(100);
    readScroll(1000);
    readScroll(1000);
    readScroll(1000);
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockReturnValue(200);
    expect(readScroll(1100).velocity).toBeCloseTo(1000);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("measures a scene when it registers, not in the frame, and maps scrollY to its progress", () => {
    const el = document.createElement("section");
    document.body.append(el);
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(1000);
    vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
    const rect = vi.spyOn(el, "getBoundingClientRect").mockReturnValue({ top: 500, height: 3000, left: 0, width: 100, bottom: 3500, right: 100, x: 0, y: 500, toJSON() {} });
    window.dispatchEvent(new Event("resize"));
    const off = registerScene("launch", el, "pin");
    const calls = rect.mock.calls.length;
    // Pinned: 0 when its top reaches the top (y = 500), 1 when its bottom reaches the bottom (y = 2500).
    expect(sceneProgress("launch", 500)).toBe(0);
    expect(sceneProgress("launch", 1500)).toBe(0.5);
    expect(sceneProgress("launch", 9000)).toBe(1);
    expect(rect.mock.calls.length).toBe(calls);
    expect(sceneProgress("missing", 0)).toBeNull();
    off();
    expect(sceneProgress("launch", 500)).toBeNull();
    el.remove();
  });

  it("measures an element passing through from when it enters at the bottom to when it leaves at the top", () => {
    const el = document.createElement("div");
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(1000);
    vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue({ top: 2000, height: 500, left: 0, width: 100, bottom: 2500, right: 100, x: 0, y: 2000, toJSON() {} });
    window.dispatchEvent(new Event("resize"));
    const off = registerScene("canvas:x", el, "pass");
    expect(sceneProgress("canvas:x", 1000)).toBe(0);
    expect(sceneProgress("canvas:x", 1750)).toBe(0.5);
    expect(sceneProgress("canvas:x", 2500)).toBe(1);
    off();
  });
});
