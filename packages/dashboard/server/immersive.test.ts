import { setLocale } from "@ptry/core";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { CANVAS_BUDGET } from "../../core/src/drift/immersive.js";
import type { DrawnTextMeasure } from "./drawn-text.js";
import { encodePng, type Image } from "./png.js";
import {
  assembleFilmstrip,
  bandOf,
  BUDGET,
  budgetFindings,
  compileWarningFindings,
  costliestTogether,
  ceilingOf,
  changedShare,
  compileFindings,
  compileTimeFindings,
  contextLossFindings,
  describeStill,
  drawnTextFindings,
  filmstripStills,
  isEffectsError,
  measuredTier,
  measureTiers,
  NOT_MEASURED,
  pointerFindings,
  pointerIdleFindings,
  pointerStills,
  pointerStroke,
  type Probe,
  type ProbeCanvas,
  type StillSample,
  softEdgeFindings,
  stillFindings,
  summarizeMeasures,
  thirdPartyFindings,
  tierFindings,
  tierOf,
} from "./immersive.js";

beforeEach(() => setLocale("en"));

describe("describeStill", () => {
  const image = { width: 10, height: 10, data: new Uint8Array(400).fill(255) };
  type Area = { x: number; y: number; width: number; height: number };
  const capture = (over: { areas?: Area[]; judged?: Area[]; empty?: number }, state = "still") => ({
    probe: probe([canvas({ state })]),
    shot: image,
    under: image,
    effect: image,
    over: { width: 10, areas: over.areas ?? [], judged: over.judged, empty: over.empty, texts: [] },
  });

  it("calls an effect whose element has no size blank, and does not judge one scrolled out of view", () => {
    const still = { time: 0, progress: 0 };
    expect(describeStill(still, "default", capture({ empty: 1 })).blank).toBe(true);
    expect(describeStill(still, "default", capture({ empty: 0 })).blank).toBeNull();
    // A canvas on its poster has no still to judge, sized or not.
    expect(describeStill(still, "default", capture({ empty: 1 }, "poster")).blank).toBeNull();
  });

  it("does not judge the last strip of an effect", () => {
    const still = { time: 0, progress: 0 };
    const strip = { x: 0, y: 0, width: 10, height: 1 };
    expect(describeStill(still, "default", capture({ areas: [strip], judged: [strip] })).blank).toBe(true);
    expect(describeStill(still, "default", capture({ areas: [strip], judged: [] })).blank).toBeNull();
  });
});

const canvas = (over: Partial<ProbeCanvas> = {}): ProbeCanvas => ({
  id: "hero",
  state: "live",
  tier: "T1",
  passes: 1,
  cost: 1,
  renderScale: 1,
  pixels: 1280 * 720,
  contexts: 1,
  compileMs: 40,
  frameMs: 10,
  idle: false,
  pointer: false,
  timing: null,
  layers: [],
  reason: null,
  error: null,
  rect: { x: 0, y: 0, width: 1280, height: 720 },
  top: 0,
  ...over,
});
const probe = (canvases: ProbeCanvas[], contexts = canvases.length): Probe => ({ contexts, canvases, restore: true });

const worstIds = (...canvases: ProbeCanvas[]) => costliestTogether(canvases, 900).ids;

describe("compileWarningFindings", () => {
  it("reports what the compiler says costs more than its tier, and nothing on a runtime that does not say", () => {
    expect(compileWarningFindings(probe([canvas()]))).toEqual([]);
    expect(compileWarningFindings(probe([canvas({ warnings: [{ layer: "l0", effect: "steps", line: 5, message: "this loop runs 30 steps" }, { layer: "l1", effect: "ink", line: 0, message: "full resolution" }] })]))).toEqual([
      { kind: "effect-tier", severity: "warn", message: "canvas hero (steps / l0:5): this loop runs 30 steps", nodes: ["hero"] },
      { kind: "effect-tier", severity: "warn", message: "canvas hero (ink / l1): full resolution", nodes: ["hero"] },
    ]);
  });
});

it("keeps the default budgets aligned and points both skill copies to project settings", () => {
  const read = (name: string) => readFileSync(join(import.meta.dirname, "../../../skills/pottery-immersive", name), "utf8").split("\n").find((l) => l.startsWith("- **I4**"))!;
  expect([CANVAS_BUDGET, BUDGET.canvasCost, BUDGET.cost, BUDGET.contexts, BUDGET.passes]).toEqual([6, 6, 8, 2, 3]);
  for (const name of ["SKILL.md", "SKILL.ko.md"]) {
    expect(read(name)).toContain("effectBudget");
    expect(read(name)).toContain("effect-page-budget");
  }
});

