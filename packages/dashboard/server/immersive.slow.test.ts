import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { setLocale } from "@ptry/core";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { costliestTogether, pausedIdleFindings, textOver, posterTextFindings, READ_PROBE, type FilmstripJson, type Probe } from "./immersive.js";
import { decodePng } from "./png.js";
import { runVerify } from "../test/verify.js";
import type { VerifyReport } from "./verify.js";

// Slow: starts the fixture's dev server and Chromium. The fixture (test/fixtures/immersive) draws with a
// tiny raw-WebGL2 stand-in for the effects runtime that keeps the probe and still contract; each broken
// story breaks one part of it. The three runs below take a few minutes together.
const fixture = join(resolve(import.meta.dirname, ".."), "test/fixtures/immersive");
const story = (name: string) => `src/fx.stories.tsx::${name}`;

function chromiumInstalled(): boolean {
  try {
    const { chromium } = createRequire(import.meta.url)("playwright") as { chromium: { executablePath(): string } };
    return existsSync(chromium.executablePath());
  } catch {
    return false;
  }
}

/** The kinds a story's runs found, per condition, leaving out console noise. */
function kinds(report: VerifyReport, target: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const run of report.runs.filter((r) => r.target === target)) out[run.condition] = [...new Set(run.findings.map((f) => f.kind).filter((k) => k !== "console"))].sort();
  return out;
}

