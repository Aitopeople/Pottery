import { type DrawnReason, type DrawnTextMeasure, drawnVerdict, measureDrawnText } from "./drawn-text.js";
import { t } from "./messages.js";
import { decodePng, type Image, isBlank, joinTiles, pixelsIn, scaleToWidth, textContrast } from "./png.js";
import type { PwContext, PwPage, VerifyFinding } from "./verify.js";

/**
 * What `pottery verify` adds for stories tagged `immersive` (effects, scroll scenes): the conditions only
 * they run under, the checks that read the effects runtime's probe (`window.__POTTERY_EFFECTS__`, see
 * design-system/effects/README.md), and the filmstrip of stills an agent looks at.
 */

/** The tag that turns the checks in this file on. */
export const IMMERSIVE = "immersive";

/**
 * `gpu:none`: canvases cannot get a WebGL, WebGL2 or WebGPU context and `navigator.gpu` is gone, as on a
 * machine whose GPU is blocklisted. 2D canvases still work (the runtime parses colors through one).
 */
export const NO_GPU = `(() => {
  const blocked = /^(webgl|webgl2|experimental-webgl|webgpu)$/;
  for (const C of [globalThis.HTMLCanvasElement, globalThis.OffscreenCanvas]) {
    if (!C) continue;
    const getContext = C.prototype.getContext;
    C.prototype.getContext = function (type, ...rest) { return blocked.test(String(type)) ? null : getContext.call(this, type, ...rest); };
  }
  try { delete Navigator.prototype.gpu; } catch {}
  if ("gpu" in navigator) try { Object.defineProperty(navigator, "gpu", { value: undefined, configurable: true }); } catch {}
})();`;

/** `motion:attr`: reduced motion asked for by the page's own setting, not by the media query. */
export const MOTION_ATTR = `(() => {
  const set = () => document.documentElement && document.documentElement.setAttribute("data-motion", "reduce");
  set();
  if (!document.documentElement) new MutationObserver((_, o) => { if (document.documentElement) { set(); o.disconnect(); } }).observe(document, { childList: true });
})();`;

// ---------------------------------------------------------------------------------------------------
// The probe

export type Tier = "T0" | "T1" | "T2" | "T3";

/** One canvas as the runtime registers it on `window.__POTTERY_EFFECTS__`, plus where its container is. */
export interface ProbeCanvas {
  id: string;
  state: string;
  tier: string;
  passes: number;
  cost: number;
  renderScale: number;
  pixels: number;
  contexts: number;
  compileMs: number | null;
  frameMs: number | null;
  rendered?: { time: number; progress: number; count: number; reduced: boolean } | null;
  throttle?: { governor: number; budget: number };
  /** The canvas draws edges (text, dots, lines). Undefined on a runtime that does not say. */
  edges?: boolean;
  idle: boolean;
  /** The canvas reads the pointer (a pointer binding, `Ctx.pointer`, a trail). False on a runtime that does not say. */
  pointer: boolean;
  /** A still's timed draws, in ms: the frame beside the baseline pass and that pass over one pixel, in turn (README, Runtime → verify). */
  timing: { frame: number[]; baseline: number[]; sync: number[] } | null;
  /** Every layer, depth first: its effect, the tier it renders as and the tier it counts as in the page budget. Empty on a runtime that does not say. */
  layers: { id: string; effect: string; tier: string; budget: string; visible: boolean }[];
  /** Why a canvas is `unavailable` (`compile`, `no-webgl2`, …), when the runtime says. Not in the README yet. */
  reason: string | null;
  /** The EffectCompileError behind an `unavailable` canvas, when the runtime exposes it. Not in the README yet. */
  error: { layer: string | null; effect: string | null; line: number | null; column: number | null; message: string } | null;
  /** The container (`[data-effect-id]`) in viewport px, when the runtime marks it. */
  rect: { x: number; y: number; width: number; height: number } | null;
  /** The container's top in document px. */
  top: number | null;
  /**
   * Where in the document the canvas can be on screen, in px: its own box, the block a sticky ancestor travels in,
   * or the scroller it moves inside. Null when it can be on screen at any scroll position (fixed) or is not known.
   */
  span?: { top: number; bottom: number } | null;
  /** What the compiler says costs more than a layer's tier is meant to. Empty on a runtime that does not say. */
  warnings?: { layer: string | null; effect: string | null; line: number | null; message: string }[];
}

export interface Probe {
  contexts: number;
  canvases: ProbeCanvas[];
  /** Whether the probe can restore a context it lost (`restoreContext(id)`). */
  restore: boolean;
}

/** Reads the probe as plain data, or null when the page has no effects runtime. */
export const READ_PROBE = `(() => {
  const p = window.__POTTERY_EFFECTS__;
  if (!p || !Array.isArray(p.canvases)) return null;
  const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);
  // The container of a canvas: the one marked with its id, or, on a page with one canvas, the one container.
  const hosts = document.querySelectorAll('[data-slot="effect-canvas"][data-state], [data-effect-id]');
  const hostOf = (id) => document.querySelector('[data-effect-id="' + CSS.escape(id) + '"]') || (p.canvases.length === 1 && hosts.length === 1 ? hosts[0] : null);
  const spanOf = (el) => {
    const box = (n) => { const r = n.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY }; };
    let span = box(el);
    for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.position === "fixed") return null;
      if (n !== el && /auto|scroll/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) span = box(n);
      if (s.position === "sticky" && n.parentElement) {
        const b = box(n.parentElement);
        span = { top: Math.min(span.top, b.top), bottom: Math.max(span.bottom, b.bottom) };
      }
    }
    return span;
  };
  return {
    contexts: num(p.contexts) ?? 0,
    restore: typeof p.restoreContext === "function",
    canvases: p.canvases.map((c) => {
      const el = hostOf(String(c.id));
      const r = el ? el.getBoundingClientRect() : null;
      const e = c.error;
      return {
        id: String(c.id), state: String(c.state), tier: String(c.tier), passes: num(c.passes) ?? 0, cost: num(c.cost) ?? 0,
        renderScale: num(c.renderScale) ?? 1, pixels: num(c.pixels) ?? 0, contexts: num(c.contexts) ?? 0,
        compileMs: num(c.compileMs), frameMs: num(c.frameMs), idle: !!c.idle, pointer: c.pointer === true,
        ...(c.rendered === undefined ? {} : { rendered: c.rendered && [c.rendered.time, c.rendered.progress, c.rendered.count].every(Number.isFinite)
          ? { time: c.rendered.time, progress: c.rendered.progress, count: c.rendered.count, reduced: c.rendered.reduced === true } : null }),
        ...(c.throttle && [c.throttle.governor, c.throttle.budget].every(Number.isFinite)
          ? { throttle: { governor: c.throttle.governor, budget: c.throttle.budget } } : {}),
        ...(typeof c.edges === "boolean" ? { edges: c.edges } : {}),
        timing: c.timing && [c.timing.frame, c.timing.baseline, c.timing.sync].every((x) => Array.isArray(x) && x.length && x.every((n) => typeof n === "number" && isFinite(n))) ? { frame: [...c.timing.frame], baseline: [...c.timing.baseline], sync: [...c.timing.sync] } : null,
        layers: Array.isArray(c.layers) ? c.layers.map((l) => ({ id: String(l.id), effect: String(l.effect), tier: String(l.tier), budget: String(l.budget ?? l.tier), visible: l.visible !== false })) : [],
        reason: typeof c.reason === "string" ? c.reason : null,
        error: e ? { layer: e.layer ?? null, effect: e.effect ?? null, line: num(e.line), column: num(e.column), message: String(e.message ?? e) } : null,
        rect: r ? { x: r.left, y: r.top, width: r.width, height: r.height } : null,
        top: r ? r.top + scrollY : null,
        span: el ? spanOf(el) : null,
        warnings: Array.isArray(c.warnings) ? c.warnings.map((w) => ({ layer: w.layer ?? null, effect: w.effect ?? null, line: num(w.line), message: String(w.message ?? w) })) : [],
      };
    }),
  };
})()`;

/**
 * Records every state an effect container goes through (`data-state` on an element with `data-tier` or
 * `data-effect-id`), from before the page's first script, so verify can tell whether the poster showed
 * before a slow compile finished.
 */
export const WATCH_STATES = `(() => {
  const log = (window.__POTTERY_FX_STATES__ = []);
  const isFx = (el) => el.nodeType === 1 && el.hasAttribute("data-state") && (el.hasAttribute("data-tier") || el.hasAttribute("data-effect-id"));
  const note = (el) => log.push({ id: el.getAttribute("data-effect-id"), state: el.getAttribute("data-state"), t: performance.now() });
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "attributes") { if (isFx(r.target)) note(r.target); continue; }
      for (const n of r.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (isFx(n)) note(n);
        for (const el of n.querySelectorAll("[data-state]")) if (isFx(el)) note(el);
      }
    }
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-state"] });
})();`;

/** Every canvas has rendered its still (or shows its poster): the frame verify should look at. */
const STILLS_DONE = `(() => { const p = window.__POTTERY_EFFECTS__; return !p || !Array.isArray(p.canvases) || p.canvases.every((c) => ["still", "poster", "unavailable"].includes(c.state)); })()`;
/** Every still has been timed too: the runtime times it with the first frame that has a size. */
const STILLS_TIMED = `(() => { const p = window.__POTTERY_EFFECTS__; return !p || !Array.isArray(p.canvases) || p.canvases.every((c) => c.state !== "still" || c.frameMs !== null); })()`;

