import { setLocale } from "@ptry/core";
import { beforeEach, describe, expect, it } from "vitest";
import {
  assembleFilmstrip,
  budgetFindings,
  compileFindings,
  compileTimeFindings,
  describeStill,
  filmstripStills,
  isEffectsError,
  measureTiers,
  type Probe,
  type ProbeCanvas,
  stillFindings,
  thirdPartyFindings,
  tierFindings,
  tierOf,
} from "./immersive.js";

beforeEach(() => setLocale("en"));

describe("describeStill", () => {
  const image = { width: 10, height: 10, data: new Uint8Array(400).fill(255) };
  const capture = (over: { areas?: { x: number; y: number; width: number; height: number }[]; empty?: number }, state = "still") => ({
    probe: probe([canvas({ state })]),
    shot: image,
    under: image,
    effect: image,
    over: { width: 10, areas: over.areas ?? [], empty: over.empty, texts: [] },
  });

  it("calls an effect whose element has no size blank, and does not judge one scrolled out of view", () => {
    const still = { time: 0, progress: 0 };
    expect(describeStill(still, "default", capture({ empty: 1 })).blank).toBe(true);
    expect(describeStill(still, "default", capture({ empty: 0 })).blank).toBeNull();
    // A canvas on its poster has no still to judge, sized or not.
    expect(describeStill(still, "default", capture({ empty: 1 }, "poster")).blank).toBeNull();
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
  reason: null,
  error: null,
  rect: { x: 0, y: 0, width: 1280, height: 720 },
  top: 0,
  ...over,
});
const probe = (canvases: ProbeCanvas[], contexts = canvases.length): Probe => ({ contexts, canvases, restore: true });

describe("budgetFindings", () => {
  const fine = { coarse: false, viewportHeight: 900 };

  it("passes a page within every budget", () => {
    expect(budgetFindings(probe([canvas(), canvas({ id: "card", tier: "T2", cost: 3, pixels: 300_000, top: 2000 })]), fine)).toEqual([]);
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
      "the page's effects cost 11 (T1 = 1, T2 = 3, T3 = 5); the budget is 8",
      "2 T3 canvases on one page; at most one is allowed",
    ]);
    expect(findings.every((f) => f.kind === "effect-budget" && f.severity === "error")).toBe(true);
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
});

describe("compileFindings", () => {
  it("reports a canvas a compile left unavailable, with the author's line", () => {
    const failed = canvas({ state: "unavailable", reason: "compile", error: { layer: "rays", effect: "light-rays", line: 12, column: 5, message: "'foo' : undeclared identifier" } });
    expect(compileFindings(probe([failed, canvas({ id: "x", state: "unavailable", reason: "no-webgl2" })]))).toEqual([
      { kind: "effect-compile", severity: "error", message: "canvas hero did not compile (light-rays / rays:12:5): 'foo' : undeclared identifier", nodes: ["hero"] },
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
  it("measures each canvas over its stills, scaled to 1280×720, against the baseline, and reports a declared tier below it", () => {
    expect([tierOf(16), tierOf(16.1), tierOf(64), tierOf(90)]).toEqual(["T1", "T2", "T2", "T3"]);
    // Half the pixels at 20 ms is 40 ms at 1280×720: 20× a 2 ms baseline.
    const samples = [[canvas({ frameMs: 18, pixels: 460_800 }), canvas({ id: "bg", tier: "T2", frameMs: 30 })], [canvas({ frameMs: 22, pixels: 460_800 }), canvas({ id: "bg", tier: "T2", frameMs: null })]];
    const measures = measureTiers(samples, 2);
    expect(measures).toEqual([
      { id: "hero", declared: "T1", ms: 40, ratio: 20, measured: "T2", samples: 2 },
      { id: "bg", declared: "T2", ms: 30, ratio: 15, measured: "T1", samples: 1 },
    ]);
    expect(tierFindings(measures)).toEqual([{ kind: "effect-tier", severity: "warn", message: "canvas hero is declared T1 but measures T2: 20× the baseline gradient (40 ms a frame at 1280×720 on SwiftShader)", nodes: ["hero"] }]);
  });
});

describe("thirdPartyFindings", () => {
  it("reports requests that left the preview's origin, once each", () => {
    const urls = ["http://127.0.0.1:4180/src/a.tsx", "data:image/png;base64,AA", "https://fonts.example.com/a.woff2", "https://fonts.example.com/a.woff2", "ws://127.0.0.1:4180/"];
    expect(thirdPartyFindings(urls, "http://127.0.0.1:4180")).toEqual([{ kind: "no-third-party", severity: "error", message: "1 requests to other origins; an immersive page loads nothing from elsewhere", nodes: ["https://fonts.example.com/a.woff2"] }]);
    expect(thirdPartyFindings(urls.slice(0, 2), "http://127.0.0.1:4180")).toEqual([]);
  });
});

describe("filmstrip", () => {
  const frame = (time: number, progress: number, over: object = {}) => ({ condition: "default", time, progress, passes: 1, tier: "T1", renderScale: 1, blank: false, text: [], ...over });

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
      { condition: "default", tiles: [tile, tile], frames: [frame(0, 0), frame(1200, 0)], measured: { msPerFrame: 14.2, tier: "T1", compileMs: 41 } },
    ]);
    expect(json.story).toBe("fx.stories.tsx::Hero");
    expect(json.frames.map((f) => [f.condition, f.time, f.file])).toEqual([
      ["default", 0, "filmstrip.png#0"],
      ["default", 1200, "filmstrip.png#1"],
      ["motion:reduce", 0, "filmstrip.png#2"],
    ]);
    expect(json.measured).toEqual({ msPerFrame: 14.2, tier: "T1", compileMs: 41 });
    expect([image.width, image.height]).toEqual([8 + 2 + 8 + 2 + 8, 8 + 1 + 8 + 1 + 8]);
  });
});