describe.runIf(chromiumInstalled())("immersive stories in a browser", () => {
  beforeAll(() => setLocale("en"));

  it("checks the visible fallback copy over a poster even when no canvas exists", { timeout: 30_000 }, async () => {
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 360, height: 280 }, deviceScaleFactor: 2 });
      await page.setContent(`<section style="isolation:isolate">
        <div data-slot="effect-poster" style="position:absolute;inset:0;background:linear-gradient(90deg,black,white 35%,white 65%,black);z-index:-1"></div>
        <h2 style="text-align:center;color:white;font-size:32px">밤</h2></section>`);
      expect(await posterTextFindings(page)).toMatchObject([{ kind: "text-over-effect", rule: "poster-contrast", severity: "error", nodes: ["h2"] }]);
      expect(await page.locator("#pottery-hide-text").count()).toBe(0);
      await page.locator("[data-slot=effect-poster]").evaluate(el => { el.style.background = "black"; });
      expect(await posterTextFindings(page)).toEqual([]);
      await page.locator("[data-slot=effect-poster]").evaluate(el => { el.style.cssText += ";background:white;visibility:hidden"; });
      expect(await posterTextFindings(page)).toEqual([]);
    } finally {
      await browser.close();
    }
  });

  it("reads where each canvas can be on screen: in place, fixed, along a sticky scene, inside a scroller", { timeout: 30_000 }, async () => {
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1000, height: 500 } });
      const fx = (id: string, style = "") => `<div data-effect-id="${id}" style="height:200px;${style}"></div>`;
      await page.setContent(`<body style="margin:0;height:9000px">
        ${fx("place")}
        <div style="position:fixed;top:0;width:100px">${fx("fixed")}</div>
        <section style="height:3000px;margin-top:800px"><div style="position:sticky;top:0;height:500px">${fx("sticky")}</div></section>
        <div style="height:300px;overflow-y:auto"><div style="height:2000px"></div>${fx("scroller")}</div>
        ${fx("hidden", "display:none")}
        <script>window.__POTTERY_EFFECTS__ = { contexts: 1, canvases: ["place", "fixed", "sticky", "scroller", "hidden"].map((id) => ({
          id, state: "live", tier: "T1", passes: 1, cost: 2, layers: [], ...(id === "place" ? { warnings: [{ layer: "l0", effect: "steps", line: 3, column: 1, message: "long" }] } : {}) })) };</script>`);
      const read = () => page.evaluate<Probe>(READ_PROBE);
      const probe = await read();
      expect(Object.fromEntries(probe.canvases.map((c) => [c.id, c.span]))).toMatchObject({
        place: { top: 0, bottom: 200 }, fixed: null, sticky: { top: 1000, bottom: 4000 }, scroller: { top: 4000, bottom: 4300 },
      });
      expect(probe.canvases.map((c) => c.warnings?.length)).toEqual([1, 0, 0, 0, 0]);
      // The fixed one with the sticky scene and the scroller below it; the one with no box is never on screen.
      expect(costliestTogether(probe.canvases, 500)).toEqual({ cost: 6, ids: ["fixed", "sticky", "scroller"] });
      // The same places wherever the page is scrolled to.
      await page.evaluate(() => scrollTo(0, 2500));
      const placed = (p: Probe) => p.canvases.filter((c) => c.id !== "hidden").map((c) => c.span);
      expect(placed(await read())).toEqual(placed(probe));
    } finally {
      await browser.close();
    }
  });

  it("checks pause through a real hit and catches submissions after an idle claim", { timeout: 30_000 }, async () => {
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ hasTouch: true });
      await page.setContent(`
        <button aria-label="Pause animation" aria-pressed="false"
          onclick="this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') === 'false')">Pause</button>
        <div style="position:fixed;inset:0"></div>
        <script>
          window.__POTTERY_EFFECTS__ = { canvases: [{ id: "a", idle: true, rendered: { count: 1 } }] };
        </script>`);
      const probe = { canvases: [{ id: "a" }] } as Probe;
      const check = (touch = false) => pausedIdleFindings(page, probe, touch);
      expect((await check()).map(f => f.kind)).toEqual(["effect-control"]);
      expect(await page.locator("[data-pottery-check-pause]").count()).toBe(0);
      await page.locator("div").evaluate(el => el.remove());
      expect(await check(true)).toEqual([]);
      expect(await page.locator("button").getAttribute("aria-pressed")).toBe("false");
      await page.evaluate("setInterval(() => window.__POTTERY_EFFECTS__.canvases[0].rendered.count++, 20)");
      expect((await check()).map(f => f.kind)).toEqual(["effect-idle"]);
      expect(await page.locator("button").getAttribute("aria-pressed")).toBe("false");
    } finally {
      await browser.close();
    }
  });

  it("checks and restores a pause delivered before Playwright timed out", { timeout: 30_000 }, async () => {
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent(`
        <button aria-label="Pause animation" aria-pressed="false"
          onclick="this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') === 'false')">Pause</button>
        <script>window.__POTTERY_EFFECTS__ = { canvases: [{ id: "a", idle: false }] };</script>`);
      const button = page.locator("button");
      const click = button.click.bind(button);
      const clicks = vi.spyOn(button, "click").mockImplementation(async options => {
        await click(options);
        throw Object.assign(new Error("late acknowledgement"), { name: "TimeoutError" });
      });
      vi.spyOn(page, "locator").mockReturnValue(button);
      const findings = await pausedIdleFindings(page, { canvases: [{ id: "a" }] } as Probe);
      expect(findings.map(f => f.kind)).toEqual(["effect-idle"]);
      expect(clicks).toHaveBeenCalledTimes(2);
      expect(await button.getAttribute("aria-pressed")).toBe("false");
    } finally {
      await browser.close();
    }
  });

  it("does not blame the pause control when a CPU renderer draws only a frame or two a second", { timeout: 60_000 }, async () => {
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent(`
        <button aria-label="Pause animation" aria-pressed="false"
          onclick="this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') === 'false')">Pause</button>
        <script>
          const canvas = { id: "a", idle: true, rendered: { count: 1 } };
          window.__POTTERY_EFFECTS__ = { canvases: [canvas] };
          (function draw() {
            for (const end = performance.now() + 600; performance.now() < end;);
            canvas.rendered.count++;
            requestAnimationFrame(draw);
          })();
        </script>`);
      expect((await pausedIdleFindings(page, { canvases: [{ id: "a" }] } as Probe)).map(f => f.kind)).toEqual(["effect-idle"]);
      expect(await page.locator("button").getAttribute("aria-pressed")).toBe("false");
    } finally {
      await browser.close();
    }
  });

  it("counts only the part of a canvas its scene leaves in view, and judges a fair share of it", { timeout: 60_000 }, async () => {
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
      const over = async (outer: string, inner: string) => {
        await page.setContent(`<body style="margin:0"><div style="${outer}"><canvas style="${inner}"></canvas></div>`);
        const { areas, judged } = await page.evaluate<{ areas: { y: number; height: number }[]; judged: { y: number; height: number }[] }>(textOver("canvas"));
        return [areas.map((a) => [a.y, a.height]), judged.length];
      };
      const stage = "position:relative;height:200px;overflow:clip", canvas = "position:absolute;left:0;width:400px;height:200px;";
      expect(await over(stage, `${canvas}top:0`)).toEqual([[[0, 200]], 1]);
      // Below the edge of its stage: inside the viewport's box, but nobody sees it.
      expect(await over(stage, `${canvas}top:200px`)).toEqual([[], 0]);
      // A strip is in view, too little of the effect to call it blank.
      expect(await over(stage, `${canvas}top:180px`)).toEqual([[[180, 20]], 0]);
      // An ancestor that is not its containing block does not cut it off.
      expect(await over("height:200px;overflow:clip", `${canvas}top:200px`)).toEqual([[[200, 200]], 1]);
    } finally {
      await browser.close();
    }
  });

  it("isolates compact CSS and delayed data requests from keyboard flows", { timeout: 90_000 }, async () => {
    const targets = ["Network", "Compact", "Regular"].map(name => `src/interaction.stories.tsx::${name}`);
    const report = await runVerify({ root: fixture, targets, conditions: ["network:slow", "density:compact", "input:keyboard"] });
    expect(report.runs.map(r => [r.target, r.condition])).toEqual([
      [targets[0], "network:slow"], [targets[1], "density:compact"], [targets[2], "input:keyboard"],
    ]);
    expect(report.runs.flatMap(r => r.findings)).toEqual([]);
  });

  it("lays a page out in a 2x screen's own pixels, as a canvas measures them", { timeout: 120_000 }, async () => {
    const report = await runVerify({ root: fixture, targets: [story("DevicePixels")], conditions: ["deviceScale:2"] });
    expect(report.runs.map((r) => [r.condition, r.findings])).toEqual([["deviceScale:2", []]]);
  });

  it("runs a good scene under every condition and the immersive ones, and writes its filmstrip", { timeout: 300_000 }, async () => {
    const plain = "src/plain.stories.tsx::Default";
    const report = await runVerify({ root: fixture, targets: [story("Good"), plain] });
    expect(report.onlyFor).toEqual({
      immersive: ["gpu:none", "cpu:slow", "motion:attr", "deviceScale:2"], reflow: ["viewport:360 input:touch textScale:2 lang:ko"],
      narrow: ["viewport:320 height:640 input:touch textScale:2 lang:ko"],
      short: ["viewport:360 height:280 input:touch textScale:2 lang:ko"],
      "keyboard-flow": ["input:keyboard"], "density-aware": ["density:compact"],
      "data-loading": ["network:slow"], page: ["lang:page"],
    });
    expect(report.notChecked).toContain("input:keyboard (2/2 without keyboard-flow)");
    const good = report.runs.filter((r) => r.target === story("Good"));
    expect(good.map((r) => r.condition)).toEqual([...report.conditions.slice(0, 6), "gpu:none", "cpu:slow", "motion:attr", ...report.conditions.slice(6), "deviceScale:2"]);
    // An untagged story runs the regular matrix only.
    expect(report.runs.filter((r) => r.target === plain).map((r) => r.condition)).toEqual(report.conditions);
    for (const run of report.runs) expect(run.findings, `${run.target} ${run.condition}`).toEqual([]);

    expect(report.filmstrips).toMatchObject([{ target: story("Good"), png: ".pottery/verify/src_fx.stories.tsx_Good/filmstrip.png", json: ".pottery/verify/src_fx.stories.tsx_Good/filmstrip.json" }]);
    const json = JSON.parse(readFileSync(join(report.root, report.filmstrips[0].json), "utf8")) as FilmstripJson;
    // The report carries what the filmstrip measured, so a reader of the report need not open the file.
    expect(report.filmstrips[0].measured).toEqual(json.measured);
    expect(json.story).toBe(story("Good"));
    expect(json.frames).toHaveLength(4 * 7);
    expect([...new Set(json.frames.map((f) => f.condition))]).toEqual(["default", "colorScheme:dark", "motion:reduce", "viewport:360 input:touch"]);
    expect(json.frames.slice(0, 7).map((f) => [f.time, f.progress, f.file])).toEqual([
      [0, 0, "filmstrip.png#0"],
      [1200, 0, "filmstrip.png#1"],
      [4000, 0, "filmstrip.png#2"],
      [1200, 0.25, "filmstrip.png#3"],
      [1200, 0.5, "filmstrip.png#4"],
      [1200, 0.75, "filmstrip.png#5"],
      [1200, 1, "filmstrip.png#6"],
    ]);
    expect(json.frames[0]).toMatchObject({ passes: 1, tier: "T1", renderScale: 1, blank: false });
    expect(json.frames[0].text.find((x) => x.selector === "h1")).toMatchObject({ min: 3 });
    expect(json.frames[0].text.find((x) => x.selector === "h1")!.contrast).toBeGreaterThan(7);
    // The last position scrolls the hero away: no canvas on screen, nothing to judge.
    expect(json.frames[6]).toMatchObject({ blank: null, text: [] });
    // Two sines and three mixes against the baseline's one sin: a few times its cost, well inside T1. Ten stills of ten rounds each.
    expect(json.measured).toMatchObject({ declared: "T1", tier: "T1", band: "within", ceiling: 12, pairs: 100, compileMs: expect.any(Number), baselineMs: expect.any(Number) });
    expect(json.measured.ratio).toBeGreaterThan(0.5);
    expect(json.measured.ratio).toBeLessThan(12);
    expect(json.measured.q1).toBeLessThanOrEqual(json.measured.ratio!);
    expect(json.measured.q3).toBeGreaterThanOrEqual(json.measured.ratio!);
    // Rows of seven 320 px tiles with 8 px gaps; the 360 px row is a phone screen scaled to 320 wide.
    const png = decodePng(readFileSync(join(report.root, report.filmstrips[0].png)));
    expect([png.width, png.height]).toEqual([8 + 7 * (320 + 8), 8 + 3 * (225 + 8) + (711 + 8)]);
  });

  it("fires each check on the scene that breaks it, and only that one", { timeout: 600_000 }, async () => {
    const expected: Record<string, string[]> = {
      Blank: ["effect-not-blank"],
      ThreeContexts: ["effect-budget"],
      NeverRestores: ["context-loss"],
      LowContrast: ["text-over-effect"],
      ThirdParty: ["no-third-party"],
      WheelHijack: ["flow"],
      CompileError: ["effect-compile"],
      NeverIdle: ["effect-idle"],
      Heavy: ["effect-tier"],
      Paper: [],
      PaperNoPoster: ["context-loss"],
      MovingT0: ["effect-tier"],
      NoProbe: [],
    };
    const report = await runVerify({ root: fixture, targets: Object.keys(expected).map(story), conditions: ["baseline"] });
    for (const [name, want] of Object.entries(expected)) expect(kinds(report, story(name)), name).toEqual({ baseline: want });
    const message = (name: string, kind: string) => report.runs.find((r) => r.target === story(name))!.findings.filter((f) => f.kind === kind).map((f) => f.message);
    expect(message("ThreeContexts", "effect-budget")).toEqual(["3 WebGL contexts are live on the page; the budget is 2"]);
    expect(message("NeverRestores", "context-loss")).toEqual(['after canvas hero\'s context was restored it stays "poster" and does not draw again']);
    expect(message("WheelHijack", "flow")[0]).toMatch(/scroll hijack/);
    expect(message("CompileError", "effect-compile")).toContain("canvas hero did not compile (fixture / base:10): 'undefinedColor' : no matching overloaded function found");
    expect(message("NeverIdle", "effect-idle")).toEqual(["still drawing frames after the pause toggle was pressed: hero", "still drawing frames off screen: hero"]);
    expect(message("LowContrast", "text-over-effect")).toHaveLength(2);
    expect(message("Heavy", "effect-tier")[0]).toMatch(/^canvas hero costs [\d.]+× the baseline pass \(quartiles [\d.]+–[\d.]+; [\d.]+ ms a frame at 1280×720 on SwiftShader\); its layers' budget allows 12×$/);
    // A sheet drawn once stays T0 whatever its one frame costs, and its poster of one flat color is a poster.
    const measured = (name: string) => report.filmstrips.find((f) => f.target === story(name))!.measured;
    expect(measured("Paper")).toMatchObject({ declared: "T0", tier: "T0", ratio: expect.any(Number) });
    expect(message("PaperNoPoster", "context-loss")).toEqual(["after canvas hero lost its WebGL context its area is blank: the poster does not show"]);
    expect(message("MovingT0", "effect-tier")[0]).toMatch(/^canvas hero is declared T0 \(drawn once\) but keeps drawing frames; a frame measures T1: [\d.]+× the baseline pass$/);
    expect(measured("MovingT0")).toMatchObject({ declared: "T0", tier: "T1" });
    expect(measured("Heavy")).toMatchObject({ band: "over", ceiling: 12 });
    expect(measured("Heavy").ratio).toBeGreaterThan(20);
    // A story without the runtime still gets its filmstrip; there is just no probe to read.
    const noProbe = report.filmstrips.find((f) => f.target === story("NoProbe"))!;
    const json = JSON.parse(readFileSync(join(report.root, noProbe.json), "utf8")) as FilmstripJson;
    expect(json.frames[0]).toMatchObject({ passes: null, tier: null, blank: null });
    expect(json.measured).toEqual({ msPerFrame: null, baselineMs: null, ratio: null, q1: null, q3: null, pairs: 0, ceiling: null, band: null, declared: null, tier: null, compileMs: null });
  });

  it("puts the pointer in three more stills of a canvas that reads it, and checks that it shows, sleeps and is off where it should be", { timeout: 600_000 }, async () => {
    const names = ["PointerLight", "PointerDead", "PointerUngated", "PointerRestless", "PointerGlare"];
    const report = await runVerify({ root: fixture, targets: names.map(story), conditions: ["baseline", "motion:reduce", "viewport:360 input:touch"] });
    const quiet = { baseline: [], "motion:reduce": [], "viewport:360 input:touch": [] };
    expect(kinds(report, story("PointerLight"))).toEqual(quiet);
    expect(kinds(report, story("PointerDead"))).toEqual({ ...quiet, baseline: ["pointer-responds"] });
    expect(kinds(report, story("PointerUngated"))).toEqual({ ...quiet, "motion:reduce": ["pointer-gated"], "viewport:360 input:touch": ["pointer-gated"] });
    expect(kinds(report, story("PointerRestless"))).toEqual({ ...quiet, baseline: ["effect-idle"] });
    expect(report.runs.find((r) => r.target === story("PointerRestless") && r.condition === "baseline")!.findings.map((f) => f.message)).toEqual(["still drawing frames 4 s after the pointer stopped: hero"]);

    // Ten tiles a row: the seven every story has, then the pointer at three places, each with how much it changed.
    const json = JSON.parse(readFileSync(join(report.root, report.filmstrips.find((f) => f.target === story("PointerLight"))!.json), "utf8")) as FilmstripJson;
    expect(json.frames).toHaveLength(3 * 10);
    const row = (condition: string) => json.frames.filter((f) => f.condition === condition);
    expect(row("default").map((f) => f.pointer)).toEqual([null, null, null, null, null, null, null, [0.25, 0.5], [0.5, 0.5], [0.75, 0.65]]);
    for (const f of row("default").slice(7)) expect(f.changed).toBeGreaterThan(0.02);
    // The text over the effect is checked in the pointer's stills too: a glare is found there and nowhere else.
    expect(kinds(report, story("PointerGlare"))).toEqual({ ...quiet, baseline: ["text-over-effect"] });
    for (const f of report.runs.find((r) => r.target === story("PointerGlare") && r.condition === "baseline")!.findings) expect(f.message).toMatch(/at t=1200 p=0 pointer=0\.\d+,0\.\d+;/);
    for (const f of [...row("motion:reduce"), ...row("viewport:360 input:touch")].filter((x) => x.pointer)) expect(f.changed).toBe(0);
    expect(row("default")[0].changed).toBeUndefined();
  });

  it("checks reduced motion by the media query and by the attribute, and a page without a GPU", { timeout: 300_000 }, async () => {
    const report = await runVerify({ root: fixture, targets: [story("IgnoresReduce"), story("NeedsGpu")], conditions: ["baseline", "motion:reduce", "motion:attr", "gpu:none"] });
    expect(kinds(report, story("IgnoresReduce"))).toEqual({ baseline: [], "gpu:none": [], "motion:attr": ["effect-idle"], "motion:reduce": ["effect-idle"] });
    // Without a GPU the poster must carry the page; this one throws instead.
    expect(kinds(report, story("NeedsGpu"))).toEqual({ baseline: [], "gpu:none": ["render"], "motion:attr": [], "motion:reduce": [] });
  });
});