/** Waits in the page until canvas `id` is in one of `states` (or the time runs out) and returns its state. */
function waitForState([id, states, timeout]: [string, string[], number]): Promise<string | null> {
  return new Promise((resolve) => {
    const end = performance.now() + timeout;
    const tick = () => {
      const probe = (window as unknown as { __POTTERY_EFFECTS__?: { canvases: { id: string; state: string }[] } }).__POTTERY_EFFECTS__;
      const state = probe?.canvases.find((c) => String(c.id) === id)?.state ?? null;
      if ((state !== null && states.includes(state)) || performance.now() > end) resolve(state);
      else setTimeout(tick, 25);
    };
    tick();
  });
}

/** Require both an idle clock and a stable submission count. Old probes expose only the clock. */
function waitForIdle([ids, timeout]: [string[], number]): Promise<string[]> {
  return new Promise((resolve) => {
    if (!ids.length) return resolve([]);
    const end = performance.now() + timeout;
    const samples = new Map<string, { count: number; since: number }>();
    const tick = () => {
      const probe = (window as unknown as { __POTTERY_EFFECTS__?: { canvases: Pick<ProbeCanvas, "id" | "idle" | "rendered">[] } }).__POTTERY_EFFECTS__;
      const now = performance.now();
      const busy = ids.filter((id) => {
        const c = probe?.canvases.find((c) => String(c.id) === id);
        if (!c?.idle) {
          samples.delete(id);
          return true;
        }
        if (!c.rendered) return false;
        const last = samples.get(id);
        if (last?.count !== c.rendered.count) {
          samples.set(id, { count: c.rendered.count, since: now });
          return true;
        }
        return now - last.since < 120;
      });
      if (!busy.length || now > end) resolve(busy);
      else setTimeout(tick, 25);
    };
    tick();
  });
}

const frames = (n: number) => `new Promise((r) => { const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : r()); step(${n}); })`;

// ---------------------------------------------------------------------------------------------------
// Checks on the probe alone

/** Budgets from the README: contexts, passes per canvas, pixels per page (and what canvases with edges may add on a high-density screen), cost on screen together and in one canvas, T3 per page, T2 per viewport. */
export const BUDGET = { contexts: 2, passes: 3, pixelsFine: 2_400_000, pixelsCoarse: 1_200_000, pixelsDetail: 3840 * 2160, detailSide: 4096, cost: 8, canvasCost: 6, t3: 1 };

/** Where a canvas can be on screen; null: at any scroll position. A canvas with no height is never on screen (undefined). */
function spanOf(c: ProbeCanvas): { top: number; bottom: number } | null | undefined {
  if (c.rect && c.rect.height <= 0) return undefined;
  if (c.span !== undefined) return c.span;
  return c.rect && c.top !== null ? { top: c.top, bottom: c.top + c.rect.height } : null;
}

/** The canvases that cost the most at one scroll position. Canvases off screen are stopped and cost nothing. */
export function costliestTogether(canvases: ProbeCanvas[], viewportHeight: number): { cost: number; ids: string[] } {
  const seen = canvases.map((c) => ({ c, span: spanOf(c) })).filter((x) => x.span !== undefined);
  const sum = (list: typeof seen) => ({ cost: list.reduce((n, x) => n + x.c.cost, 0), ids: list.map((x) => x.c.id) });
  let worst = sum(seen.filter((x) => x.span === null));
  // The set on screen is largest just before its topmost canvas leaves: try the bottom of each.
  for (const { span: edge } of seen) {
    if (!edge) continue;
    const here = sum(seen.filter(({ span }) => !span || (span.bottom >= edge.bottom && span.top < edge.bottom + viewportHeight)));
    if (here.cost > worst.cost) worst = here;
  }
  return worst;
}

/** Whether a canvas takes the viewport's one T2 place: by its layers' budget tiers, as `budgetWhen` lowers them, or its own tier when it lists none. */
const holdsT2 = (c: Pick<ProbeCanvas, "tier" | "layers">) => {
  const drawn = c.layers.filter((l) => l.visible);
  return drawn.length ? drawn.some((l) => l.budget === "T2") : c.tier === "T2";
};

export function budgetFindings(probe: Probe, { coarse, viewportHeight, deviceScale = 1 }: { coarse: boolean; viewportHeight: number; deviceScale?: number },
  settings: import("@ptry/core").EffectBudget = {}, severity: "warn" | "error" | "off" = "warn"): VerifyFinding[] {
  if (severity === "off") return [];
  const limits = { ...BUDGET, ...settings };
  const m = t().verify;
  const out: VerifyFinding[] = [];
  const add = (message: string, nodes?: string[]) => out.push({ kind: "effect-budget", severity, message, ...(nodes?.length ? { nodes } : {}) });
  if (probe.contexts > limits.contexts) add(m.budgetContexts(probe.contexts, limits.contexts));
  for (const c of probe.canvases) if (c.passes > limits.passes) add(m.budgetPasses(c.id, c.passes, limits.passes), [c.id]);
  const pixels = probe.canvases.reduce((sum, c) => sum + c.pixels, 0);
  const pixelBudget = coarse ? limits.pixelsCoarse : limits.pixelsFine + (deviceScale > 1 ? limits.pixelsDetail : 0);
  if (pixels > pixelBudget) add(m.budgetPixels(pixels, pixelBudget));
  for (const c of probe.canvases) if (c.cost > limits.canvasCost) add(m.budgetCanvasCost(c.id, c.cost, limits.canvasCost), [c.id]);
  const together = costliestTogether(probe.canvases, viewportHeight);
  if (together.ids.length > 1 && together.cost > limits.cost) add(m.budgetCost(together.cost, limits.cost), together.ids);
  if (settings.tierLimits === false) return out;
  const t3 = probe.canvases.filter((c) => c.tier === "T3");
  if (t3.length > limits.t3) add(m.budgetT3(t3.length), t3.map((c) => c.id));
  // Two T2 canvases closer than a viewport's height can be on screen together. One whose place is not known is not judged.
  const t2 = probe.canvases.filter((c) => holdsT2(c) && c.top !== null && c.rect && c.rect.height > 0).sort((a, b) => a.top! - b.top!);
  pairs: for (let i = 1; i < t2.length; i++) {
    for (let j = i - 1; j >= 0; j--) {
      const [a, b] = [spanOf(t2[j]), spanOf(t2[i])];
      if (a && b && Math.max(a.top, b.top) >= Math.min(a.bottom, b.bottom) + viewportHeight) continue;
      add(m.budgetT2(t2[j].id, t2[i].id), [t2[j].id, t2[i].id]);
      break pairs;
    }
  }
  return out;
}

/** A canvas this close to the resolution it asked for looks the same. */
const SHARP = 0.99;

/**
 * Canvases with edges that the pixel budget keeps below a high-density screen's resolution, so their letters, dots
 * or lines are soft next to the page's text. What the governor takes on a slow GPU is not counted: that is one device's.
 */
export function softEdgeFindings(probe: Probe, deviceScale: number): VerifyFinding[] {
  if (deviceScale <= 1) return [];
  const m = t().verify;
  return probe.canvases
    .filter((c) => c.edges && c.pixels > 0 && c.throttle && c.throttle.budget < SHARP)
    .map((c) => ({ kind: "effect-budget", severity: "warn", message: m.softEdges(c.id, Math.round(c.throttle!.budget * 100), deviceScale, BUDGET.pixelsDetail, BUDGET.detailSide), nodes: [c.id] }));
}

/** Console errors from the effects runtime: an EffectCompileError, or a line it prefixes with `[effects]`. */
export const isEffectsError = (text: string) => /EffectCompileError|^\[effects\]/.test(text);

/** Canvases left `unavailable` by a failed compile, with the author's line when the runtime gives it. */
export function compileFindings(probe: Probe): VerifyFinding[] {
  const m = t().verify;
  const out: VerifyFinding[] = [];
  for (const c of probe.canvases) {
    if (c.state !== "unavailable" || (c.reason !== "compile" && !c.error)) continue;
    const e = c.error;
    const where = e ? [e.effect, e.layer].filter(Boolean).join(" / ") + (e.line !== null ? `:${e.line}${e.column !== null ? `:${e.column}` : ""}` : "") : "";
    out.push({ kind: "effect-compile", severity: "error", message: m.compileFailed(c.id, where, e?.message ?? ""), nodes: [c.id] });
  }
  return out;
}

/** A first compile longer than this must not leave the canvas empty: the poster shows until it is done. */
export const COMPILE_MS = 200;

export function compileTimeFindings(probe: Probe, states: { id: string | null; state: string }[]): VerifyFinding[] {
  const m = t().verify;
  const out: VerifyFinding[] = [];
  for (const c of probe.canvases) {
    if (c.compileMs === null || c.compileMs <= COMPILE_MS) continue;
    // Unmarked containers record no id; with one canvas on the page, its states are those.
    const own = states.filter((s) => s.id === c.id);
    const seen = (own.length || probe.canvases.length > 1 ? own : states.filter((s) => s.id === null)).map((s) => s.state);
    // Nothing recorded (no data-effect-id on the container): only the time can be reported.
    const posterFirst = seen.length ? ["poster", "compiling"].includes(seen[0]) : null;
    if (posterFirst) continue;
    out.push({ kind: "effect-compile-time", severity: "warn", message: posterFirst === null ? m.compileSlowUnknown(c.id, Math.round(c.compileMs)) : m.compileSlow(c.id, Math.round(c.compileMs), seen[0]), nodes: [c.id] });
  }
  return out;
}