describe("budgetFindings", () => {
  const fine = { coarse: false, viewportHeight: 900 };

  it("uses project budget targets and honors strict or disabled policy", () => {
    const sample = probe([canvas({ passes: 4 })]);
    expect(budgetFindings(sample, fine, { passes: 4 })).toEqual([]);
    expect(budgetFindings(sample, fine, {}, "off")).toEqual([]);
    expect(budgetFindings(sample, fine, {}, "error")[0].severity).toBe("error");
  });

  it("passes a page within every budget", () => {
    expect(budgetFindings(probe([canvas(), canvas({ id: "card", tier: "T2", cost: 3, pixels: 300_000, top: 2000 })]), fine)).toEqual([]);
  });

  it("lets canvases with edges draw the screen's own pixels at a device scale of 2", () => {
    const sharp = probe([canvas({ pixels: 2560 * 1800 })]);
    expect(budgetFindings(sharp, fine)).toHaveLength(1);
    expect(budgetFindings(sharp, { ...fine, deviceScale: 2 })).toEqual([]);
    expect(budgetFindings(probe([canvas({ pixels: 12_000_000 })]), { ...fine, deviceScale: 2 })).toHaveLength(1);
  });

  it("warns about edges the pixel budget keeps soft at a device scale of 2, not about a slow GPU or a soft field", () => {
    const at = (over: Partial<ProbeCanvas>) => softEdgeFindings(probe([canvas({ edges: true, pixels: 8_294_400, throttle: { governor: 1, budget: 0.8 }, ...over })]), 2);
    expect(at({})).toEqual([{ kind: "effect-budget", severity: "warn", message: expect.stringMatching(/^canvas hero draws text, dots or lines at 80% of a 2× screen's resolution/), nodes: ["hero"] }]);
    expect(at({ throttle: { governor: 0.5, budget: 1 } })).toEqual([]);
    expect(at({ edges: false })).toEqual([]);
    expect(at({ edges: undefined })).toEqual([]);
    expect(at({ pixels: 0 })).toEqual([]);
    expect(softEdgeFindings(probe([canvas({ edges: true, throttle: { governor: 1, budget: 0.8 } })]), 1)).toEqual([]);
  });

  it("reports contexts, passes, pixels, cost and T3 over budget", () => {
    const findings = budgetFindings(
      probe([canvas({ id: "a", passes: 4, tier: "T3", cost: 5, pixels: 1_500_000 }), canvas({ id: "b", tier: "T3", cost: 5, pixels: 1_000_000, top: 3000 }), canvas({ id: "c", top: 6000 })], 3),
      fine,
    );
    expect(findings.map((f) => f.message)).toEqual([
      "3 WebGL contexts are live on the page; the budget is 2",
      "canvas a draws 4 passes; the budget is 3 per canvas",
      "the page's canvases draw 3,421,600 pixels; the budget here is 2,400,000",
      "2 T3 canvases on one page; at most one is allowed",
    ]);
    expect(findings.every((f) => f.kind === "effect-budget" && f.severity === "warn")).toBe(true);
  });

  const at = (id: string, top: number, cost: number, over: Partial<ProbeCanvas> = {}) => canvas({ id, top, cost, pixels: 100_000, rect: { x: 0, y: top, width: 1280, height: 600 }, ...over });
  const costs = (...canvases: ProbeCanvas[]) => budgetFindings(probe(canvases, 1), fine).map((f) => [f.message, f.nodes]);

  it("adds up only the canvases that can be on screen together", () => {
    // Three sections of 4 points, each a screen and more below the last: 12 on the page, 4 at a time.
    expect(costs(at("a", 0, 4), at("b", 2000, 4), at("c", 4000, 4))).toEqual([]);
    // One pixel of the first is still in view when the third comes in: all three count.
    expect(costs(at("a", 0, 3), at("b", 700, 3), at("c", 1499, 3))).toEqual([["effects that can be on screen together cost 9 (T1 = 1, T2 = 3, T3 = 5); the budget is 8", ["a", "b", "c"]]]);
    expect(costs(at("a", 0, 3), at("b", 700, 3), at("c", 1500, 3))).toEqual([]);
    // The worst place is not always the top of the page.
    expect(worstIds(at("a", 0, 1), at("b", 3000, 5), at("c", 3700, 4))).toEqual(["b", "c"]);
  });

  it("counts a fixed canvas everywhere, a sticky one along its scene, and one with no height nowhere", () => {
    const hero = at("hero", 0, 4);
    const far = at("far", 5000, 5);
    expect(worstIds(hero, far)).toEqual(["far"]);
    expect(worstIds({ ...hero, span: null }, far)).toEqual(["hero", "far"]);
    expect(worstIds({ ...hero, span: { top: 0, bottom: 4200 } }, far)).toEqual(["hero", "far"]);
    expect(worstIds({ ...hero, span: null, rect: { x: 0, y: 0, width: 0, height: 0 } }, far)).toEqual(["far"]);
    // Two T2 canvases a page apart, one of them fixed.
    const t2 = { tier: "T2", cost: 3 };
    expect(costs(at("hero", 0, 3, t2), at("far", 5000, 3, t2))).toEqual([]);
    expect(costs(at("hero", 0, 3, { ...t2, span: null }), at("far", 5000, 3, t2))).toEqual([["T2 canvases hero and far can be on screen together; at most one T2 per viewport", ["hero", "far"]]]);
  });

  it("holds one canvas to 6, whatever else is on the page", () => {
    expect(costs(at("a", 0, 6))).toEqual([]);
    expect(costs(at("a", 0, 8))).toEqual([["the layers of canvas a cost 8 (T1 = 1, T2 = 3, T3 = 5); the budget is 6 per canvas", ["a"]]]);
  });

  it("halves the pixel budget on a coarse pointer", () => {
    expect(budgetFindings(probe([canvas({ pixels: 1_300_000 })]), { coarse: true, viewportHeight: 800 }).map((f) => f.message)).toEqual(["the page's canvases draw 1,300,000 pixels; the budget here is 1,200,000"]);
  });

  it("reports two T2 canvases that fit in one viewport, not two a screen apart", () => {
    const near = [canvas({ id: "a", tier: "T2", cost: 3, rect: { x: 0, y: 0, width: 600, height: 400 }, top: 0 }), canvas({ id: "b", tier: "T2", cost: 3, rect: { x: 0, y: 500, width: 600, height: 400 }, top: 500 })];
    expect(budgetFindings(probe(near), fine).map((f) => f.nodes)).toEqual([["a", "b"]]);
    const far = [near[0], { ...near[1], top: 400 + 900 + 1 }];
    expect(budgetFindings(probe(far), fine)).toEqual([]);
  });

  it("leaves the T2 place free for a field whose configuration counts as T1", () => {
    const field = (id: string, top: number, budget: string) =>
      canvas({ id, tier: "T2", cost: budget === "T2" ? 3 : 1, rect: { x: 0, y: top, width: 600, height: 400 }, top, layers: [{ id: "flow", effect: "flow-field", tier: "T2", budget, visible: true }] });
    expect(budgetFindings(probe([field("a", 0, "T1"), field("b", 500, "T1")]), fine)).toEqual([]);
    expect(budgetFindings(probe([field("a", 0, "T2"), field("b", 500, "T1")]), fine)).toEqual([]);
    expect(budgetFindings(probe([field("a", 0, "T2"), field("b", 500, "T2")]), fine).map((f) => f.nodes)).toEqual([["a", "b"]]);
  });
});

describe("compileFindings", () => {
  it("reports a canvas a compile left unavailable, with the author's line", () => {
    const failed = canvas({ state: "unavailable", reason: "compile", error: { layer: "plasma", effect: "plasma-volume", line: 12, column: 5, message: "'foo' : undeclared identifier" } });
    expect(compileFindings(probe([failed, canvas({ id: "x", state: "unavailable", reason: "no-webgl2" })]))).toEqual([
      { kind: "effect-compile", severity: "error", message: "canvas hero did not compile (plasma-volume / plasma:12:5): 'foo' : undeclared identifier", nodes: ["hero"] },
    ]);
  });

  it("knows the runtime's console errors", () => {
    expect(isEffectsError("[effects] compile failed: hero")).toBe(true);
    expect(isEffectsError("EffectCompileError: bad loop")).toBe(true);
    expect(isEffectsError("Warning: Each child in a list should have a unique key")).toBe(false);
  });
});

describe("compileTimeFindings", () => {
  const slow = probe([canvas({ compileMs: 450 })]);
  it("names in Korean too what the canvas showed instead of its poster", () => {
    setLocale("ko");
    try {
      expect(compileTimeFindings(slow, [{ id: "hero", state: "live" }])[0].message).toContain('"live"');
    } finally {
      setLocale("en");
    }
  });
  it("accepts a slow compile behind the poster, and reports one that left the canvas empty", () => {
    expect(compileTimeFindings(slow, [{ id: "hero", state: "poster" }, { id: "hero", state: "live" }])).toEqual([]);
    expect(compileTimeFindings(slow, [{ id: "hero", state: "live" }])[0]).toMatchObject({ kind: "effect-compile-time", severity: "warn", message: 'canvas hero took 450 ms to compile and showed "live" first, not its poster' });
    expect(compileTimeFindings(slow, [])[0].message).toMatch(/could not be seen/);
    expect(compileTimeFindings(probe([canvas({ compileMs: 120 })]), [])).toEqual([]);
    // A container without data-effect-id records no id: with one canvas on the page, its states are those.
    expect(compileTimeFindings(slow, [{ id: null, state: "poster" }, { id: null, state: "live" }])).toEqual([]);
    expect(compileTimeFindings(probe([canvas({ compileMs: 450 }), canvas({ id: "b", compileMs: 10 })]), [{ id: null, state: "poster" }])[0].message).toMatch(/could not be seen/);
  });
});

describe("tiers", () => {
  /** A still's timing: every round the same, a 0.5 ms read-back, the baseline pass and the frame given at 1280×720. */
  const timing = (frame: number, baseline = 2, rounds = 10) => ({ frame: Array(rounds).fill(frame), baseline: Array(rounds).fill(baseline), sync: Array(rounds).fill(0.5) });
  const still = (canvases: ProbeCanvas[]): StillSample => ({ canvases });
  const layer = (effect: string, tier: string, over: object = {}) => ({ id: effect, effect, tier, budget: tier, visible: true, ...over });

  it("takes the median of the frames over the baselines timed beside them, on the terms of a 1280×720 canvas, with quartiles", () => {
    expect([tierOf(12), tierOf(12.1), tierOf(48), tierOf(60)]).toEqual(["T1", "T2", "T2", "T3"]);
    // Half the pixels: the drawing doubles at 1280×720, the 0.5 ms read-back does not. A 1.25 ms baseline there is 2 ms; 18.25 and 22.25 ms frames are 36 and 44.
    const half = (frame: number) => canvas({ pixels: 460_800, timing: timing(frame, 1.25, 5) });
    const [hero] = measureTiers([still([half(18.25)]), still([half(22.25)])]);
    expect(hero).toEqual({ id: "hero", declared: "T1", ms: 40, baselineMs: 2, ratio: 20, q1: 18, q3: 22, pairs: 10, ceiling: 12, band: "over", measured: "T2", untimed: false, restless: false });
    // A canvas with no timing (a live one, a runtime without the baseline) is not measured at all.
    expect(measureTiers([still([canvas()])])).toEqual([]);
  });

  it("pairs each frame with the baseline taken in the same round, so a slow moment moves neither the ratio nor the tier", () => {
    const calm = timing(10);
    // Three rounds while the machine was three times slower: the baseline was, too.
    const loaded = { frame: [10, 30, 30, 30, 10], baseline: [2, 6, 6, 6, 2], sync: [0.5, 1.5, 1.5, 1.5, 0.5] };
    expect(measureTiers([still([canvas({ timing: loaded })]), still([canvas({ timing: calm })])])[0]).toMatchObject({ ratio: 5, q1: 5, q3: 5, band: "within" });
    // A frame caught by a stall the baseline missed: one pair of fifteen, and the median and quartiles do not see it.
    const stalled = { frame: [10, 10, 400, 10, 10], baseline: [2, 2, 2, 2, 2], sync: [0.5, 0.5, 0.5, 0.5, 0.5] };
    expect(measureTiers([still([canvas({ timing: stalled })]), still([canvas({ timing: calm })])])[0]).toMatchObject({ ratio: 5, q3: 5, pairs: 15 });
  });

  it("passes a canvas within its ceiling, says when one is at the edge, and warns only beyond a quarter over or when the lower quartile is over too", () => {
    expect([bandOf(12, 11, 12), bandOf(12.1, 11, 12), bandOf(15, 11.9, 12), bandOf(15.1, 11, 12), bandOf(12.5, 12.1, 12), bandOf(500, 400, null)]).toEqual(["within", "edge", "edge", "over", "over", "within"]);
    const at = (frame: number) => measureTiers([still([canvas({ timing: timing(frame) })])]);
    expect(tierFindings(at(24))).toEqual([]);
    // A median of 13× of 12 with a quarter of the pairs under 12: at the edge. Recorded, not warned about, and still the tier it declares.
    const spread = { frame: [23, 23, 23, 26, 26, 26, 26, 27, 27, 27], baseline: Array(10).fill(2), sync: Array(10).fill(0.5) };
    const edge = measureTiers([still([canvas({ timing: spread })])]);
    expect(edge[0]).toMatchObject({ ratio: 13, q1: 11.9, band: "edge", measured: "T1" });
    expect(tierFindings(edge)).toEqual([]);
    expect(at(35)[0]).toMatchObject({ ratio: 17.5, band: "over", measured: "T2" });
    expect(tierFindings(at(35))).toEqual([{ kind: "effect-tier", severity: "warn", message: "canvas hero costs 17.5× the baseline pass (quartiles 17.5–17.5; 35 ms a frame at 1280×720 on SwiftShader); its layers' budget allows 12×", nodes: ["hero"] }]);
    // 12.5× with every pair over 12: the lower quartile is over, so this is not noise around the ceiling.
    expect(at(25)[0]).toMatchObject({ ratio: 12.5, q1: 12.5, band: "over" });
  });

  it("holds a canvas to the sum of its layers' budget tiers, less the tails they share, and never to more than 48", () => {
    const one = { tier: "T1", passes: 1 };
    expect(ceilingOf({ ...one, layers: [] })).toBe(12);
    expect(ceilingOf({ tier: "T2", passes: 2, layers: [] })).toBe(48);
    expect(ceilingOf({ tier: "T3", passes: 3, layers: [] })).toBeNull();
    expect(ceilingOf({ ...one, layers: [layer("mesh-gradient", "T1")] })).toBe(12);
    // Three layers folded into one pass pay the tail once: 3 × 12 less two baselines.
    expect(ceilingOf({ ...one, layers: [layer("mesh-gradient", "T1"), layer("vignette", "T0"), layer("grain", "T0")] })).toBe(34);
    // The same three in two passes share one tail less.
    expect(ceilingOf({ tier: "T1", passes: 2, layers: [layer("mesh-gradient", "T1"), layer("pixelate", "T1"), layer("grain", "T0")] })).toBe(35);
    // A layer that is only a mask is not drawn; a configuration in budgetWhen counts as the tier it is budgeted at.
    expect(ceilingOf({ ...one, layers: [layer("text-mask", "T1", { visible: false }), layer("flow-field", "T2", { budget: "T1" })] })).toBe(12);
    expect(ceilingOf({ tier: "T2", passes: 3, layers: [layer("flow-field", "T2"), layer("bloom", "T2")] })).toBe(48);
    expect(ceilingOf({ tier: "T3", passes: 3, layers: [layer("fluid", "T3"), layer("grain", "T0")] })).toBeNull();
    // A stack is measured against its sum: 15× is over one T1 layer's 12 and within three layers' 34.
    const stack = canvas({ layers: [layer("mesh-gradient", "T1"), layer("vignette", "T0"), layer("grain", "T0")], timing: timing(30) });
    expect(measureTiers([still([stack])])[0]).toMatchObject({ ratio: 15, ceiling: 34, band: "within", measured: "T1" });
    // flow-field with one warp level is budgeted T1 (budgetWhen): 15× is over that, whatever tier it renders as.
    const oneLevel = canvas({ tier: "T2", passes: 2, layers: [layer("flow-field", "T2", { budget: "T1" })], timing: timing(30) });
    expect(measureTiers([still([oneLevel])])[0]).toMatchObject({ declared: "T2", ceiling: 12, band: "over", measured: "T2" });
    expect(tierFindings(measureTiers([still([oneLevel])]))[0].message).toMatch(/its layers' budget allows 12×$/);
  });

  it("never lowers a declared tier, and keeps T0 for a canvas that draws once whatever that frame costs", () => {
    expect([measuredTier("T1", 5, "within", false), measuredTier("T1", 9, "edge", false), measuredTier("T1", 12.5, "over", false), measuredTier("T2", 5, "within", false), measuredTier("T2", 65, "over", false), measuredTier("T3", 5, "within", false)]).toEqual(["T1", "T1", "T2", "T2", "T3", "T3"]);
    expect([measuredTier("T0", 12.5, "over", false), measuredTier("T0", 12.5, "over", true), measuredTier("T0", 5, "within", true)]).toEqual(["T0", "T2", "T1"]);
    // Paper: one frame at 12.5× the baseline, drawn once. Not a finding, and not T1.
    const paper = [still([canvas({ id: "paper", tier: "T0", timing: timing(25) })])];
    expect(measureTiers(paper)[0]).toMatchObject({ declared: "T0", ratio: 12.5, measured: "T0", restless: false });
    expect(tierFindings(measureTiers(paper))).toEqual([]);
    // The same canvas still looping on the live page is not T0.
    const looping = measureTiers(paper, ["paper"]);
    expect(looping[0]).toMatchObject({ measured: "T2", restless: true });
    expect(tierFindings(looping).map((f) => f.message)).toEqual(["canvas paper is declared T0 (drawn once) but keeps drawing frames; a frame measures T2: 12.5× the baseline pass"]);
    // `restless` is about T0 only: a T1 canvas is expected to loop.
    expect(measureTiers([still([canvas({ timing: timing(10) })])], ["hero"])[0].restless).toBe(false);
  });

  it("does not call a still that was never timed T1", () => {
    // Frames that took what a read-back takes: under a quarter of the baseline pass, which is the least a pass can cost.
    const untimed = measureTiers([still([canvas({ timing: { frame: Array(10).fill(0.25), baseline: Array(10).fill(2), sync: Array(10).fill(0.2) } })])]);
    expect(untimed).toEqual([{ id: "hero", declared: "T1", ms: null, baselineMs: null, ratio: null, q1: null, q3: null, pairs: 0, ceiling: null, band: null, measured: null, untimed: true, restless: false }]);
    expect(tierFindings(untimed)).toEqual([
      { kind: "effect-tier", severity: "warn", message: "canvas hero's stills took less time than any draw of that size: the runtime did not time a draw, so its tier is not measured", nodes: ["hero"] },
    ]);
  });

  it("sums a story up by the canvas that stands worst against its ceiling, and its slowest compile", () => {
    // The hero at 7.5 of 12 stands worse than the background at 22.5 of 48.
    const samples = [still([canvas({ timing: timing(15), compileMs: 12.4 }), canvas({ id: "bg", tier: "T2", timing: timing(45), compileMs: 41.6 })])];
    expect(summarizeMeasures(measureTiers(samples), samples)).toEqual({ msPerFrame: 15, baselineMs: 2, ratio: 7.5, q1: 7.5, q3: 7.5, pairs: 10, ceiling: 12, band: "within", declared: "T1", tier: "T1", compileMs: 42 });
    expect(summarizeMeasures([], [])).toEqual(NOT_MEASURED);
  });
});

describe("contextLossFindings", () => {
  const flat = { width: 4, height: 4, data: new Uint8Array(64).fill(200) };
  const mixed = { width: 4, height: 4, data: Uint8Array.from({ length: 64 }, (_, i) => (i * 37) % 256) };
  const png = (image: { width: number; height: number; data: Uint8Array }) => encodePng(image);

  /**
   * A page that answers the check's in-page functions by name: how the context is lost, what the canvas
   * shows afterwards, whether its element paints a poster, and the screenshots it gives.
   */
  function page(over: { how?: "held" | "timed"; poster?: { state: string | null; seen: boolean }; paints?: boolean; restored?: string | null; shots: Uint8Array[]; stateNow?: string }) {
    const calls: string[] = [];
    const shots = [...over.shots];
    return {
      calls,
      evaluate: async (fn: unknown) => {
        const name = typeof fn === "function" ? fn.name : "frames";
        calls.push(name);
        if (name === "takeContext") return { how: over.how ?? "held", from: 3 };
        if (name === "waitForPoster") return over.poster ?? { state: "poster", seen: true };
        if (name === "paintsPoster") return over.paints ?? false;
        if (name === "waitForState") return over.restored === undefined ? "live" : over.restored;
        if (name === "") return over.stateNow ?? "poster";
        return undefined;
      },
      screenshot: async () => shots.shift() ?? png(mixed),
    };
  }
  const check = (p: ReturnType<typeof page>) => contextLossFindings(p as never, probe([canvas({ rect: { x: 0, y: 0, width: 4, height: 4 } })]));

  it("passes a canvas that shows its poster and draws again, and gives the context back itself", async () => {
    const p = page({ shots: [png(mixed), png(mixed)] });
    expect(await check(p)).toEqual([]);
    expect(p.calls.filter((c) => c !== "frames")).toEqual(["takeContext", "waitForPoster", "giveContextBack", "waitForState"]);
  });

  it("takes a poster of one flat color for a poster when the element paints it, and for nothing when it does not", async () => {
    expect(await check(page({ paints: true, shots: [png(flat), png(mixed)] }))).toEqual([]);
    expect((await check(page({ paints: false, shots: [png(flat), png(mixed)] }))).map((f) => f.message)).toEqual(["after canvas hero lost its WebGL context its area is blank: the poster does not show"]);
  });

  it("takes the poster as shown when the state log saw it, however soon the runtime restored the context", async () => {
    // Only the probe could lose this context, and it was back before anyone looked: the canvas is drawing again.
    const p = page({ how: "timed", poster: { state: "live", seen: true }, shots: [png(mixed)] });
    expect(await check(p)).toEqual([]);
    expect(p.calls).not.toContain("paintsPoster");
    // Restored under the screenshot: the flat area was not judged as the poster.
    expect(await check(page({ how: "timed", stateNow: "live", shots: [png(flat), png(mixed)] }))).toEqual([]);
  });

  it("reports a canvas that never shows its poster, one that does not come back, and one that comes back blank", async () => {
    const lost = page({ poster: { state: "live", seen: false }, shots: [] });
    expect((await check(lost)).map((f) => f.message)).toEqual(['after canvas hero lost its WebGL context it shows "live", not its poster']);
    // The context it held is given back all the same.
    expect(lost.calls).toContain("giveContextBack");
    expect((await check(page({ restored: "poster", shots: [png(mixed)] }))).map((f) => f.message)).toEqual(['after canvas hero\'s context was restored it stays "poster" and does not draw again']);
    expect((await check(page({ shots: [png(mixed), ...Array.from({ length: 5 }, () => png(flat))] }))).map((f) => f.message)).toEqual(["after canvas hero's context was restored its area is blank"]);
    // The first frame after a restore may not be on screen at the first look.
    expect(await check(page({ shots: [png(mixed), png(flat), png(flat), png(mixed)] }))).toEqual([]);
  });
});

describe("text the canvas draws", () => {
  const measure = (over: Partial<DrawnTextMeasure> = {}): DrawnTextMeasure => ({
    selector: "h1",
    kind: "text",
    large: true,
    needs: 3,
    contrast: { min: 5.1, p5: 5.4, median: 7.2, max: 9 },
    below: 0,
    worst: { text: "#2f6fed", background: "#f4f5f7", x: 412, y: 180 },
    reason: "ok",
    ...over,
  });
  const frame = (time: number, progress: number, drawnText: DrawnTextMeasure[]) => ({ time, progress, drawnText });

  it("measures the DOM copy's letters in the still, against the still without them", () => {
    // A 40×20 still: white ground, a black bar where the letters are. The copy alone is the bar, black then white.
    const image = (color: (x: number, y: number) => number): Image => ({ width: 40, height: 20, data: Uint8Array.from({ length: 40 * 20 * 4 }, (_, i) => (i % 4 === 3 ? 255 : color((i >> 2) % 40, Math.floor((i >> 2) / 40)))) });
    const bar = (x: number, y: number) => x >= 8 && x < 32 && y >= 6 && y < 14;
    const shot = image((x, y) => (bar(x, y) ? 0 : 255));
    const text = { selector: "h1", anchor: "title", source: "text" as const, kind: "text" as const, large: true, needs: 3, rect: { x: 8, y: 6, width: 24, height: 8 } };
    const captured = {
      probe: probe([canvas({ state: "still" })]),
      shot,
      under: shot,
      effect: shot,
      over: { width: 40, areas: [], texts: [] },
      drawn: { texts: [text], black: image((x, y) => (bar(x, y) ? 0 : 200)), white: image((x, y) => (bar(x, y) ? 255 : 200)), without: image(() => 255) },
    };
    expect(describeStill({ time: 0, progress: 0 }, "default", captured).drawnText).toEqual([
      { selector: "h1", kind: "text", large: true, needs: 3, contrast: { min: 21, p5: 21, median: 21, max: 21 }, below: 0, worst: { text: "#000000", background: "#ffffff", x: 9, y: 7 }, reason: "ok" },
    ]);
    // A still with nothing drawn from the page records an empty list.
    expect(describeStill({ time: 0, progress: 0 }, "default", { ...captured, drawn: undefined }).drawnText).toEqual([]);
  });

  it("passes text whose low end meets the minimum in every still", () => {
    expect(drawnTextFindings([frame(0, 0, [measure()]), frame(1200, 0, [measure()])])).toEqual([]);
  });

  it("fails text that is below the minimum everywhere in some still, and points at that still", () => {
    const bad = measure({ contrast: { min: 1.2, p5: 1.3, median: 1.8, max: 2.6 }, below: 1, worst: { text: "#8aa0c8", background: "#9fb2d6", x: 300, y: 96 }, reason: "below-everywhere" });
    const part = measure({ contrast: { min: 2.1, p5: 2.4, median: 5, max: 9 }, below: 0.214, reason: "below-in-part" });
    expect(drawnTextFindings([frame(0, 0, [measure()]), frame(1200, 0, [part]), frame(1200, 0.5, [bad])])).toEqual([
      {
        kind: "text-in-effect",
        severity: "error",
        message:
          "what the effect draws is below 3:1 everywhere at t=1200 p=0.5 (large text): contrast min 1.2, P5 1.3, median 1.8, max 2.6; 100% of the letters' area is below; worst pair #8aa0c8 on #9fb2d6 at (300, 96) [below-everywhere]",
        nodes: ["h1"],
      },
    ]);
  });

  it("asks for a look when only part is below, when strokes are too thin, or when no background was read", () => {
    const part = measure({ large: false, needs: 4.5, contrast: { min: 2.1, p5: 2.4, median: 5, max: 9 }, below: 0.2146, reason: "below-in-part" });
    const worse = measure({ large: false, needs: 4.5, contrast: { min: 1.9, p5: 2.2, median: 5, max: 9 }, below: 0.3, reason: "below-in-part" });
    expect(drawnTextFindings([frame(0, 0, [part]), frame(4000, 0, [worse])])).toEqual([
      {
        kind: "text-in-effect",
        severity: "warn",
        message:
          "what the effect draws is below 4.5:1 in part at t=4000 p=0 (body text); look at that still: contrast min 1.9, P5 2.2, median 5, max 9; 30% of the letters' area is below; worst pair #2f6fed on #f4f5f7 at (412, 180) [below-in-part]",
        nodes: ["h1"],
      },
    ]);
    const thin = measure({ selector: "p", large: false, needs: 4.5, contrast: null, below: null, worst: null, reason: "thin-strokes" });
    expect(drawnTextFindings([frame(0, 0, [thin])]).map((f) => [f.severity, f.message])).toEqual([["warn", "what the effect draws has strokes too thin to measure two pixels inside at t=0 p=0 (body text); look at that still [thin-strokes]"]]);
    const lost = measure({ contrast: null, below: null, worst: null, reason: "no-background" });
    expect(drawnTextFindings([frame(0, 0, [lost])])[0].message).toBe("no background could be read beside what the effect draws at t=0 p=0 (large text); look at that still [no-background]");
  });

  it("never makes a graphic more than a warning: a logo is exempt, and verify cannot tell one from an icon", () => {
    const logo = measure({ selector: "svg", kind: "graphic", large: false, contrast: { min: 1.1, p5: 1.2, median: 1.4, max: 2 }, below: 1, reason: "below-everywhere" });
    expect(drawnTextFindings([frame(0, 0, [logo])]).map((f) => [f.severity, f.message.split(":")[0] + ":" + f.message.split(":")[1]])).toEqual([["warn", "what the effect draws is below 3:1 everywhere at t=0 p=0 (a graphic, WCAG 1.4.11)"]]);
  });

  it("speaks Korean", () => {
    setLocale("ko");
    const bad = measure({ contrast: { min: 1.2, p5: 1.3, median: 1.8, max: 2.6 }, below: 1, worst: { text: "#8aa0c8", background: "#9fb2d6", x: 300, y: 96 }, reason: "below-everywhere" });
    expect(drawnTextFindings([frame(1200, 0.5, [bad])])[0].message).toBe(
      "효과가 그린 것이 전부 3:1에 못 미친다(t=1200 p=0.5, 큰 글자): 대비 최소 1.2, P5 1.3, 중앙 1.8, 최대 2.6. 글자 면적의 100%가 미달. 최악 쌍은 #9fb2d6 위의 #8aa0c8, 좌표 (300, 96) [below-everywhere]",
    );
  });
});

describe("pointer tiles", () => {
  const tile = (condition: string, pointer: [number, number], changed: number) => ({ condition, time: 1200, progress: 0, pointer, changed });
  const row = (condition: string, changed: number[]) => [{ condition, time: 1200, progress: 0, pointer: null }, ...pointerStills().map((s, i) => tile(condition, s.pointer, changed[i]))];

  it("puts the pointer at three places of the canvas, each reached by a short straight stroke", () => {
    expect(pointerStills()).toEqual([
      { time: 1200, progress: 0, pointer: [0.25, 0.5] },
      { time: 1200, progress: 0, pointer: [0.5, 0.5] },
      { time: 1200, progress: 0, pointer: [0.75, 0.65] },
    ]);
    const stroke = pointerStroke([0.5, 0.5]);
    expect(stroke.stepMs).toBe(16);
    expect(stroke.path).toHaveLength(12);
    expect([stroke.path[0], stroke.path[11]]).toEqual([[0.3, 0.38], [0.5, 0.5]]);
    // Evenly spaced along one line.
    expect(stroke.path[1][0] - stroke.path[0][0]).toBeCloseTo(0.2 / 11, 3);
  });

  it("counts the share of the canvases' area two stills differ in, and nothing outside it", () => {
    const image = (paint: (x: number, y: number) => number): Image => ({ width: 20, height: 10, data: Uint8Array.from({ length: 800 }, (_, i) => (i % 4 === 3 ? 255 : paint((i >> 2) % 20, Math.floor((i >> 2) / 20)))) });
    const rest = image(() => 100);
    const lit = image((x) => (x < 5 ? 200 : 103));
    // A quarter of the canvas changed; a difference of 3 a channel is the same pixel.
    expect(changedShare(lit, rest, [{ x: 0, y: 0, width: 20, height: 10 }])).toBe(0.25);
    expect(changedShare(lit, rest, [{ x: 10, y: 0, width: 10, height: 10 }])).toBe(0);
    expect(changedShare(lit, rest, [])).toBe(0);
    expect(changedShare(lit, { ...rest, width: 10, height: 20 }, [{ x: 0, y: 0, width: 5, height: 5 }])).toBe(1);
  });

  it("warns when a canvas that reads the pointer shows nothing of it, under the default condition only", () => {
    expect(pointerFindings(row("default", [0.153, 0.148, 0.12]))).toEqual([]);
    // One tile is enough: an effect may ignore the pointer over part of its area.
    expect(pointerFindings(row("default", [0, 0.02, 0]))).toEqual([]);
    expect(pointerFindings(row("default", [0, 0.0004, 0]))).toEqual([
      { kind: "pointer-responds", severity: "warn", message: "the effect reads the pointer, yet its stills with the pointer are the same as the one without (t=1200 p=0 pointer=0.25,0.5, t=1200 p=0 pointer=0.5,0.5, t=1200 p=0 pointer=0.75,0.65): the binding does nothing" },
    ]);
    expect(pointerFindings(row("colorScheme:dark", [0, 0, 0]))).toEqual([]);
    // A row without pointer tiles has nothing to compare.
    expect(pointerFindings([{ condition: "default", time: 1200, progress: 0, pointer: null }])).toEqual([]);
  });

  it("fails a canvas that follows the pointer under reduced motion or on a touch screen", () => {
    expect(pointerFindings(row("motion:reduce", [0, 0, 0]))).toEqual([]);
    expect(pointerFindings(row("viewport:360 input:touch", [0.0003, 0, 0]))).toEqual([]);
    expect(pointerFindings(row("motion:reduce", [0.153, 0, 0.12]))).toEqual([
      { kind: "pointer-gated", severity: "error", message: "the effect follows the pointer where pointer input is off (reduced motion, a touch screen): t=1200 p=0 pointer=0.25,0.5 (15.3%), t=1200 p=0 pointer=0.75,0.65 (12%)" },
    ]);
    expect(pointerFindings(row("viewport:360 input:touch", [0, 0.2, 0]))[0]).toMatchObject({ kind: "pointer-gated", severity: "error" });
    setLocale("ko");
    expect(pointerFindings(row("motion:reduce", [0.2, 0, 0]))[0].message).toBe("포인터 입력이 꺼져야 하는 조건(모션 줄이기, 터치 화면)에서 효과가 포인터를 따라간다: t=1200 p=0 pointer=0.25,0.5 (20%)");
  });

  it("moves the mouse over a canvas that sleeps at rest and reads the pointer, and warns when it does not sleep again", async () => {
    const page = (busy: string[]) => {
      const moves: string[] = [];
      return { moves, evaluate: async (fn: unknown) => (typeof fn === "function" && fn.name === "waitForIdle" ? busy : undefined), screenshot: async () => new Uint8Array(), mouse: { move: async (x: number, y: number) => void moves.push(`${x},${y}`), wheel: async () => undefined } };
    };
    const sleeper = canvas({ id: "light", pointer: true, idle: true, rect: { x: 100, y: 200, width: 400, height: 200 } });
    const calm = page([]);
    expect(await pointerIdleFindings(calm as never, probe([sleeper]))).toEqual([]);
    expect(calm.moves).toEqual(["200,300", "400,270", "-1,-1"]);
    expect(await pointerIdleFindings(page(["light"]) as never, probe([sleeper]))).toEqual([{ kind: "effect-idle", severity: "warn", message: "still drawing frames 4 s after the pointer stopped: light", nodes: ["light"] }]);
    // A canvas that draws all the time anyway, and one that does not read the pointer, are left alone.
    const others = page(["x"]);
    expect(await pointerIdleFindings(others as never, probe([canvas({ pointer: true, idle: false }), canvas({ id: "bg", pointer: false, idle: true })]))).toEqual([]);
    expect(others.moves).toEqual([]);
  });
});

describe("thirdPartyFindings", () => {
  it("reports requests that left the preview's origin, once each", () => {
    const urls = ["http://127.0.0.1:4180/src/a.tsx", "data:image/png;base64,AA", "https://fonts.example.com/a.woff2", "https://fonts.example.com/a.woff2", "ws://127.0.0.1:4180/"];
    expect(thirdPartyFindings(urls, "http://127.0.0.1:4180")).toEqual([{ kind: "no-third-party", severity: "error", message: "1 external resources outside effectOrigins", nodes: ["https://fonts.example.com/a.woff2"] }]);
    expect(thirdPartyFindings(urls.slice(0, 2), "http://127.0.0.1:4180")).toEqual([]);
  });
});

describe("filmstrip", () => {
  const frame = (time: number, progress: number, over: object = {}) => ({ condition: "default", time, progress, pointer: null, passes: 1, tier: "T1", renderScale: 1, blank: false, text: [], drawnText: [], ...over });

  it("distinguishes a requested frame from an actual draw, reduced final state and an old probe", () => {
    const sample = (time: number, progress: number, reduced = false) =>
      frame(1200, 0.5, { canvases: [canvas({ state: "still", rendered: { time, progress, reduced, count: 1 } })] });
    expect(stillFindings([sample(1200, 0.5), sample(1200, 1, true), frame(0, 0)])).toEqual([]);
    expect(stillFindings([sample(0, 0.5), sample(1200, 0), frame(0, 0, {
      canvases: [canvas({ state: "still", rendered: null })],
    })]).map(f => f.kind)).toEqual(["effect-frame", "effect-frame", "effect-frame"]);
  });

  it("takes the README's times at progress 0, then its scroll positions", () => {
    expect(filmstripStills()).toEqual([
      { time: 0, progress: 0 },
      { time: 1200, progress: 0 },
      { time: 4000, progress: 0 },
      { time: 1200, progress: 0.25 },
      { time: 1200, progress: 0.5 },
      { time: 1200, progress: 0.75 },
      { time: 1200, progress: 1 },
    ]);
  });

  it("reports blank stills and the worst contrast of each text over the effect", () => {
    const findings = stillFindings([
      frame(0, 0, { blank: true, text: [{ selector: "h1", contrast: 3.1, min: 4.5 }] }),
      frame(1200, 0, { text: [{ selector: "h1", contrast: 2.2, min: 4.5 }, { selector: "p", contrast: 5, min: 4.5 }] }),
      frame(1200, 0.5, { blank: true }),
    ]);
    expect(findings).toEqual([
      { kind: "effect-not-blank", severity: "error", message: "the effect draws one flat color or nothing at t=0 p=0, t=1200 p=0.5" },
      { kind: "text-over-effect", severity: "error", message: "text over the effect has contrast 2.2:1 at t=1200 p=0; it needs 4.5:1 (WCAG 1.4.3)", nodes: ["h1"] },
    ]);
  });

  it("orders rows as the README does and numbers the tiles across them", () => {
    const tile = { width: 2, height: 1, data: new Uint8Array(8).fill(255) };
    const { image, json } = assembleFilmstrip("fx.stories.tsx::Hero", [
      { condition: "motion:reduce", tiles: [tile], frames: [{ ...frame(0, 0), condition: "motion:reduce" }] },
      { condition: "default", tiles: [tile, tile], frames: [frame(0, 0), frame(1200, 0)], measured: { ...NOT_MEASURED, msPerFrame: 14.2, baselineMs: 1.4, ratio: 10.1, declared: "T1", tier: "T1", compileMs: 41 } },
    ]);
    expect(json.story).toBe("fx.stories.tsx::Hero");
    expect(json.frames.map((f) => [f.condition, f.time, f.file])).toEqual([
      ["default", 0, "filmstrip.png#0"],
      ["default", 1200, "filmstrip.png#1"],
      ["motion:reduce", 0, "filmstrip.png#2"],
    ]);
    expect(json.measured).toEqual({ ...NOT_MEASURED, msPerFrame: 14.2, baselineMs: 1.4, ratio: 10.1, declared: "T1", tier: "T1", compileMs: 41 });
    // A view transition's stills come last, whatever order the rows arrive in.
    const withTransition = assembleFilmstrip("x", [
      { condition: "transition", tiles: [tile], frames: [{ ...frame(0, 0), condition: "transition", transition: 0.5 }] },
      { condition: "motion:reduce", tiles: [tile], frames: [{ ...frame(0, 0), condition: "motion:reduce" }] },
    ]).json;
    expect(withTransition.frames.map((f) => [f.condition, f.file, f.transition])).toEqual([
      ["motion:reduce", "filmstrip.png#0", undefined],
      ["transition", "filmstrip.png#1", 0.5],
    ]);
    // A story whose default row measured nothing still says so, key by key.
    expect(assembleFilmstrip("x", [{ condition: "motion:reduce", tiles: [tile], frames: [frame(0, 0)] }]).json.measured).toEqual(NOT_MEASURED);
    expect([image.width, image.height]).toEqual([8 + 2 + 8 + 2 + 8, 8 + 1 + 8 + 1 + 8]);
  });
});

it("separates passive third-party resources from scripts and respects exact origins", () => {
  const urls = [
    { url: "https://assets.example.com/style.woff2", type: "font" },
    { url: "https://other.example.com/logo.svg?secret=value", type: "image" },
    { url: "https://assets.example.com.evil/test.js", type: "script" },
  ];
  expect(thirdPartyFindings(urls, "http://localhost", ["https://assets.example.com"])).toMatchObject([
    { severity: "error", nodes: ["https://assets.example.com.evil/test.js"] },
    { severity: "warn", nodes: ["https://other.example.com/logo.svg"] },
  ]);
});
