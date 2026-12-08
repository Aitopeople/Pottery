// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
// @ts-expect-error plain browser module without types
import { setupMotion } from "./motion.js";

/**
 * jsdom has no Web Animations: the document and elements hand out these stand-ins, and frames run
 * when the test says so.
 */
type FakeAnimation = { playbackRate: number };
let running: FakeAnimation[] = [];
let frames: FrameRequestCallback[] = [];
const frame = () => {
  const run = frames;
  frames = [];
  for (const f of run) f(performance.now());
};
const fakeWindow = () =>
  ({
    document,
    requestAnimationFrame: (f: FrameRequestCallback) => frames.push(f),
    cancelAnimationFrame: () => void (frames = []),
  }) as unknown as Window;

beforeEach(() => {
  running = [];
  frames = [];
  document.body.innerHTML = "";
  (document as unknown as { getAnimations: () => FakeAnimation[] }).getAnimations = () => running;
});

// Every runtime listens on the one jsdom document: each test's goes back to normal speed, which stops it.
const runtimes: { handle: (msg: unknown) => void; rate: () => number }[] = [];
const setup = () => {
  const motion = setupMotion(fakeWindow());
  runtimes.push(motion);
  return motion;
};
afterEach(() => {
  for (const r of runtimes.splice(0)) r.handle({ type: "pottery:playback-rate", rate: 1 });
});

/** An element whose own transition is `animation`; it joins the document's list as it starts. */
function element(animation: FakeAnimation) {
  const el = document.createElement("div");
  (el as unknown as { getAnimations: () => FakeAnimation[] }).getAnimations = () => [animation];
  document.body.append(el);
  return el;
}

describe("motion runtime: playback rate", () => {
  it("slows every running animation, keeping a rate the page set itself", () => {
    const motion = setup();
    running = [{ playbackRate: 1 }, { playbackRate: -1 }, { playbackRate: 2 }];
    motion.handle({ type: "pottery:playback-rate", rate: 0.1 });
    expect(running.map((a) => a.playbackRate)).toEqual([0.1, -0.1, 0.2]);
    motion.handle({ type: "pottery:playback-rate", rate: 0.5 });
    expect(running.map((a) => a.playbackRate)).toEqual([0.5, -0.5, 1]);
  });

  it("slows a transition or animation as soon as it starts", () => {
    const motion = setup();
    motion.handle({ type: "pottery:playback-rate", rate: 0.25 });
    const transition = { playbackRate: 1 };
    element(transition).dispatchEvent(new Event("transitionrun", { bubbles: true }));
    expect(transition.playbackRate).toBe(0.25);
    const keyframes = { playbackRate: 1 };
    element(keyframes).dispatchEvent(new Event("animationstart", { bubbles: true }));
    expect(keyframes.playbackRate).toBe(0.25);
  });

  it("finds animations started from script, which send no event, on the next frame", () => {
    const motion = setup();
    motion.handle({ type: "pottery:playback-rate", rate: 0.1 });
    const scripted = { playbackRate: 1 };
    running.push(scripted);
    frame();
    expect(scripted.playbackRate).toBe(0.1);
  });

  it("goes back to normal speed and stops watching", () => {
    const motion = setup();
    running = [{ playbackRate: 1 }, { playbackRate: -1 }];
    motion.handle({ type: "pottery:playback-rate", rate: 0.1 });
    motion.handle({ type: "pottery:playback-rate", rate: 1 });
    expect(running.map((a) => a.playbackRate)).toEqual([1, -1]);
    expect(frames).toHaveLength(0);
    // Nothing touches an animation that starts afterwards.
    const later = { playbackRate: 1.5 };
    element(later).dispatchEvent(new Event("transitionrun", { bubbles: true }));
    expect(later.playbackRate).toBe(1.5);
  });

  it("reads a missing or broken rate as normal speed", () => {
    const motion = setup();
    running = [{ playbackRate: 1 }];
    motion.handle({ type: "pottery:playback-rate", rate: 0.5 });
    motion.handle({ type: "pottery:playback-rate", rate: "fast" });
    expect(motion.rate()).toBe(1);
    expect(running[0].playbackRate).toBe(1);
    motion.handle({ type: "pottery:playback-rate", rate: 0.5 });
    motion.handle({ type: "pottery:playback-rate", rate: -2 });
    expect(running[0].playbackRate).toBe(1);
    motion.handle({ type: "pottery:css", css: "" });
    expect(motion.rate()).toBe(1);
  });
});

describe("motion runtime: reduced motion", () => {
  it("sets data-motion on the root element and removes it again", () => {
    const motion = setup();
    const root = document.documentElement;
    motion.handle({ type: "pottery:reduced-motion", on: true });
    expect(root.getAttribute("data-motion")).toBe("reduce");
    // tokens.css keys the fallback values on exactly this selector.
    expect(root.matches('[data-motion="reduce"]')).toBe(true);
    motion.handle({ type: "pottery:reduced-motion", on: false });
    expect(root.hasAttribute("data-motion")).toBe(false);
  });
});