/**
 * The tiers' ceilings, as multiples of the baseline pass: a flat gradient with one sin that the runtime
 * compiles like any layer, so it carries the same tail (the uniform block, sRGB, premultiplied alpha, the
 * dither), drawn on the same canvas in turn with the frame (README, Budgets). On SwiftShader at 1280×720.
 * They stand in for the budgets in real time, 3.2 ms for T1 and 6.4 ms for a canvas on a weak integrated GPU,
 * which a CPU renderer cannot measure: it overprices texture reads and underprices long loops, by up to eight
 * times against each other. 12 sits between the costliest T1 effect within 3.2 ms (9.3×) and the cheapest shader
 * over it (13.3×); 48 between the costliest stack within 6.4 ms (30.6×) and a raymarch far over it (79.5×). What a
 * loop hides from it the compiler's warnings catch (`compileWarningFindings`). Measured 2026-12-23 with scripts/effects-gpu-cost.mjs;
 * they were 8 and 32 before that, set on SwiftShader alone.
 */
export const TIER_RATIO = { T1: 12, T2: 48 } as const;
export const tierOf = (ratio: number): Tier => (ratio <= TIER_RATIO.T1 ? "T1" : ratio <= TIER_RATIO.T2 ? "T2" : "T3");
/** What a canvas may cost at most, whatever is stacked in it: T2's ceiling. */
export const CANVAS_CEILING = TIER_RATIO.T2;
/** Up to this much over its ceiling a canvas is at the edge, not over it: said, not warned about. */
export const EDGE = 1.25;
/** A frame under this share of the baseline pass was not a draw: the baseline is the least a pass can cost. */
const NOT_A_DRAW = 0.25;

const RANK: Record<string, number> = { T0: 0, T1: 1, T2: 2, T3: 3 };
const FULL_HD_ISH = 1280 * 720;

/** One still's page: its canvases as the probe reports them, each with the runtime's timing of it. */
export interface StillSample {
  canvases: ProbeCanvas[];
}

/** Where a canvas's cost stands against its ceiling. */
export type Band = "within" | "edge" | "over";

export interface TierMeasure {
  id: string;
  declared: string;
  /** The median frame as it would be on a 1280×720 canvas, read back, in ms. Null when no still was timed. */
  ms: number | null;
  /** The median baseline pass on the same terms. */
  baselineMs: number | null;
  /** The median of the frames over the baselines timed beside them, pair by pair. */
  ratio: number | null;
  /** The quartiles of those ratios. */
  q1: number | null;
  q3: number | null;
  pairs: number;
  /** What the canvas's layers allow (`ceilingOf`); null when nothing bounds it (a T3 layer). */
  ceiling: number | null;
  band: Band | null;
  /** The tier the canvas runs in, as far as a measurement can say (`measuredTier`). */
  measured: Tier | null;
  /** Its frames took less than any draw can: the runtime did not time a draw. */
  untimed: boolean;
  /** Declared T0, yet the live canvas keeps a frame loop. */
  restless: boolean;
}

const quantile = (sorted: number[], share: number) => {
  const at = (sorted.length - 1) * share;
  const low = Math.floor(at);
  return sorted[low] + (sorted[Math.min(sorted.length - 1, low + 1)] - sorted[low]) * (at - low);
};
const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * What a canvas's layers allow it to cost: the sum of the ceilings of the budget tiers of the layers it
 * draws (T0 and T1 12×, T2 48×; `budget` is lower than `tier` for a configuration in the effect's
 * `budgetWhen`), less one baseline for every layer folded into a pass with another (each ceiling includes
 * the tail, and a pass pays it once), and never more than `CANVAS_CEILING`. A T3 layer is not bounded. A
 * runtime that does not list its layers is held to the canvas's own tier.
 */
export function ceilingOf(canvas: Pick<ProbeCanvas, "tier" | "passes" | "layers">): number | null {
  const of = (tier: string) => (tier === "T2" ? TIER_RATIO.T2 : TIER_RATIO.T1);
  const drawn = canvas.layers.filter((l) => l.visible);
  if (!drawn.length) return canvas.tier === "T3" ? null : of(canvas.tier);
  if (drawn.some((l) => l.budget === "T3")) return null;
  const folded = Math.max(0, drawn.length - Math.max(1, canvas.passes));
  return Math.min(CANVAS_CEILING, drawn.reduce((sum, l) => sum + of(l.budget), 0) - folded);
}

/** Within the ceiling; at the edge up to a quarter over it; over beyond that, or when even the lower quartile is over. */
export function bandOf(ratio: number, q1: number, ceiling: number | null): Band {
  if (ceiling === null || ratio <= ceiling) return "within";
  return ratio > ceiling * EDGE || q1 > ceiling ? "over" : "edge";
}

/**
 * The tier a measurement supports. A canvas within its ceiling, or at its edge, runs in the tier it declares:
 * a T2 canvas is timed with its field at half resolution, so a low ratio does not say it would fit T1. Over
 * the ceiling it is the tier its cost falls in, never below the declared one. T0 is not a cost at all: it
 * means drawn once, so a T0 canvas is T0 while it keeps no frame loop, whatever its one frame costs.
 */
export function measuredTier(declared: string, ratio: number, band: Band, restless: boolean): Tier {
  const byCost = tierOf(ratio);
  if (declared === "T0") return restless ? byCost : "T0";
  if (band !== "over") return (RANK[declared] !== undefined ? declared : byCost) as Tier;
  return (RANK[declared] ?? 0) > RANK[byCost] ? (declared as Tier) : byCost;
}

/**
 * Each canvas over its stills. The runtime times a still's frame in turn with the baseline pass and with that
 * pass over one pixel (`timing`), so every frame has a baseline taken next to it under the same load. Each of
 * the pair is put on the terms the ceilings are in, a 1280×720 canvas read back once a frame: the drawing
 * scales with the pixels, the read-back does not. The canvas's ratio is the median of those pairs over all
 * its stills, with their quartiles. `restless` names the T0 canvases that keep drawing on the live page.
 */
export function measureTiers(samples: StillSample[], restless: string[] = []): TierMeasure[] {
  const by = new Map<string, { canvas: ProbeCanvas; frames: number[]; bases: number[]; ratios: number[] }>();
  for (const { canvases } of samples) {
    for (const c of canvases) {
      const timing = c.timing;
      if (!timing || c.pixels <= 0) continue;
      const entry = by.get(c.id) ?? { canvas: c, frames: [], bases: [], ratios: [] };
      by.set(c.id, entry);
      const scale = FULL_HD_ISH / c.pixels;
      for (let i = 0; i < Math.min(timing.frame.length, timing.baseline.length, timing.sync.length); i++) {
        const sync = Math.min(timing.sync[i], timing.baseline[i], timing.frame[i]);
        const frame = (timing.frame[i] - sync) * scale + sync;
        const base = (timing.baseline[i] - sync) * scale + sync;
        if (!(base > 0)) continue;
        entry.frames.push(frame);
        entry.bases.push(base);
        entry.ratios.push(frame / base);
      }
    }
  }
  return [...by].map(([id, { canvas, frames, bases, ratios }]) => {
    const declared = canvas.tier;
    const moves = declared === "T0" && restless.includes(id);
    const sorted = [...ratios].sort((a, b) => a - b);
    const ratio = sorted.length ? quantile(sorted, 0.5) : null;
    if (ratio === null || ratio < NOT_A_DRAW) return { id, declared, ms: null, baselineMs: null, ratio: null, q1: null, q3: null, pairs: 0, ceiling: null, band: null, measured: null, untimed: ratio !== null, restless: moves };
    const q1 = quantile(sorted, 0.25);
    const ceiling = ceilingOf(canvas);
    const band = bandOf(ratio, q1, ceiling);
    return {
      id,
      declared,
      ms: round1(quantile([...frames].sort((a, b) => a - b), 0.5)),
      baselineMs: Math.round(quantile([...bases].sort((a, b) => a - b), 0.5) * 100) / 100,
      ratio: round1(ratio),
      q1: round1(q1),
      q3: round1(quantile(sorted, 0.75)),
      pairs: sorted.length,
      ceiling,
      band,
      measured: measuredTier(declared, ratio, band, moves),
      untimed: false,
      restless: moves,
    };
  });
}

/**
 * A warning for a canvas over its ceiling (not for one at the edge: the same canvas must not pass one run and
 * warn the next), for a T0 canvas that keeps drawing, and for one whose stills were not timed.
 */
export function tierFindings(measures: TierMeasure[]): VerifyFinding[] {
  const m = t().verify;
  const out: VerifyFinding[] = [];
  const add = (id: string, message: string) => out.push({ kind: "effect-tier", severity: "warn", message, nodes: [id] });
  for (const x of measures) {
    if (x.ratio === null || x.measured === null || x.ms === null) {
      if (x.untimed) add(x.id, m.tierUntimed(x.id));
    } else if (x.restless) add(x.id, m.tierMoves(x.id, x.measured, x.ratio));
    else if (x.declared !== "T0" && x.band === "over" && x.ceiling !== null) add(x.id, m.tierOver(x.id, x.ratio, x.q1!, x.q3!, x.ceiling, x.ms));
  }
  return out;
}

/** Layers built to cost more than their tier is meant to, as the compiler sees them: a long loop, a warp at full resolution. */
export function compileWarningFindings(probe: Probe): VerifyFinding[] {
  const m = t().verify;
  return probe.canvases.flatMap((c) =>
    (c.warnings ?? []).map((w): VerifyFinding => ({
      kind: "effect-tier",
      severity: "warn",
      message: m.effectCostly(c.id, [w.effect, w.layer].filter(Boolean).join(" / ") + (w.line ? `:${w.line}` : ""), w.message),
      nodes: [c.id],
    })),
  );
}

/** The T0 canvases that still keep a frame loop on a live page: T0 means drawn once. Waits as the idle checks do. */
export async function restlessCanvases(page: Pick<PwPage, "evaluate">, probe: Probe): Promise<string[]> {
  const once = probe.canvases.filter((c) => c.tier === "T0" && (c.state === "live" || c.state === "paused")).map((c) => c.id);
  return once.length ? page.evaluate(waitForIdle, [once, 1500] as [string[], number]) : [];
}

/** Separate unapproved active requests from passive assets used by the preview. */
export function thirdPartyFindings(requests: (string | { url: string; type?: string })[], origin: string, allowed: string[] = []): VerifyFinding[] {
  const external = new Map<string, "error" | "warn">();
  for (const request of requests) {
    const { url, type } = typeof request === "string" ? { url: request, type: undefined } : request;
    if (!/^(https?|wss?):/.test(url)) continue;
    const target = new URL(url);
    const resourceOrigin = target.origin.replace(/^ws/, "http");
    if (resourceOrigin === origin || allowed.includes(resourceOrigin)) continue;
    // Passive media and fonts can be a deliberate design choice. Never log query strings.
    const path = target.origin + target.pathname;
    if (external.get(path) !== "error") external.set(path, ["image", "media", "font"].includes(type ?? "") ? "warn" : "error");
  }
  const result: VerifyFinding[] = [];
  for (const severity of ["error", "warn"] as const) {
    const urls = [...external].filter(([, level]) => level === severity).map(([path]) => path);
    if (urls.length) result.push({ kind: "no-third-party", severity, message: t().verify.thirdParty(urls.length), nodes: urls.slice(0, 5).map(u => u.slice(0, 120)) });
  }
  return result;
}

// ---------------------------------------------------------------------------------------------------
// Checks that drive the page

type FxPage = Pick<PwPage, "evaluate" | "screenshot">;

/** How long a canvas may keep drawing after the pointer has stopped: its smoothing and a trail's fade, with room. */
export const POINTER_REST_MS = 4_000;

/**
 * A canvas that sleeps at rest must sleep again once the pointer has stopped: the real mouse is moved across
 * each such canvas that reads the pointer, then left where it is. A canvas that draws all the time anyway
 * (a time binding) is not judged, nor is anything under touch input, where there is no pointer to follow.
 */
export async function pointerIdleFindings(page: FxPage & Pick<PwPage, "mouse">, probe: Probe): Promise<VerifyFinding[]> {
  const asleep = probe.canvases.filter((c) => c.pointer && c.idle && (c.state === "live" || c.state === "paused") && c.rect && c.rect.width > 4 && c.rect.height > 4);
  if (!asleep.length) return [];
  for (const c of asleep) {
    const r = c.rect!;
    await page.mouse.move(r.x + r.width * 0.25, r.y + r.height * 0.5);
    await page.mouse.move(r.x + r.width * 0.75, r.y + r.height * 0.35, { steps: 12 });
  }
  await page.evaluate(frames(2));
  const busy = await page.evaluate(waitForIdle, [asleep.map((c) => c.id), POINTER_REST_MS] as [string[], number]);
  await page.mouse.move(-1, -1);
  await page.evaluate(frames(2));
  return busy.length ? [{ kind: "effect-idle", severity: "warn", message: t().verify.idlePointer(busy.join(", "), POINTER_REST_MS / 1000), nodes: busy }] : [];
}

export const readProbe = (page: Pick<PwPage, "evaluate">) => page.evaluate<Probe | null>(READ_PROBE);

const blankIn = async (page: FxPage, rect: ProbeCanvas["rect"]): Promise<boolean | null> => {
  if (!rect || rect.width < 1 || rect.height < 1) return null;
  return isBlank(pixelsIn(decodePng(await page.screenshot({})), rect));
};

/** Under reduced motion (the media query or the attribute) every canvas settles on its still and stops. */
export async function reducedIdleFindings(page: FxPage, probe: Probe): Promise<VerifyFinding[]> {
  const busy = await page.evaluate(waitForIdle, [probe.canvases.map((c) => c.id), 1500] as [string[], number]);
  return busy.length ? [{ kind: "effect-idle", severity: "error", message: t().verify.idleReduced(busy.join(", ")), nodes: busy }] : [];
}

/**
 * How long a pause control may take to be hit. A real click takes about 13 frames (steady position, hit test,
 * move, press), and a scene on the CPU renderer may draw only one or two a second: slow is not broken.
 */
async function controlTimeout(page: FxPage): Promise<number> {
  const start = performance.now();
  await page.evaluate(frames(2));
  // Other scenes can start drawing after this sample. A fast pair of frames
  // must still leave room for input dispatch under concurrent software rendering.
  return Math.min(30_000, Math.max(6_000, (performance.now() - start) * 8));
}

/** Exercise real hit testing. Calling element.click() also succeeds through a covering overlay. */
export async function pausedIdleFindings(page: FxPage & Pick<PwPage, "locator">, probe: Probe, touch = false): Promise<VerifyFinding[]> {
  const targets = await page.evaluate<{ ids: string[]; x: number; y: number }>(`(() => {
    const controls = [...document.querySelectorAll('[aria-pressed="false"]')].filter((el) =>
      el.getClientRects().length && getComputedStyle(el).visibility === "visible" &&
      (el.hasAttribute("data-pottery-pause") || el.getAttribute("data-slot") === "pause-toggle" ||
        /^(pause animation|애니메이션 일시정지)$/i.test((el.getAttribute("aria-label") || el.textContent || "").trim())));
    return { ids: controls.map((el, i) => {
      el.setAttribute("data-pottery-check-pause", i);
      return el.closest("[data-effect-id]")?.dataset.effectId || el.getAttribute("aria-label") || "#" + i;
    }), x: scrollX, y: scrollY };
  })()`);
  if (!targets.ids.length) return [];
  const findings: VerifyFinding[] = [];
  const pressed: number[] = [];
  const press = async (i: number, pause: boolean) => {
    const selector = `[data-pottery-check-pause="${i}"]`;
    const control = page.locator(selector);
    const timeout = await controlTimeout(page);
    try {
      try {
        if (touch) await control.tap({ timeout });
        else await control.click({ timeout });
      } catch (error) {
        // A timeout can arrive after the browser received the real click.
        // Check its result once. Retrying could undo the action.
        if (!(error instanceof Error && error.name === "TimeoutError")) throw error;
      }
      await page.evaluate(frames(2));
      if (await page.evaluate((sel) => document.querySelector(sel)?.getAttribute("aria-pressed"), selector) === String(pause)) return true;
    } catch {
      // A covered or detached control is itself a failure. Always restore the other controls below.
    }
    const id = targets.ids[i];
    findings.push({ kind: "effect-control", severity: "error", message: t().verify.pauseControl(id, pause), nodes: [id] });
    return false;
  };
  try {
    for (let i = 0; i < targets.ids.length; i++) {
      if (await press(i, true)) pressed.push(i);
    }
    if (pressed.length === targets.ids.length) {
      const busy = await page.evaluate(waitForIdle, [probe.canvases.map((c) => c.id), 1500] as [string[], number]);
      if (busy.length) findings.push({ kind: "effect-idle", severity: "error", message: t().verify.idlePaused(busy.join(", ")), nodes: busy });
    }
  } finally {
    for (const i of pressed.reverse()) await press(i, false);
    await page.evaluate(({ x, y }) => {
      for (const el of document.querySelectorAll("[data-pottery-check-pause]")) el.removeAttribute("data-pottery-check-pause");
      window.scrollTo({ left: x, top: y, behavior: "instant" });
    }, targets);
    await page.evaluate(frames(2));
  }
  return findings;
}

/**
 * A canvas moved off screen stops its frame loop. The story is pushed below the fold by a spacer (so a
 * story one screen tall can be checked too), then put back. A fixed canvas stays on screen and is skipped.
 */
export async function offscreenIdleFindings(page: FxPage): Promise<VerifyFinding[]> {
  await page.evaluate(`(async () => {
    const spacer = document.createElement("div");
    spacer.setAttribute("data-pottery-spacer", "");
    spacer.style.height = "300vh";
    document.body.prepend(spacer);
    scrollTo({ top: 0, behavior: "instant" });
    await ${frames(4)};
  })()`);
  try {
    const probe = await readProbe(page);
    const height = await page.evaluate<number>("innerHeight");
    const off = (probe?.canvases ?? []).filter((c) => c.rect && (c.rect.y >= height || c.rect.y + c.rect.height <= 0));
    const busy = off.length ? await page.evaluate(waitForIdle, [off.map((c) => c.id), 1500] as [string[], number]) : [];
    return busy.length ? [{ kind: "effect-idle", severity: "error", message: t().verify.idleOffscreen(busy.join(", ")), nodes: busy }] : [];
  } finally {
    await page.evaluate(`(async () => { document.querySelector("[data-pottery-spacer]")?.remove(); scrollTo({ top: 0, behavior: "instant" }); await ${frames(4)}; })()`);
  }
}

type FxWindow = {
  __POTTERY_EFFECTS__?: { canvases: { id: string; state: string }[]; loseContext(id: string): void; restoreContext?(id: string): void };
  __POTTERY_FX_STATES__?: { id: string | null; state: string }[];
  __POTTERY_HELD__?: Record<string, { gl: WebGL2RenderingContext; ext: WEBGL_lose_context }>;
};

/**
 * Takes canvas `id`'s context away. `held`: through the canvas's own WEBGL_lose_context, so it stays lost
 * until `giveContextBack`, as after a driver reset that has not recovered: the poster can be looked at for
 * as long as it takes. `timed`: the canvas could not be reached, so through the probe, whose runtime
 * restores the context 500 ms later. Returns where the page's state log stood. Runs in the page.
 */
function takeContext(id: string): { how: "held" | "timed"; from: number } {
  const w = window as unknown as FxWindow;
  const from = (w.__POTTERY_FX_STATES__ ?? []).length;
  const hosts = document.querySelectorAll('[data-effect-id], [data-slot="effect-canvas"][data-state]');
  const host = document.querySelector(`[data-effect-id="${CSS.escape(id)}"]`) ?? (w.__POTTERY_EFFECTS__!.canvases.length === 1 && hosts.length === 1 ? hosts[0] : null);
  const canvas = host?.querySelector("canvas");
  // Asking a canvas for the kind of context it already has returns that context (one handed to a worker throws).
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas?.getContext("webgl2") ?? null;
  } catch {
    gl = null;
  }
  const ext = gl && !gl.isContextLost() ? gl.getExtension("WEBGL_lose_context") : null;
  if (!gl || !ext) {
    w.__POTTERY_EFFECTS__!.loseContext(id);
    return { how: "timed", from };
  }
  (w.__POTTERY_HELD__ ??= {})[id] = { gl, ext };
  ext.loseContext();
  return { how: "held", from };
}

/** Gives back a context `takeContext` holds, or asks the probe to restore one it lost. Runs in the page. */
function giveContextBack(id: string): void {
  const w = window as unknown as FxWindow;
  const held = w.__POTTERY_HELD__?.[id];
  if (held) {
    delete w.__POTTERY_HELD__![id];
    if (held.gl.isContextLost()) held.ext.restoreContext();
  } else w.__POTTERY_EFFECTS__?.restoreContext?.(id);
}

/**
 * Waits until canvas `id` is on its poster, or was since the state log stood at `from` (a context the
 * runtime restores by itself may be back before anyone looks). Returns the state now and whether the
 * poster was seen. Runs in the page.
 */
function waitForPoster([id, from, timeout]: [string, number, number]): Promise<{ state: string | null; seen: boolean }> {
  const w = window as unknown as FxWindow;
  return new Promise((resolve) => {
    const end = performance.now() + timeout;
    const tick = () => {
      const canvases = w.__POTTERY_EFFECTS__?.canvases ?? [];
      const state = canvases.find((c) => String(c.id) === id)?.state ?? null;
      const since = (w.__POTTERY_FX_STATES__ ?? []).slice(from);
      // An unmarked container logs no id; with one canvas on the page its states are those.
      const seen = state === "poster" || since.some((s) => s.state === "poster" && (s.id === id || (s.id === null && canvases.length === 1)));
      if (seen || performance.now() > end) resolve({ state, seen });
      else setTimeout(tick, 25);
    };
    tick();
  });
}

/**
 * Whether canvas `id`'s element paints something other than its canvas over most of its box: a background
 * color or image, or a loaded image. A poster of one flat color is a poster; an element that paints nothing
 * is not. Runs in the page.
 */
function paintsPoster(id: string): boolean {
  const hosts = document.querySelectorAll('[data-effect-id], [data-slot="effect-canvas"][data-state]');
  const host = document.querySelector(`[data-effect-id="${CSS.escape(id)}"]`) ?? (hosts.length === 1 ? hosts[0] : null);
  if (!host) return false;
  const box = host.getBoundingClientRect();
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const alpha = (color: string) => {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = "#0000";
    probe.fillStyle = color;
    probe.fillRect(0, 0, 1, 1);
    return probe.getImageData(0, 0, 1, 1).data[3];
  };
  for (const el of [host, ...host.querySelectorAll("*")]) {
    if (el.tagName === "CANVAS" || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const r = el.getBoundingClientRect();
    if (r.width * r.height < box.width * box.height * 0.5) continue;
    if (el instanceof HTMLImageElement) {
      if (el.complete && el.naturalWidth > 0) return true;
      continue;
    }
    const style = getComputedStyle(el);
    if (style.backgroundImage !== "none" || alpha(style.backgroundColor) > 0) return true;
  }
  return false;
}

const stateOf = (page: FxPage, id: string) =>
  page.evaluate((canvas: string) => (window as unknown as FxWindow).__POTTERY_EFFECTS__?.canvases.find((c) => String(c.id) === canvas)?.state ?? null, id);

/** How long a lost context may take to show its poster, and a restored one to draw again. Neither is waited out when it happens. */
const LOSS_TIMEOUT = { poster: 5_000, restore: 10_000 };

/**
 * Each drawing canvas loses its context: the poster must show (state `poster`, and something painted
 * there), and once the context is back the canvas must draw again. The context is held lost until this
 * check gives it back, so nothing here depends on looking within the runtime's 500 ms restore. Run last.
 */
export async function contextLossFindings(page: FxPage, probe: Probe): Promise<VerifyFinding[]> {
  const m = t().verify;
  const out: VerifyFinding[] = [];
  const add = (message: string, id: string) => out.push({ kind: "context-loss", severity: "error", message, nodes: [id] });
  for (const c of probe.canvases.filter((x) => x.state === "live" || x.state === "still")) {
    const { how, from } = await page.evaluate(takeContext, c.id);
    const lost = await page.evaluate(waitForPoster, [c.id, from, LOSS_TIMEOUT.poster] as [string, number, number]);
    if (!lost.seen) {
      await page.evaluate(giveContextBack, c.id);
      add(m.lossNoPoster(c.id, lost.state ?? "—"), c.id);
      continue;
    }
    if (lost.state === "poster") {
      await page.evaluate(frames(2));
      // A flat area is still a poster when the element paints it (a token poster of one color).
      const blank = (await blankIn(page, c.rect)) && !(await page.evaluate(paintsPoster, c.id));
      // A context only the runtime can restore may have come back under the screenshot: then it showed the canvas.
      if (blank && (how === "held" || (await stateOf(page, c.id)) === "poster")) add(m.lossPosterBlank(c.id), c.id);
    }
    await page.evaluate(giveContextBack, c.id);
    const back = await page.evaluate(waitForState, [c.id, ["live", "still"], LOSS_TIMEOUT.restore] as [string, string[], number]);
    if (back !== "live" && back !== "still") {
      add(m.lossNoRestore(c.id, back ?? "—"), c.id);
      continue;
    }
    // The state changes before the first frame is on screen: look until it is, a few times at most.
    let blank: boolean | null = true;
    for (let look = 0; look < 5 && blank; look++) {
      await page.evaluate(frames(3));
      blank = await blankIn(page, c.rect);
    }
    if (blank) add(m.lossRestoredBlank(c.id), c.id);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------
// Filmstrip

/** README, Stills and verify: the conditions, times and scroll positions of the filmstrip. */
export const FILMSTRIP_CONDITIONS: Record<string, string> = { baseline: "default", "colorScheme:dark": "colorScheme:dark", "motion:reduce": "motion:reduce", "viewport:360 input:touch": "viewport:360 input:touch" };
export const FILMSTRIP_TIMES = [0, 1200, 4000];
export const FILMSTRIP_PROGRESS = [0, 0.25, 0.5, 0.75, 1];
/** The time the scroll positions are taken at. */
export const PROGRESS_TIME = 1200;
/** More stills for the tier measurement (README: ten stills, averaged), taken under the default condition only. */
export const MEASURE_TIMES = [400, 2400, 3200];
const TILE_WIDTH = 320;

/**
 * Where the pointer is put for a row's pointer tiles, in each canvas's uv with y up, as `Ctx.pointer` and
 * `__POTTERY_STILL__.pointer` have it: taken at `PROGRESS_TIME`, progress 0, the still the row already has
 * without a pointer.
 */
export const POINTER_TILES: [number, number][] = [
  [0.25, 0.5],
  [0.5, 0.5],
  [0.75, 0.65],
];
/** The stroke a pointer tile's pointer arrives by, for what keeps a path (a trail): from this far away, in this many points, this far apart in time. */
export const POINTER_STROKE = { from: [-0.2, -0.12] as [number, number], points: 12, stepMs: 16 };

/** A still asked for with the pointer somewhere (README, Stills and verify: `__POTTERY_STILL__.pointer`). */
export interface StillAt {
  time: number;
  progress: number;
  pointer?: [number, number];
}

export function pointerStills(): Required<StillAt>[] {
  return POINTER_TILES.map((pointer) => ({ time: PROGRESS_TIME, progress: 0, pointer }));
}

/** The straight stroke that ends at `to`, as the still's `pointer.path`. */
export function pointerStroke([u, v]: [number, number]): { path: [number, number][]; stepMs: number } {
  const n = POINTER_STROKE.points;
  const round = (x: number) => Math.round(x * 10_000) / 10_000;
  return { path: Array.from({ length: n }, (_, i) => [round(u + (POINTER_STROKE.from[0] * (n - 1 - i)) / (n - 1)), round(v + (POINTER_STROKE.from[1] * (n - 1 - i)) / (n - 1))] as [number, number]), stepMs: POINTER_STROKE.stepMs };
}

/** The stills of one condition's row: the times at progress 0, then the scroll positions after 0. */
export function filmstripStills(): { time: number; progress: number }[] {
  return [...FILMSTRIP_TIMES.map((time) => ({ time, progress: 0 })), ...FILMSTRIP_PROGRESS.filter((p) => p > 0).map((progress) => ({ time: PROGRESS_TIME, progress }))];
}

export interface FilmstripText {
  selector: string;
  contrast: number;
  min: number;
}

export type CanvasReading = Pick<ProbeCanvas, "id" | "state" | "tier" | "renderScale" | "reason" | "rendered" | "throttle">;

export function canvasReadings(canvases: ProbeCanvas[]): CanvasReading[] {
  return canvases.map(({ id, state, tier, renderScale, reason, rendered, throttle }) =>
    ({ id, state, tier, renderScale, reason, rendered, throttle }));
}

export interface FilmstripFrame {
  canvases?: CanvasReading[];
  condition: string;
  time: number;
  progress: number;
  file: string;
  passes: number | null;
  tier: string | null;
  renderScale: number | null;
  blank: boolean | null;
  text: FilmstripText[];
  /** Text the canvas draws in place of its transparent DOM copy (`data-effect-live`), measured from the still's pixels. */
  drawnText: DrawnTextMeasure[];
  /** On the `transition` row: how far into the view transition the tile is, 0–1. */
  transition?: number;
  /** Where the pointer was put for this still (the canvas's uv, y up), or null: a still has no pointer unless asked. */
  pointer: [number, number] | null;
  /** On a pointer tile: the share of the canvases' area that differs from the same still without the pointer. */
  changed?: number;
}

/**
 * What the default row measured, for the canvas that stands worst against its ceiling: its median frame and
 * the baseline pass's at 1280×720, each read back; the median of the frames over the baselines timed beside
 * them (`ratio`) with its quartiles and how many pairs that is; what its layers allow (`ceiling`) and where
 * it stands (`band`); the tier it declares and the one the measurement supports; the slowest first compile.
 */
export interface Measured {
  msPerFrame: number | null;
  baselineMs: number | null;
  ratio: number | null;
  q1: number | null;
  q3: number | null;
  pairs: number;
  ceiling: number | null;
  band: Band | null;
  declared: string | null;
  tier: Tier | null;
  compileMs: number | null;
}

export const NOT_MEASURED: Measured = { msPerFrame: null, baselineMs: null, ratio: null, q1: null, q3: null, pairs: 0, ceiling: null, band: null, declared: null, tier: null, compileMs: null };

/** The canvas a story is judged by (the highest share of its ceiling; one that was not timed comes last) and the slowest first compile. */
export function summarizeMeasures(measures: TierMeasure[], samples: StillSample[]): Measured {
  const share = (x: TierMeasure) => (x.ratio === null ? -1 : x.ratio / (x.ceiling ?? CANVAS_CEILING));
  const top = [...measures].sort((a, b) => share(b) - share(a))[0];
  const compiles = samples.flatMap((s) => s.canvases.map((c) => c.compileMs)).filter((ms): ms is number => ms !== null);
  return {
    msPerFrame: top?.ms ?? null,
    baselineMs: top?.baselineMs ?? null,
    ratio: top?.ratio ?? null,
    q1: top?.q1 ?? null,
    q3: top?.q3 ?? null,
    pairs: top?.pairs ?? 0,
    ceiling: top?.ceiling ?? null,
    band: top?.band ?? null,
    declared: top?.declared ?? null,
    tier: top?.measured ?? null,
    compileMs: compiles.length ? Math.round(Math.max(...compiles)) : null,
  };
}

export interface FilmstripJson {
  story: string;
  frames: FilmstripFrame[];
  measured: Measured;
}

/** One condition's row, as a run hands it to the report. */
export interface FilmstripRow {
  condition: string;
  tiles: Image[];
  frames: Omit<FilmstripFrame, "file">[];
  measured?: FilmstripJson["measured"];
}

/** Text drawn over a canvas, with what decides its contrast. Runs in the page. */
export const textOver = (selector: "canvas" | "[data-slot=effect-poster]") => `(() => {
  const vw = innerWidth, vh = innerHeight;
  const clip = (r) => { const x = Math.max(0, r.left), y = Math.max(0, r.top), x2 = Math.min(vw, r.right), y2 = Math.min(vh, r.bottom); return x2 > x && y2 > y ? { x, y, width: x2 - x, height: y2 - y } : null; };
  // What the boxes around it leave of an element: a scene cuts its canvas off below the stage, where no one sees it.
  const within = (el) => {
    const r = el.getBoundingClientRect();
    let left = r.left, top = r.top, right = r.right, bottom = r.bottom, position = getComputedStyle(el).position;
    for (let n = el.parentElement; n && n !== document.body && position !== "fixed"; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (position === "absolute" && s.position === "static" && s.transform === "none") continue;
      const b = n.getBoundingClientRect();
      if (s.overflowX !== "visible") { left = Math.max(left, b.left); right = Math.min(right, b.right); }
      if (s.overflowY !== "visible") { top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom); }
      position = s.position;
    }
    return { left, top, right, bottom };
  };
  const shown = [...document.querySelectorAll("${selector}")].filter((c) => c.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map((c) => c.closest("[data-effect-id]") || c);
  const boxes = shown.map((c) => c.getBoundingClientRect());
  // An effect whose element has no size draws nothing anywhere (a layout bug), unlike one scrolled out of view.
  const empty = boxes.filter((r) => r.width < 1 || r.height < 1).length;
  const seen = shown.map((c) => clip(within(c)));
  const areas = seen.filter(Boolean);
  // Blankness is judged where a fair part is in view. The last strip of an effect that fades out toward its edge is one color by design.
  const judged = seen.filter((a, i) => a && a.width * a.height >= 0.25 * Math.min(vw, boxes[i].width) * Math.min(vh, boxes[i].height));
  if (!areas.length) return { width: vw, areas, judged, empty, texts: [] };
  const meet = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (color) => { paint.clearRect(0, 0, 1, 1); paint.fillStyle = "#000"; paint.fillStyle = color; paint.fillRect(0, 0, 1, 1); const d = paint.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const describe = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.getAttribute("data-pottery-name") ? "[" + el.getAttribute("data-pottery-name") + "]" : "");
  const texts = [];
  for (const el of document.body.querySelectorAll("*")) {
    // A copy the canvas is drawing (data-effect-live) is transparent on purpose: its letters are measured in the canvas (LIVE_TEXT).
    if (el.closest("canvas, script, style, [data-pottery-error], [data-effect-live]")) continue;
    const nodes = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (!nodes.length || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = document.createRange();
    let box = null;
    for (const n of nodes) { range.selectNodeContents(n); for (const r of range.getClientRects()) { const c = clip(r); if (!c) continue; box = box ? { x: Math.min(box.x, c.x), y: Math.min(box.y, c.y), width: Math.max(box.x + box.width, c.x + c.width) - Math.min(box.x, c.x), height: Math.max(box.y + box.height, c.y + c.height) - Math.min(box.y, c.y) } : c; } }
    if (!box || !areas.some((a) => meet(a, box))) continue;
    const style = getComputedStyle(el);
    let opacity = 1;
    for (let n = el; n; n = n.parentElement) opacity *= +getComputedStyle(n).opacity;
    const color = rgba(style.color);
    color[3] *= opacity;
    const size = parseFloat(style.fontSize), weight = parseInt(style.fontWeight, 10) || 400;
    texts.push({ selector: describe(el), text: el.textContent.trim().slice(0, 40), rect: box, color, min: size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5 });
    if (texts.length === 40) break;
  }
  return { width: vw, areas, judged, empty, texts };
})()`;

/** Hides every glyph (not the boxes behind them), so a second screenshot shows what the text sits on. */
const HIDE_TEXT = `(() => { const s = document.createElement("style"); s.id = "pottery-hide-text"; s.textContent = "*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important; caret-color: transparent !important; transition: none !important; }"; document.head.append(s); })()`;
const SHOW_TEXT = `document.getElementById("pottery-hide-text")?.remove()`;

/** The no-GPU path has no canvas pixels. Check the DOM copy against the real
 * poster, including gradients and images that a CSS-only color check can miss.
 * No extra screenshot unless a visible text box actually overlaps a poster. */
export async function posterTextFindings(page: FxPage): Promise<VerifyFinding[]> {
  const over = await page.evaluate<Captured["over"]>(textOver("[data-slot=effect-poster]"));
  if (!over.texts.length) return [];
  await page.evaluate(HIDE_TEXT);
  try {
    await page.evaluate(frames(1));
    const under = decodePng(await page.screenshot({}));
    const k = under.width / Math.max(1, over.width);
    const m = t().verify;
    const findings: VerifyFinding[] = [];
    for (const { selector, rect: r, color, min } of over.texts) {
      const pixels = pixelsIn(under, { x: r.x * k, y: r.y * k, width: r.width * k, height: r.height * k });
      const contrast = textContrast(color, pixels);
      if (contrast !== null && contrast < min) findings.push({
        kind: "text-over-effect", severity: "error", rule: "poster-contrast", nodes: [selector],
        message: m.textOver(Math.floor(contrast * 100) / 100, min, m.noGpuPoster),
      });
    }
    return findings;
  } finally {
    await page.evaluate(SHOW_TEXT);
  }
}

/** Only the canvases, on the page's own background: what the effect itself draws, for the blank check. */
const ONLY_CANVAS = `(() => { const s = document.createElement("style"); s.id = "pottery-only-canvas"; s.textContent = "* { visibility: hidden !important; transition: none !important; } canvas { visibility: visible !important; }"; document.head.append(s); })()`;
const ALL_BACK = `document.getElementById("pottery-only-canvas")?.remove()`;

/** A source the canvas draws in place of its DOM copy, as the page marks it (`data-effect-live`). */
export interface LiveText {
  selector: string;
  /** The layer that reads it (`data-effect-anchor`). */
  anchor: string | null;
  source: "text" | "svg" | "img";
  kind: "text" | "graphic";
  large: boolean;
  /** 4.5:1; 3:1 for large text (WCAG 1.4.3) and for graphics (1.4.11). */
  needs: number;
  rect: { x: number; y: number; width: number; height: number };
}

/** The DOM copies a canvas is drawing, where they are on screen. Runs in the page. */
const LIVE_TEXT = `(() => {
  const vw = innerWidth, vh = innerHeight;
  const clip = (r) => { const x = Math.max(0, r.left), y = Math.max(0, r.top), x2 = Math.min(vw, r.right), y2 = Math.min(vh, r.bottom); return x2 > x && y2 > y ? { x, y, width: x2 - x, height: y2 - y } : null; };
  const describe = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.getAttribute("data-pottery-name") ? "[" + el.getAttribute("data-pottery-name") + "]" : "");
  const out = [];
  for (const el of document.querySelectorAll("[data-effect-live]")) {
    const tag = el.tagName.toLowerCase();
    const source = tag === "svg" ? "svg" : tag === "img" ? "img" : "text";
    let box = null;
    if (source !== "text") box = clip(el.getBoundingClientRect());
    else {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent.trim()) continue;
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) { const c = clip(r); if (!c) continue; box = box ? { x: Math.min(box.x, c.x), y: Math.min(box.y, c.y), width: Math.max(box.x + box.width, c.x + c.width) - Math.min(box.x, c.x), height: Math.max(box.y + box.height, c.y + c.height) - Math.min(box.y, c.y) } : c; }
      }
    }
    if (!box) continue;
    const style = getComputedStyle(el);
    const size = parseFloat(style.fontSize), weight = parseInt(style.fontWeight, 10) || 400;
    const large = source === "text" && (size >= 24 || (size >= 18.66 && weight >= 700));
    out.push({ selector: describe(el), anchor: el.getAttribute("data-effect-anchor"), source, kind: source === "text" ? "text" : "graphic", large, needs: source !== "text" || large ? 3 : 4.5, rect: box });
    if (out.length === 20) break;
  }
  return out;
})()`;

/**
 * Only the DOM copies the canvas is drawing, opaque and all black (or all white): the two screenshots differ
 * by exactly the letters' coverage, whatever is behind them.
 */
const glyphsOnly = (white: boolean) =>
  `(() => { const s = document.createElement("style"); s.id = "pottery-glyphs"; s.textContent = "* { visibility: hidden !important; transition: none !important; } [data-effect-live], [data-effect-live] * { visibility: visible !important; color: #000 !important; -webkit-text-fill-color: #000 !important; text-shadow: none !important; } [data-effect-live] { opacity: 1 !important; filter: brightness(0)${white ? " invert(1)" : ""} !important; }"; document.head.append(s); })()`;
const GLYPHS_BACK = `document.getElementById("pottery-glyphs")?.remove()`;

/**
 * Takes sources out of the canvas, before the page's first script: the runtime skips text that is not visible
 * when it rasterises a source, and an inline SVG is serialised with its attributes, so hiding the element
 * (its box stays, nothing moves) leaves the layers that read it with nothing to draw. An `<img>` source is
 * drawn whatever its style says and cannot be taken out this way.
 */
const hideSources = (anchors: string[]) => `(() => {
  const names = ${JSON.stringify(anchors)};
  const hide = () => {
    for (const el of document.querySelectorAll("[data-effect-anchor]")) {
      if (!names.includes(el.getAttribute("data-effect-anchor")) || el.hasAttribute("data-pottery-hidden-source")) continue;
      el.setAttribute("data-pottery-hidden-source", "");
      el.style.setProperty("visibility", "hidden", "important");
      if (el.tagName.toLowerCase() === "svg") el.setAttribute("visibility", "hidden");
    }
  };
  new MutationObserver(hide).observe(document, { subtree: true, childList: true });
  hide();
})();`;

export interface Captured {
  probe: Probe | null;
  shot: Image;
  under: Image;
  effect: Image;
  over: { width: number; areas: { x: number; y: number; width: number; height: number }[]; judged?: { x: number; y: number; width: number; height: number }[]; empty?: number; texts: { selector: string; text: string; rect: { x: number; y: number; width: number; height: number }; color: [number, number, number, number]; min: number }[] };
  /**
   * When the canvas draws text or a graphic from the page: those sources, the DOM copies alone painted black
   * and white, and the same still with the sources taken out of the canvas (null when none could be).
   */
  drawn?: { texts: LiveText[]; black: Image; white: Image; without: Image | null };
}

/**
 * One still: a fresh page with `__POTTERY_STILL__` set before it loads, scrolled to `progress` of the
 * document, waited until every canvas shows its still, then a screenshot, the text over the canvases,
 * a second screenshot without the glyphs (what the text sits on) and a third with only the canvases
 * (what the effect draws).
 */
export async function captureStill(
  context: Pick<PwContext, "newPage">,
  still: StillAt,
  open: (page: PwPage) => Promise<void>,
  settle: string,
): Promise<Captured> {
  /** A page showing the still, with `before` run ahead of its first script. */
  const show = async (before?: string): Promise<PwPage> => {
    const page = await context.newPage();
    try {
      await page.addInitScript(`window.__POTTERY_STILL__ = ${JSON.stringify({ frame: still.time, progress: still.progress, ...(still.pointer ? { pointer: pointerStroke(still.pointer) } : {}) })};`);
      if (before) await page.addInitScript(before);
      await open(page);
      await page.evaluate(`(async () => { const s = document.scrollingElement || document.documentElement; s.scrollTo({ top: (s.scrollHeight - s.clientHeight) * ${still.progress}, behavior: "instant" }); await ${frames(2)}; })()`);
      await page.evaluate(settle);
      await page.waitForFunction(STILLS_DONE, null, { timeout: 5_000 }).catch(() => undefined);
      await page.waitForFunction(STILLS_TIMED, null, { timeout: 3_000 }).catch(() => undefined);
      await page.evaluate(frames(2));
      return page;
    } catch (error) {
      await page.close();
      throw error;
    }
  };
  const page = await show();
  try {
    const probe = await readProbe(page);
    const shot = decodePng(await page.screenshot({}));
    const over = await page.evaluate<Captured["over"]>(textOver("canvas"));
    await page.evaluate(HIDE_TEXT);
    await page.evaluate(frames(1));
    const under = decodePng(await page.screenshot({}));
    await page.evaluate(SHOW_TEXT);
    await page.evaluate(ONLY_CANVAS);
    await page.evaluate(frames(1));
    const effect = decodePng(await page.screenshot({}));
    await page.evaluate(ALL_BACK);
    const texts = probe ? await page.evaluate<LiveText[]>(LIVE_TEXT) : [];
    if (!texts.length) return { probe, shot, under, effect, over };
    // Text the canvas draws: its coverage from the DOM copy, and the still again without it.
    const glyphs = async (white: boolean) => {
      await page.evaluate(glyphsOnly(white));
      await page.evaluate(frames(1));
      const image = decodePng(await page.screenshot({}));
      await page.evaluate(GLYPHS_BACK);
      return image;
    };
    const black = await glyphs(false);
    const white = await glyphs(true);
    const anchors = [...new Set(texts.filter((x) => x.source !== "img" && x.anchor !== null).map((x) => x.anchor!))];
    let without: Image | null = null;
    if (anchors.length) {
      const bare = await show(hideSources(anchors));
      try {
        without = decodePng(await bare.screenshot({}));
      } finally {
        await bare.close();
      }
    }
    return { probe, shot, under, effect, over, drawn: { texts, black, white, without } };
  } finally {
    await page.close();
  }
}

const RANK_OF = (tiers: string[]) => tiers.reduce<string | null>((top, x) => (top === null || (RANK[x] ?? -1) > (RANK[top] ?? -1) ? x : top), null);

/** What the filmstrip records about one still: passes, tier and scale from the probe, blankness and text contrast from the pixels. */
export function describeStill(still: StillAt, condition: string, captured: Captured, rest?: Captured): Omit<FilmstripFrame, "file"> {
  const { probe, shot, under, effect, over, drawn: copies } = captured;
  // CSS px to screenshot px (1:1 unless the context has a device scale factor).
  const scale = shot.width / Math.max(1, over.width);
  const px = (r: { x: number; y: number; width: number; height: number }) => ({ x: r.x * scale, y: r.y * scale, width: r.width * scale, height: r.height * scale });
  const canvases = probe?.canvases ?? [];
  const judged = over.judged ?? over.areas;
  const drawn = judged.flatMap((a) => pixelsIn(effect, px(a)));
  return {
    condition,
    ...(canvases.length ? { canvases: canvasReadings(canvases) } : {}),
    time: still.time,
    progress: still.progress,
    pointer: still.pointer ?? null,
    ...(still.pointer && rest ? { changed: changedShare(effect, rest.effect, over.areas.map(px)) } : {}),
    passes: canvases.length ? Math.max(...canvases.map((c) => c.passes)) : null,
    tier: RANK_OF(canvases.map((c) => c.tier)),
    renderScale: canvases.length ? Math.min(...canvases.map((c) => c.renderScale)) : null,
    // A canvas showing its poster (no GPU, a failed compile) has no still to judge. One whose element has no
    // size is blank wherever it is; one scrolled out of view is not judged.
    blank: !probe || canvases.some((c) => c.state === "still" || c.state === "live") ? ((over.empty ?? 0) > 0 ? true : judged.length ? isBlank(drawn) : null) : null,
    text: over.texts
      .map((x) => ({ selector: x.selector, contrast: textContrast(x.color, pixelsIn(under, px(x.rect))), min: x.min }))
      .filter((x): x is FilmstripText => x.contrast !== null)
      .map((x) => ({ ...x, contrast: Math.round(x.contrast * 10) / 10 })),
    drawnText: (copies?.texts ?? []).map((x) =>
      measureDrawnText({
        selector: x.selector,
        kind: x.kind,
        large: x.large,
        needs: x.needs,
        rect: px(x.rect),
        frame: shot,
        // An <img> source stays in the canvas: that frame is not what is under it.
        without: x.source === "img" || x.anchor === null ? null : copies!.without,
        black: copies!.black,
        white: copies!.white,
      }),
    ),
  };
}

/** Channels may differ by this much between two renders of one still before a pixel counts as changed. */
const SAME_PIXEL = 6;
/** A still has changed when this share of the canvases' area has. */
export const CHANGED_SHARE = 0.001;
/** The filmstrip rows under which pointer input is off (README, Bindings: reduced motion; only on a fine pointer that hovers). */
const POINTER_OFF = ["motion:reduce", "viewport:360 input:touch"];

/** The share of the pixels in `areas` that differ between two screenshots of the canvases alone. */
export function changedShare(a: Image, b: Image, areas: { x: number; y: number; width: number; height: number }[]): number {
  if (a.width !== b.width || a.height !== b.height) return 1;
  let total = 0;
  let changed = 0;
  for (const r of areas) {
    const x1 = Math.min(a.width, Math.ceil(r.x + r.width));
    const y1 = Math.min(a.height, Math.ceil(r.y + r.height));
    for (let y = Math.max(0, Math.floor(r.y)); y < y1; y++) {
      for (let x = Math.max(0, Math.floor(r.x)); x < x1; x++) {
        const i = (y * a.width + x) * 4;
        total++;
        if (Math.abs(a.data[i] - b.data[i]) > SAME_PIXEL || Math.abs(a.data[i + 1] - b.data[i + 1]) > SAME_PIXEL || Math.abs(a.data[i + 2] - b.data[i + 2]) > SAME_PIXEL) changed++;
      }
    }
  }
  return total ? Math.round((changed / total) * 10_000) / 10_000 : 0;
}

const at = (f: { time: number; progress: number; pointer?: [number, number] | null }) => `t=${f.time} p=${f.progress}${f.pointer ? ` pointer=${f.pointer[0]},${f.pointer[1]}` : ""}`;

/**
 * Findings over a row's pointer tiles. Under the default condition the pointer has to show: tiles that all
 * equal the still without it mean a binding that does nothing. Under reduced motion and on a touch screen it
 * must not: the README turns pointer input off there, so a tile that differs is a missing gate.
 */
export function pointerFindings(frames: Pick<FilmstripFrame, "condition" | "time" | "progress" | "pointer" | "changed">[]): VerifyFinding[] {
  const m = t().verify;
  const tiles = frames.filter((f): f is typeof f & { pointer: [number, number]; changed: number } => !!f.pointer && f.changed !== undefined);
  if (!tiles.length) return [];
  const moved = tiles.filter((f) => f.changed >= CHANGED_SHARE);
  const condition = tiles[0].condition;
  if (POINTER_OFF.includes(condition)) return moved.length ? [{ kind: "pointer-gated", severity: "error", message: m.pointerUngated(moved.map((f) => `${at(f)} (${Math.round(f.changed * 1000) / 10}%)`).join(", ")) }] : [];
  // Dark mode is for looking at: the default row has already said whether the pointer does anything.
  if (condition !== FILMSTRIP_CONDITIONS.baseline) return [];
  return moved.length ? [] : [{ kind: "pointer-responds", severity: "warn", message: m.pointerDead(tiles.map(at).join(", ")) }];
}

/** Findings over a row of stills: a blank effect, and text over it below its contrast minimum (worst still per text). */
export function stillFindings(frames: Omit<FilmstripFrame, "file">[]): VerifyFinding[] {
  const m = t().verify;
  const out: VerifyFinding[] = [];
  for (const frame of frames) {
    for (const c of frame.canvases ?? []) {
      // Undefined means a legacy runtime, null means no frame was submitted.
      if (c.state !== "still" || c.rendered === undefined) continue;
      const actual = c.rendered;
      const expected = actual?.reduced || frame.condition === "motion:reduce" ? 1 : frame.progress;
      if (!actual || actual.time !== frame.time || Math.abs(actual.progress - expected) > 0.001) {
        out.push({ kind: "effect-frame", severity: "error", nodes: [c.id], message: m.frameMismatch(c.id, at(frame), actual ? at(actual) : "—") });
      }
    }
  }
  const blank = frames.filter((f) => f.blank);
  if (blank.length) out.push({ kind: "effect-not-blank", severity: "error", message: m.blank(blank.map(at).join(", ")) });
  const worst = new Map<string, { contrast: number; min: number; frame: Omit<FilmstripFrame, "file"> }>();
  for (const frame of frames) {
    for (const x of frame.text) {
      if (x.contrast >= x.min) continue;
      const prev = worst.get(x.selector);
      if (!prev || x.contrast < prev.contrast) worst.set(x.selector, { contrast: x.contrast, min: x.min, frame });
    }
  }
  for (const [selector, { contrast, min, frame }] of worst) out.push({ kind: "text-over-effect", severity: "error", message: m.textOver(contrast, min, at(frame)), nodes: [selector] });
  out.push(...drawnTextFindings(frames), ...pointerFindings(frames));
  return out;
}

/** How bad a reason is, for choosing the still a finding points at. */
const REASON_RANK: Record<DrawnReason, number> = { ok: 0, "no-background": 1, "thin-strokes": 1, outline: 1, "below-in-part": 2, "below-everywhere": 3 };

/**
 * Text the canvas draws, over a row of stills: an error when in some still even its best pixel is below the
 * minimum, a warning (someone has to look) when part of it is, when it is drawn as an outline, when its
 * strokes are too thin to measure or when no background could be read. A graphic (an SVG or image source) is never more than a warning: a logo
 * is exempt from the contrast minimum, and verify cannot tell a logo from an icon. The finding points at the
 * worst still: the worst reason, then the lowest P5.
 */
export function drawnTextFindings(frames: Pick<FilmstripFrame, "time" | "progress" | "drawnText">[]): VerifyFinding[] {
  const m = t().verify;
  const by = new Map<string, { measure: DrawnTextMeasure; frame: { time: number; progress: number } }[]>();
  for (const frame of frames) for (const measure of frame.drawnText ?? []) by.set(measure.selector, [...(by.get(measure.selector) ?? []), { measure, frame }]);
  const out: VerifyFinding[] = [];
  for (const [selector, stills] of by) {
    const verdict = drawnVerdict(stills.map((s) => s.measure.reason));
    if (verdict === "pass") continue;
    const { measure: x, frame } = [...stills].sort((a, b) => REASON_RANK[b.measure.reason] - REASON_RANK[a.measure.reason] || (a.measure.contrast?.p5 ?? 0) - (b.measure.contrast?.p5 ?? 0))[0];
    const size = x.kind === "graphic" ? m.drawnGraphic : x.large ? m.drawnLarge : m.drawnBody;
    const detail = x.contrast && x.worst && x.below !== null ? m.drawnDetail(x.contrast, Math.round(x.below * 1000) / 10, x.worst) : "";
    const message =
      x.reason === "below-everywhere"
        ? m.drawnFail(x.needs, size, at(frame), detail)
        : x.reason === "below-in-part"
          ? m.drawnPart(x.needs, size, at(frame), detail)
          : x.reason === "outline"
            ? m.drawnOutline(size, at(frame), detail)
            : x.reason === "thin-strokes"
              ? m.drawnThin(size, at(frame))
              : m.drawnNoBackground(size, at(frame));
    out.push({ kind: "text-in-effect", severity: verdict === "fail" && x.kind === "text" ? "error" : "warn", message: `${message} [${x.reason}]`, nodes: [selector] });
  }
  return out;
}

export const tileOf = (image: Image) => scaleToWidth(image, TILE_WIDTH);

/** The filmstrip's last row, for a story whose flow starts a view transition: the transition part-way through. */
export const TRANSITION_ROW = "transition";
export const TRANSITION_SHARES = [0.25, 0.5, 0.75];

/**
 * Stills of a story's view transition: the page is opened with the transition held the moment it is ready
 * (`WATCH_TRANSITIONS`), its animations are set to each share of their length, and each is photographed.
 * Null when the flow started no transition (or the browser has none).
 */
export async function captureTransitionRow(context: Pick<PwContext, "newPage">, open: (page: PwPage) => Promise<void>, playFlow: (page: PwPage) => Promise<unknown>): Promise<FilmstripRow | null> {
  const page = await context.newPage();
  try {
    await page.addInitScript("window.__POTTERY_VT_HOLD__ = true;");
    await open(page);
    await playFlow(page);
    const held = await page.waitForFunction("!!window.__POTTERY_VT_HELD__", null, { timeout: 3_000 }).then(
      () => true,
      () => false,
    );
    if (!held) return null;
    const row: FilmstripRow = { condition: TRANSITION_ROW, tiles: [], frames: [] };
    for (const share of TRANSITION_SHARES) {
      await page.evaluate(`window.__POTTERY_VT_HELD__.seek(${share})`);
      await page.evaluate(frames(2));
      row.tiles.push(tileOf(decodePng(await page.screenshot({}))));
      row.frames.push({ condition: TRANSITION_ROW, time: 0, progress: 0, pointer: null, transition: share, passes: null, tier: null, renderScale: null, blank: null, text: [], drawnText: [] });
    }
    await page.evaluate("window.__POTTERY_VT_HELD__.release()");
    return row;
  } finally {
    await page.close();
  }
}

/** Rows in the README's condition order, tiles numbered left to right, top to bottom from 0. */
export function assembleFilmstrip(story: string, rows: FilmstripRow[]): { image: Image; json: FilmstripJson } {
  const order = [...Object.values(FILMSTRIP_CONDITIONS), TRANSITION_ROW];
  const sorted = [...rows].sort((a, b) => order.indexOf(a.condition) - order.indexOf(b.condition));
  const frames: FilmstripFrame[] = [];
  let index = 0;
  for (const row of sorted) for (const frame of row.frames) frames.push({ ...frame, file: `filmstrip.png#${index++}` });
  const measured = sorted.find((r) => r.measured)?.measured ?? NOT_MEASURED;
  return { image: joinTiles(sorted.map((r) => r.tiles)), json: { story, frames, measured } };
}
