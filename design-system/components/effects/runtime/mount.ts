/**
 * Mount a layer tree on a container: a canvas, a WebGL2 context when the page's policy grants one, the plan's
 * programs compiled without blocking and swapped in when ready, and a frame loop that runs only while
 * something changes. Everything that can fail ends on the poster; the page keeps working.
 */

import { BindingSet, propOptions, propRange, readScroll, registerScene, revealValue, readScene, onSceneLayout, type BoundValue } from "./bindings";
import { FrameClock, type FrameTick, type Scheduler, browserScheduler } from "./clock";
import {
  ContextPolicy,
  LossTracker,
  ProgramCache,
  checkOutOfMemory,
  createContext,
  markPageFailure,
  pageFailure,
  webgl2Available,
  type ContextClient,
  type ProgramEntry,
} from "./context";
import { Governor, MIN_SCALE } from "./governor";
import * as peers from "./peers";
import type { CompileEnv, CtxValues, FrameInfo, LayerNode, Oklab, PassSpec, Plan, Tier } from "./peers";
import { DEFAULT_TAU_MS, Smoothed2, isFinePointer, pointerSample, subscribePointer } from "./pointer";
import { registerProbe, stillRequest, type CanvasState, type ProbeCanvas, type PreviewFrame, type ProbeError, type StillPoint, type StillRequest } from "./probe";
import { DETAIL_MAX_SIDE, DPR_EDGES, PixelBudget, cappedRatio, desiredPixels, detailBudget, dprCap, fitRatio, observeSize, pageBudget, passSize, sizeAt, type MeasuredSize, type RenderSize } from "./sizing";
import { PingPong, createNoiseTexture, createTarget, deleteTarget, enableFloatTargets, updateMipmaps, type Target } from "./textures";
import { cached as cachedPreprocess } from "./preprocess";
import type { PreprocessTexture } from "../types";
import { UniformBlock, type ValueSources } from "./uniforms";

/** The compiler runs on canvases near the viewport; IO margins in CSS px. */
export const NEAR_MARGIN = "200px";
/** More than a viewport away: the canvas may give its context back. */
export const FAR_MARGIN = "100% 0px";
/** `__POTTERY_EFFECTS__.loseContext` restores the context after this long, like a driver reset. */
export const RESTORE_AFTER_MS = 500;
const FRAME_SAMPLES = 30;
const TIER_ORDER: Tier[] = ["T0", "T1", "T2", "T3"];

export interface ColorSource {
  resolve(token: string, el: Element): Oklab;
  watch(el: Element, onChange: () => void): () => void;
  /** Ctx.dark. Without it: the nearest `data-color-scheme`, else `prefers-color-scheme`. */
  isDark?(el: Element): boolean;
}

export interface MountInfo {
  state: CanvasState;
  /** Time moves on its own (the plan animates and motion is not reduced): the pause control shows. */
  movesOnItsOwn: boolean;
  passes: number;
  tier: Tier;
}

export interface MountOptions {
  id?: string;
  nodes: LayerNode[];
  /** `planTree` from the compiler; tests pass a hand-written plan. */
  planner?: (layers: LayerNode[], env: CompileEnv) => Plan;
  /** The ScrollScene whose progress feeds `scroll` bindings and Ctx.progress. */
  scene?: string;
  seed?: number;
  paused?: boolean;
  onChange?: (info: MountInfo) => void;
  /** Token colors; defaults to `resolveColor` / `watchTheme`. */
  colors?: ColorSource;
  /** Tests drive frames by hand. */
  scheduler?: Scheduler;
  /** The element that carries `data-state`, `data-tier`, `data-passes` and `data-reduced-transparency`; default the container. */
  host?: HTMLElement;
}

export interface EffectHandle {
  readonly id: string;
  readonly state: CanvasState;
  update(nodes: LayerNode[], opts?: { scene?: string; seed?: number }): void;
  setPaused(paused: boolean): void;
  destroy(): void;
}

// ---------------------------------------------------------------------------------------------------------
// Page-wide state.

export interface EffectRuntimeOptions {
  contexts?: number;
  preferredContexts?: number;
  pixelsFine?: number;
  pixelsCoarse?: number;
  pixelsDetail?: number;
}

let started = false;
let limits: EffectRuntimeOptions = {};
let policy = new ContextPolicy();

/** Call at client startup, before mounting any effect. Audit targets stay independent. */
export function configureEffectRuntime(options: EffectRuntimeOptions): void {
  if (started) throw new Error("Configure effects before mounting the first canvas");
  for (const [key, value] of Object.entries(options)) {
    if (!["contexts", "preferredContexts", "pixelsFine", "pixelsCoarse", "pixelsDetail"].includes(key) ||
        !Number.isSafeInteger(value) || value < 1) throw new RangeError("Invalid effect runtime limit " + key);
  }
  const next = new ContextPolicy(options.preferredContexts, options.contexts);
  if (next.preferred > next.max) throw new RangeError("preferredContexts exceeds contexts");
  policy = next;
  limits = { ...options };
}

function runtimeBudget(detail: boolean) {
  const env = deviceEnv();
  const fallback = detail ? detailBudget(env) : pageBudget(env);
  const limit = detail ? limits.pixelsDetail : env.coarse || env.saveData ? limits.pixelsCoarse : limits.pixelsFine;
  return env.saveData ? Math.min(fallback, limit ?? fallback) : limit ?? fallback;
}
const programs = new ProgramCache();
const budget = new PixelBudget(() => runtimeBudget(false));
/** What canvases with edges may take together above their base size. */
const detail = new PixelBudget(() => runtimeBudget(true));
let nextCanvas = 1;

function deviceEnv(): { coarse: boolean; saveData: boolean } {
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  const saveData = typeof navigator !== "undefined" && Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  return { coarse, saveData };
}

/** The page's context policy and program cache, for tests. */
export const page = { get policy() { return policy; }, programs, budget };

/** Every layer, depth first, by id. */
export function flattenLayers(nodes: LayerNode[], out = new Map<string, LayerNode>()): Map<string, LayerNode> {
  for (const n of nodes) {
    out.set(n.id, n);
    if (n.children) flattenLayers(n.children, out);
  }
  return out;
}

/** The canvas's still timing: the largest `still.frame` and `firstFrameOffset` of its layers. */
export function stillTiming(nodes: LayerNode[]): { frame: number; offset: number } {
  let frame = 0;
  let offset = 0;
  for (const n of flattenLayers(nodes).values()) {
    frame = Math.max(frame, n.effect.still?.frame ?? 0);
    offset = Math.max(offset, n.effect.firstFrameOffset ?? 0);
  }
  return { frame, offset };
}

export function highestTier(nodes: LayerNode[]): Tier {
  let i = 0;
  for (const n of flattenLayers(nodes).values()) i = Math.max(i, TIER_ORDER.indexOf(n.effect.tier));
  return TIER_ORDER[i];
}

function matches(query: string): boolean {
  return typeof matchMedia === "function" && matchMedia(query).matches;
}

function readReduced(el: Element): boolean {
  return matches("(prefers-reduced-motion: reduce)") || el.closest('[data-motion="reduce"]') !== null;
}

function schemeIsDark(el: Element): boolean {
  const scheme = el.closest("[data-color-scheme]")?.getAttribute("data-color-scheme");
  if (scheme) return scheme === "dark";
  return matches("(prefers-color-scheme: dark)");
}

// ---------------------------------------------------------------------------------------------------------

interface PreState {
  key: string | undefined;
  extra: Record<string, unknown> | undefined;
  element: Element | null;
  textures: Record<string, PreprocessTexture> | null;
  /** A key's textures are being made. */
  waiting: boolean;
  failed?: boolean;
}

interface PassRuntime {
  spec: PassSpec;
  entry: ProgramEntry;
  block: UniformBlock | null;
  samplers: (WebGLUniformLocation | null)[];
  noise: WebGLUniformLocation | null;
  /** Rendered once and reused while nothing it reads changes. */
  cached: boolean;
}

interface ActivePlan {
  plan: Plan;
  passes: PassRuntime[];
  /** Pass ids read as `prev:<id>`: they render into ping-pong pairs. */
  history: Set<string>;
}

class EffectMount implements ContextClient, EffectHandle {
  readonly id: string;
  private readonly host: HTMLElement;
  near = false;
  far = true;

  private nodes: LayerNode[];
  private layers: Map<string, LayerNode>;
  private planner: (layers: LayerNode[], env: CompileEnv) => Plan;
  private scene: string | undefined;
  private seed: number;
  private colors: ColorSource;
  private onChange?: (info: MountInfo) => void;

  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private noiseTexture: WebGLTexture | null = null;
  private floatTargets = false;
  private active: ActivePlan | null = null;
  private pending: ActivePlan | null = null;
  private targets = new Map<string, Target | PingPong>();
  private cacheDirty = true;

  private readonly clock: FrameClock;
  private readonly governor = new Governor();
  private readonly bindings: BindingSet;
  private readonly losses = new LossTracker();
  private gaveUp = false;
  /** The last tree did not compile: wait for a new one instead of retrying on every scroll. */
  private compileFailed = false;
  /** Why the canvas is unavailable, for the verify probe. */
  private failure: { reason: string; error: ProbeError | null } | null = null;
  /** A still is timed once, after a warm-up draw (verify's tier check). */
  private stillMeasured = false;
  private releasing = false;
  private _state: CanvasState = "poster";
  private destroyed = false;

  private measured: MeasuredSize | null = null;
  private size: RenderSize = { width: 0, height: 0, pixelRatio: 0 };
  /** What the soft passes draw at: the canvas's size, or the base when edges take the canvas above it. */
  private softSize: RenderSize = this.size;
  /** The share of the resolution the canvas asked for that the pixel budgets leave it. */
  private budgetScale = 1;
  private sizeDirty = true;
  private rect = { left: 0, top: 0, width: 1, height: 1 };

  private reduced = false;
  private forced = matches("(forced-colors: active)");
  private previewPoster = false;
  private previewStill = false;
  private submitted: ProbeCanvas["rendered"] = null;
  private draws = 0;

  private get posterOnly(): boolean {
    return this.forced || this.previewPoster;
  }

  private requestContext(): void {
    if (!this.posterOnly && this.near && !this.gl && !this.gaveUp && !this.compileFailed && !pageFailure()) policy.request(this);
  }
  private dark = false;
  private fine = false;
  private reducedTransparency = false;
  private still: StillRequest | null;
  private stillFrame = 0;
  private introElapsedMs = 0;
  private readonly pointer = new Smoothed2(-1, -1);
  private pointerKnown = false;
  /** Where a still's pointer is while its path replays and after; null in a still without one. */
  private stillPoint: StillPoint | null = null;
  /** A layer's cpu step has read `frame.pointer` (the probe's `pointer`). */
  private cpuReadPointer = false;
  private colorCache = new Map<string, Oklab>();
  private extras = new Map<string, Record<string, unknown>>();
  /** Each layer's cpu state, kept while the layer is mounted. */
  private cpuState = new Map<string, Record<string, unknown>>();
  /** Each preprocessing layer's measurement and textures (CPU side, kept across context loss). */
  private pre = new Map<string, PreState>();
  /** Uploaded preprocess textures by "<layer>:<name>", and the (1, 0, 0, 0) texture read until they arrive (far outside, for a distance). */
  private preGl = new Map<string, WebGLTexture>();
  private emptyTexture: WebGLTexture | null = null;
  private bound = new Map<string, Record<string, BoundValue>>();

  private compileMs = 0;
  private frameTimes: number[] = [];
  /** A still's timed draws beside the baseline pass (the probe's `timing`). */
  private stillTiming: { frame: number[]; baseline: number[]; sync: number[] } | null = null;
  private baselinePass: BaselinePass | null = null;
  private baselineWaits = 0;
  /** The frame being timed: when its draw began, when it was submitted, and when it was last seen unfinished. */
  private fence: { sync: WebGLSync; start: number; sent: number; seen: number } | null = null;
  private readonly probeEntry: ProbeCanvas;
  private cleanups: (() => void)[] = [];
  private uses = { pointer: false, scroll: false };
  private readonly container: HTMLElement;

  constructor(container: HTMLElement, options: MountOptions) {
    this.container = container;
    this.id = options.id ?? `effect-${nextCanvas++}`;
    this.host = options.host ?? container;
    // verify maps a probe entry to its element through this attribute.
    this.host.dataset.effectId = this.id;
    this.nodes = options.nodes;
    this.layers = flattenLayers(this.nodes);
    this.planner = options.planner ?? peers.planTree;
    this.scene = options.scene;
    this.seed = options.seed ?? 0;
    this.colors = options.colors ?? { resolve: peers.resolveColor, watch: peers.watchTheme, isDark: peers.isDark };
    this.onChange = options.onChange;
    this.bindings = new BindingSet(this.nodes);
    this.still = stillRequest();
    this.clock = new FrameClock(this.frame, options.scheduler ?? browserScheduler);
    this.clock.gates.paused = Boolean(options.paused);
    this.probeEntry = this.makeProbeEntry();
    this.applyTiming();
    this.watch();
    if (!this.posterOnly && !webgl2Available()) markPageFailure("no-webgl2");
    this.setState(!this.posterOnly && pageFailure() ? "unavailable" : "poster");
    if (this.still) {
      // verify: render once, wherever the canvas is.
      this.near = true;
      this.far = false;
      this.clock.set({ still: true, onScreen: true });
      this.clock.seek(this.still.frame);
    }
    this.requestContext();
  }

  get state(): CanvasState {
    return this._state;
  }

  // ---- public ----------------------------------------------------------------------------------------

  update(nodes: LayerNode[], opts: { scene?: string; seed?: number } = {}): void {
    if (this.destroyed) return;
    this.nodes = nodes;
    this.layers = flattenLayers(nodes);
    this.bindings.reset(nodes);
    if ("scene" in opts) this.scene = opts.scene;
    if (opts.seed !== undefined) this.seed = opts.seed;
    this.applyTiming();
    this.sizeDirty = true;
    this.cacheDirty = true;
    for (const id of this.cpuState.keys()) if (!this.layers.has(id)) this.cpuState.delete(id);
    if (this.gl && !this.gaveUp) this.replan();
    else if (this.compileFailed) {
      // A new tree may compile: try again (an author fixing an effect while the page is open).
      this.compileFailed = false;
      this.failure = null;
      this.setState("poster");
      this.requestContext();
    }
    // New props may move or change a preprocessed source (a new pad, a new anchor).
    if (this.active) this.runPreprocess();
    this.clock.invalidate();
  }

  setPaused(paused: boolean): void {
    this.clock.set({ paused });
    if (!paused) this.clock.invalidate();
    if (this._state === "live" || this._state === "paused") this.setState(paused ? "paused" : "live");
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.markLive();
    this.clock.destroy();
    for (const c of this.cleanups) c();
    this.cleanups = [];
    this.pointerOff?.();
    this.sceneOff?.();
    policy.release(this);
    this.releaseGL(true);
  }

  // ---- context policy ---------------------------------------------------------------------------------

  grant(): void {
    if (this.destroyed) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.slot = "effect-canvas";
    Object.assign(canvas.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      display: "block",
      borderRadius: "inherit",
      pointerEvents: "none",
      contain: "strict",
      opacity: "0",
    } satisfies Partial<CSSStyleDeclaration>);
    const gl = createContext(canvas);
    if (!gl) {
      policy.release(this);
      this.failure = { reason: "no-context", error: null };
      this.setState("unavailable");
      return;
    }
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    this.container.prepend(canvas);
    this.canvas = canvas;
    this.gl = gl;
    this.build();
  }

  revoke(): void {
    this.releaseGL(true);
    if (!this.destroyed && this._state !== "unavailable") this.setState("poster");
  }

  // ---- building ---------------------------------------------------------------------------------------

  private build(): void {
    const gl = this.gl!;
    this.floatTargets = enableFloatTargets(gl);
    this.vao = gl.createVertexArray();
    this.targets.clear();
    this.active = null;
    this.pending = null;
    this.sizeDirty = true;
    this.cacheDirty = true;
    if (checkOutOfMemory(gl)) {
      this.fail("out of memory");
      return;
    }
    this.replan();
    this.clock.set({ ready: !!this.gl });
  }

  private env(): CompileEnv {
    const env: CompileEnv & { reducedTransparency: boolean } = {
      coarse: deviceEnv().coarse,
      floatTargets: this.floatTargets,
      reducedTransparency: this.reducedTransparency,
    };
    return env;
  }

  /** Plan the tree and start compiling; the current program keeps drawing until the new one is ready. */
  private replan(): void {
    const gl = this.gl!;
    let plan: Plan;
    try {
      plan = this.planner(this.nodes, this.env());
    } catch (error) {
      this.reportError(error);
      if (!this.active) this.fail("compile", error instanceof peers.EffectCompileError ? probeError(error) : null);
      return;
    }
    this.clock.setContinuous(this.autonomous(plan));
    this.applyRates(plan);
    if (this.active && this.active.plan.key === plan.key) {
      if (this.pending) {
        this.releasePlan(this.pending);
        this.pending = null;
      }
      this.active.plan = plan;
      this.active.passes.forEach((p, i) => (p.spec = plan.passes[i]));
      this.writeAttributes(plan);
      return;
    }
    if (this.pending) this.releasePlan(this.pending);
    const now = performance.now();
    const passes = plan.passes.map<PassRuntime>((spec) => ({
      spec,
      entry: programs.acquire(gl, `${plan.key}#${spec.id}`, spec.fragment, now),
      block: null,
      samplers: [],
      noise: null,
      cached: false,
    }));
    const history = new Set(plan.passes.flatMap((p) => p.inputs.filter((i) => i.from.startsWith("prev:")).map((i) => i.from.slice(5))));
    this.pending = { plan, passes, history };
    this.compileStarted = now;
    if (!this.active) this.setState("compiling");
    this.writeAttributes(plan);
    this.clock.invalidate();
  }

  private compileStarted = 0;

  /** Poll a pending plan; swap it in when every pass is ready. */
  private pollPending(now: number): void {
    const gl = this.gl!;
    const p = this.pending!;
    let ready = true;
    for (const pass of p.passes) {
      const status = programs.poll(gl, pass.entry, now);
      if (status === "failed") {
        this.reportError(new Error(`Effect program "${pass.spec.id}" failed to compile:\n${pass.entry.error}`));
        const located = peers.locateGlslErrors(String(pass.entry.error ?? ""), this.nodes)[0];
        this.releasePlan(p);
        this.pending = null;
        if (!this.active) this.fail("compile", located ? probeError(located) : null);
        return;
      }
      if (status !== "ready") ready = false;
    }
    if (!ready) return;
    for (const pass of p.passes) {
      const prog = pass.entry.program;
      const index = gl.getUniformBlockIndex(prog, "U");
      if (index !== gl.INVALID_INDEX) gl.uniformBlockBinding(prog, index, 0);
      pass.block = new UniformBlock(gl, pass.spec.block);
      pass.samplers = pass.spec.inputs.map((i) => gl.getUniformLocation(prog, i.sampler));
      pass.noise = gl.getUniformLocation(prog, "u_noise");
      if (pass.noise && !this.noiseTexture) this.noiseTexture = createNoiseTexture(gl);
    }
    if (this.active) this.releasePlan(this.active);
    this.active = p;
    this.pending = null;
    this.compileMs = performance.now() - this.compileStarted;
    this.disposeTargets();
    this.sizeDirty = true;
    this.cacheDirty = true;
    this.runPreprocess();
  }

  private autonomous(plan: Plan): boolean {
    return plan.activity ? plan.activity.time || this.bindings.kinds.has("time") : plan.animated;
  }

  private textureFailed(): boolean {
    for (const s of this.pre.values()) if (s.failed) return true;
    return false;
  }

  /** Keep DOM sources and the poster visible until a complete frame has actually been submitted. */
  private settleState(): void {
    if (!this.active || this.destroyed) return;
    const failed = this.textureFailed();
    const waiting = this.preWaiting();
    this.clock.setContinuous(!failed && !waiting && this.autonomous(this.active.plan));
    if (failed) this.setState("unavailable");
    else if (waiting || !this.submitted) {
      if (this._state !== "compiling") this.setState("compiling");
    }
    this.markLive();
    this.clock.invalidate();
  }

  // ---- preprocess -------------------------------------------------------------------------------------

  private preWaiting(): boolean {
    for (const s of this.pre.values()) if (s.waiting) return true;
    return false;
  }

  /**
   * Measure every preprocessing layer (cheap: where its source sits, which key it needs) and start making the
   * textures a new key needs. Runs when a plan becomes active, on resize, when fonts load and on a new tree;
   * never in the frame loop.
   */
  private runPreprocess(): void {
    if (this.destroyed) return;
    for (const id of this.pre.keys()) if (!this.layers.get(id)?.effect.preprocess) this.dropPre(id);
    for (const node of this.layers.values()) {
      const spec = node.effect.preprocess;
      if (!spec) continue;
      const props: Record<string, unknown> = {};
      for (const name of Object.keys(node.effect.props)) props[name] = this.propValue(node.id, name);
      const input = { layer: node.id, props, container: this.container };
      let state = this.pre.get(node.id);
      if (!state) this.pre.set(node.id, (state = { key: undefined, extra: undefined, element: null, textures: null, waiting: false }));
      let m: ReturnType<typeof spec.measure>;
      try {
        m = spec.measure(input);
      } catch (error) {
        this.reportError(error);
        m = null;
      }
      if (state.element !== m?.element) state.element?.removeAttribute("data-effect-live");
      state.extra = m?.extra;
      state.element = m?.element ?? null;
      const key = spec.textures.length && spec.make ? m?.key : undefined;
      if (!key) state.failed = !!spec.textures.length && !!spec.make;
      if (key === state.key) {
        if (state.textures && !this.preGl.has(`${node.id}:${spec.textures[0]}`)) this.uploadPre(node.id, state.textures);
        continue;
      }
      state.key = key;
      state.failed = !key && !!spec.textures.length && !!spec.make;
      state.textures = null;
      this.deletePreGl(node.id);
      if (!key || !m) {
        state.waiting = false;
        continue;
      }
      state.waiting = true;
      const s = state;
      cachedPreprocess(key, async () => spec.make!(input, m!))
        .then((textures) => {
          if (this.destroyed || this.pre.get(node.id) !== s || s.key !== key) return;
          if (spec.textures.some((name) => !textures[name])) throw new Error("Missing effect texture");
          s.textures = textures;
          s.waiting = false;
          this.uploadPre(node.id, textures);
          this.cacheDirty = true;
          this.settleState();
        })
        .catch((error: unknown) => {
          if (this.destroyed || this.pre.get(node.id) !== s || s.key !== key) return;
          s.waiting = false;
          s.failed = true;
          s.textures = null;
          this.reportError(error);
          this.settleState();
        });
    }
    this.cacheDirty = true;
    this.settleState();
  }

  private uploadPre(layer: string, textures: Record<string, PreprocessTexture>): void {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return;
    for (const [name, t] of Object.entries(textures)) {
      const key = `${layer}:${name}`;
      let tex = this.preGl.get(key);
      if (!tex) this.preGl.set(key, (tex = gl.createTexture()!));
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, t.width, t.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, t.data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
  }

  private deletePreGl(layer: string): void {
    const gl = this.gl;
    for (const [key, tex] of this.preGl)
      if (key.startsWith(`${layer}:`)) {
        if (gl && !gl.isContextLost()) gl.deleteTexture(tex);
        this.preGl.delete(key);
      }
  }

  private dropPre(layer: string): void {
    this.deletePreGl(layer);
    const s = this.pre.get(layer);
    s?.element?.removeAttribute("data-effect-live");
    this.pre.delete(layer);
  }

  /** `data-effect-live` on each source element while the canvas draws it, so a page may hide the DOM copy. */
  private markLive(): void {
    const drawing = !this.destroyed && (this._state === "live" || this._state === "still" || this._state === "paused");
    for (const s of this.pre.values()) {
      if (!s.element) continue;
      if (drawing && s.textures) s.element.setAttribute("data-effect-live", "");
      else s.element.removeAttribute("data-effect-live");
    }
  }

  private emptyInput(): WebGLTexture | null {
    const gl = this.gl;
    if (!gl) return null;
    if (!this.emptyTexture) {
      this.emptyTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.emptyTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 0, 0, 0]));
    }
    return this.emptyTexture;
  }

  private releasePlan(p: ActivePlan): void {
    const gl = this.gl;
    for (const pass of p.passes) {
      pass.block?.dispose();
      if (gl) programs.release(gl, `${p.plan.key}#${pass.spec.id}`);
    }
  }

  // ---- frame ------------------------------------------------------------------------------------------

  private readonly frame = (tick: FrameTick): boolean => {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return false;
    if (this.pending) this.pollPending(tick.now);
    if (!this.active) return this.pending !== null;
    if (!tick.draw) return this.pending !== null;

    if (this.preWaiting() || this.textureFailed()) return this.pending !== null;
    const start = performance.now();
    if (!this.clock.gates.paused) this.introElapsedMs += tick.dt;
    const path = this.stillPath();
    const settling = path ? this.replayStill(gl, tick, path) : this.draw(gl, tick);
    // Not before the canvas has a size: draw() returns at once then, and the timing would be of nothing drawn.
    if (this.still && !this.previewStill && !this.stillMeasured && this.size.width > 0) {
      this.measureStill(gl, tick);
      // The timed draws stepped the layers' state again; what stays on screen is the replay, whatever ran before it.
      if (path) this.replayStill(gl, tick, path);
    }
    if (!this.fence && !this.still) {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (sync) {
        const sent = performance.now();
        this.fence = { sync, start, sent, seen: sent };
        this.fenceTimer = setTimeout(this.pollFence, 0);
      }
    }
    if (this.still || this.clock.gates.paused || this.reduced) return this.pending !== null;
    return settling || this.pending !== null;
  };

  private fenceTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Frame time is CPU + GPU: from the start of the frame to its fence signalling. WebGL cannot wait on a fence,
   * so it is polled on short timers (a few ms apart) rather than on the next rAF, which would round every frame
   * up to the display interval. A busy page delays the polls: the GPU is only known to have worked until the last
   * one that saw the frame unfinished, so that is all the governor holds against it.
   */
  private readonly pollFence = (): void => {
    this.fenceTimer = null;
    if (!this.gl || !this.fence || this.gl.isContextLost()) return;
    if (!this.readFence(performance.now())) this.fenceTimer = setTimeout(this.pollFence, 1);
  };

  /** Returns true when the fence signalled (or there is none). */
  private readFence(now: number): boolean {
    const gl = this.gl!;
    const f = this.fence;
    if (!f) return true;
    if (gl.getSyncParameter(f.sync, gl.SYNC_STATUS) !== gl.SIGNALED) {
      f.seen = now;
      return false;
    }
    gl.deleteSync(f.sync);
    this.fence = null;
    const ms = Math.max(0, now - f.start);
    this.frameTimes.push(ms);
    if (this.frameTimes.length > FRAME_SAMPLES) this.frameTimes.shift();
    if (this.governor.record(f.seen - f.sent, ms, 1000 / this.clock.fps)) {
      this.sizeDirty = true;
      this.clock.invalidate();
    }
    return true;
  }

  /**
   * The pointer path a still asked for, when the pointer counts here: on a coarse pointer and under reduced
   * motion the canvas ignores it, as it ignores the real one.
   */
  private stillPath(): NonNullable<StillRequest["pointer"]> | null {
    return this.still?.pointer && this.fine && !this.reduced ? this.still.pointer : null;
  }

  /**
   * Draw a still with a pointer: from empty state (cpu state, history buffers), one frame per point of the path,
   * `stepMs` apart, the pointer exactly on each point. The last frame is the still. Starting empty every time
   * keeps the picture the same however often the still is drawn.
   */
  private replayStill(gl: WebGL2RenderingContext, tick: FrameTick, pointer: NonNullable<StillRequest["pointer"]>): boolean {
    if (this.sizeDirty) this.applySize();
    if (this.size.width === 0) return false;
    this.cpuState.clear();
    this.pointerKnown = false;
    for (const t of this.targets.values()) {
      if (!(t instanceof PingPong)) continue;
      for (const side of [t.read, t.write]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, side.framebuffer);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
    }
    for (const point of pointer.path) {
      this.stillPoint = point;
      this.draw(gl, { ...tick, dt: pointer.stepMs });
    }
    return false;
  }

  /** Draw every pass; returns true while a binding is still settling. */
  private draw(gl: WebGL2RenderingContext, tick: FrameTick): boolean {
    const active = this.active!;
    if (this.sizeDirty) this.applySize();
    if (this.size.width === 0) return false;

    const scrollRead = readScroll(tick.now);
    const progressOf = (scene?: string): number => {
      // Reduced motion shows every scene at its end, in a still too; a still otherwise uses its progress.
      if (this.reduced) return 1;
      if (this.still) return this.still.progress;
      const id = scene ?? this.scene ?? `canvas:${this.id}`;
      return readScene(id, scrollRead.y)?.progress ?? 0;
    };
    const pointerTarget = this.pointerUv();
    // Paused: the canvas keeps its frame, so nothing eases on.
    const dt = this.clock.gates.paused ? 0 : tick.dt;
    let settling = false;
    if (pointerTarget) {
      // A still's pointer is exactly where it was put: no easing toward it.
      if (!this.pointerKnown || this.still) this.pointer.jump(pointerTarget[0], pointerTarget[1]);
      else if (this.pointer.step(pointerTarget[0], pointerTarget[1], dt, DEFAULT_TAU_MS)) settling = true;
      this.pointerKnown = true;
    } else {
      this.pointer.jump(-1, -1);
      this.pointerKnown = false;
    }
    const held = this.reduced || this.still !== null;
    const resolved = this.bindings.resolve({
      dtMs: dt,
      time: this.clock.time,
      // A still is not reduced motion: its scroll bindings follow its progress. It holds the rest by
      // itself: no velocity, the intro done, and no pointer unless the still places one.
      reduced: this.reduced,
      pointer: pointerTarget ? [clamp01(pointerTarget[0]), clamp01(pointerTarget[1])] : null,
      snapPointer: this.still !== null,
      scrollY: scrollRead.y,
      scrollVelocity: this.still ? 0 : scrollRead.velocity,
      progress: progressOf,
      introElapsedMs: held ? Infinity : this.introElapsedMs,
    });
    this.bound = resolved.values;
    if (resolved.settling) settling = true;

    const m = this.measured!;
    const ctx: CtxValues = {
      res: [m.cssWidth, m.cssHeight],
      aspect: m.cssWidth / Math.max(1, m.cssHeight),
      time: this.clock.time,
      seed: this.seed,
      reveal: revealValue(this.introElapsedMs, held),
      progress: this.scene || this.sceneOff || this.still || this.reduced ? progressOf() : 0,
      pointer: this.pointerKnown ? [this.pointer.x, this.pointer.y] : [-1, -1],
      dark: this.dark ? 1 : 0,
      pixelRatio: this.size.pixelRatio,
      renderRes: [this.size.width, this.size.height],
    };
    if ((active.plan.activity?.reveal ?? true) && ctx.reveal < 1) settling = true;
    this.runCpu(ctx, { ...tick, dt }, () => { settling = true; });
    const sources = this.sources(ctx);
    const soft = this.softSize;
    const softSources = soft === this.size ? sources : { ...sources, ctx: { ...ctx, pixelRatio: soft.pixelRatio, renderRes: [soft.width, soft.height] as [number, number] } };

    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    for (const pass of active.passes) {
      const spec = pass.spec;
      // The compiler checks the actual reads and the whole upstream tree. A fixed-layout uniform
      // block also carries unused clock fields. Only legacy hand-built plans need the field check.
      const reusable = spec.cacheable && spec.target !== "screen" && !this.cacheDirty && pass.cached && (active.plan.activity !== undefined || !this.dynamic(spec));
      if (reusable) continue;
      const target = spec.target === "screen" ? null : this.target(spec, active.history.has(spec.id));
      const out = target instanceof PingPong ? target.write : target;
      const [w, h] = out ? [out.width, out.height] : [this.size.width, this.size.height];
      gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.framebuffer : null);
      gl.viewport(0, 0, w, h);
      gl.useProgram(pass.entry.program);
      pass.block?.upload(this.isSoft(spec) ? softSources : sources);
      let unit = 0;
      spec.inputs.forEach((input, i) => {
        const tex = this.inputTexture(input.from);
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        if (pass.samplers[i]) gl.uniform1i(pass.samplers[i], unit);
        unit++;
      });
      if (pass.noise && this.noiseTexture) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, this.noiseTexture);
        gl.uniform1i(pass.noise, unit);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (out) updateMipmaps(gl, out);
      pass.cached = true;
    }
    for (const t of this.targets.values()) if (t instanceof PingPong) t.swap();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.cacheDirty = false;
    this.submitted = { time: this.clock.elapsedMs, progress: ctx.progress, count: ++this.draws, reduced: this.reduced };
    if (this._state === "compiling") this.setState(this.still ? "still" : this.clock.gates.paused ? "paused" : "live");
    if (this.canvas && this.canvas.style.opacity !== "1") this.canvas.style.opacity = "1";
    window.__POTTERY_EFFECTS__?.onDraw?.(this.probeEntry);
    return settling;
  }

  /** Whether a pass reads something that changes per frame (so caching it would freeze it). */
  private dynamic(spec: PassSpec): boolean {
    return spec.block.fields.some((f) => {
      const s = f.source;
      if (s.kind === "ctx") return s.field === "time" || s.field === "pointer" || s.field === "progress" || s.field === "reveal";
      if (s.kind === "extra") return true;
      if (s.kind === "common") return false;
      return this.bound.get(s.layer)?.[s.prop] !== undefined;
    });
  }

  /** A texture that needs no more than the base size: nothing with edges in it, or a field that is scaled down anyway. */
  private isSoft(spec: PassSpec): boolean {
    return spec.target !== "screen" && (!spec.edges || spec.scale < 1);
  }

  private target(spec: PassSpec, history: boolean): Target | PingPong {
    const gl = this.gl!;
    let t = this.targets.get(spec.id);
    if (t) return t;
    const fmt = spec.target === "screen" ? null : spec.target;
    const format = fmt?.format === "rgba16f" && this.floatTargets ? "rgba16f" : "rgba8";
    const [w, h] = passSize(this.isSoft(spec) ? this.softSize : this.size, spec.scale);
    const make = () => createTarget(gl, w, h, format, fmt?.mipmaps ?? false);
    t = history ? new PingPong(make(), make()) : make();
    this.targets.set(spec.id, t);
    if (checkOutOfMemory(gl)) this.fail("out of memory");
    return t;
  }

  private inputTexture(from: string): WebGLTexture | null {
    if (from.startsWith("pre:")) return this.preGl.get(from.slice(4)) ?? this.emptyInput();
    if (from.startsWith("prev:")) {
      const t = this.targets.get(from.slice(5));
      return t instanceof PingPong ? t.read.texture : (t?.texture ?? null);
    }
    const t = this.targets.get(from);
    return t instanceof PingPong ? t.write.texture : (t?.texture ?? null);
  }

  private disposeTargets(): void {
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      for (const t of this.targets.values()) {
        if (t instanceof PingPong) {
          deleteTarget(gl, t.read);
          deleteTarget(gl, t.write);
        } else deleteTarget(gl, t);
      }
    }
    this.targets.clear();
    if (this.active) for (const p of this.active.passes) p.cached = false;
  }

  private runCpu(ctx: CtxValues, tick: FrameTick, requestFrame: () => void): void {
    this.extras.clear();
    const self = this;
    const frame: FrameInfo = {
      requestFrame,
      time: ctx.time,
      frame: this.clock.elapsedMs,
      dt: tick.dt,
      seed: ctx.seed,
      progress: ctx.progress,
      reveal: ctx.reveal,
      // Read through a getter, so the probe can say whether any cpu step follows the pointer.
      get pointer() {
        self.cpuReadPointer = true;
        return ctx.pointer;
      },
      res: ctx.res,
      dark: ctx.dark,
    };
    for (const node of this.layers.values()) {
      const pre = this.pre.get(node.id)?.extra;
      if (!node.effect.cpu) {
        if (pre) this.extras.set(node.id, pre);
        continue;
      }
      const props: Record<string, unknown> = { seed: this.seed };
      for (const name of Object.keys(node.effect.props)) props[name] = this.propValue(node.id, name);
      let state = this.cpuState.get(node.id);
      if (!state) this.cpuState.set(node.id, (state = {}));
      try {
        this.extras.set(node.id, { ...pre, ...(node.effect.cpu(props, frame, state) ?? {}) });
      } catch (error) {
        this.reportError(error);
      }
    }
  }

  private propValue(layer: string, prop: string): unknown {
    const b = this.bound.get(layer)?.[prop];
    if (b !== undefined) return b;
    const node = this.layers.get(layer);
    if (!node) return undefined;
    const schema = node.effect.props[prop];
    let v = prop in node.props ? node.props[prop] : schema?.default;
    const range = propRange(schema);
    if (typeof v === "number" && range) v = Math.min(range[1], Math.max(range[0], v));
    if (typeof v === "number" && schema?.type === "int") v = Math.round(v);
    return v;
  }

  private sources(ctx: CtxValues): ValueSources {
    return {
      ctx,
      prop: (layer, prop) => this.propValue(layer, prop),
      extra: (layer, name) => this.extras.get(layer)?.[name],
      common: (layer, field) => {
        const c = this.layers.get(layer)?.common;
        if (!c) return field === "rotate" ? 0 : 1;
        if (field === "opacity") return Math.min(1, Math.max(0, c.opacity));
        return field === "rotate" ? (c.transform?.rotate ?? 0) : (c.transform?.scale ?? 1);
      },
      options: (layer, prop) => propOptions(this.layers.get(layer)?.effect.props[prop]),
      color: (token) => {
        let c = this.colorCache.get(token);
        if (!c) {
          try {
            c = this.colors.resolve(token, this.container);
          } catch (error) {
            this.reportError(error);
            c = { L: 0, a: 0, b: 0, alpha: 0 };
          }
          this.colorCache.set(token, c);
        }
        return c;
      },
    };
  }

  // ---- sizing -----------------------------------------------------------------------------------------

  private applySize(): void {
    this.sizeDirty = false;
    const m = this.measured;
    if (!m || !this.canvas) return;
    const plan = this.active?.plan;
    const changed = () => {
      this.sizeDirty = true;
      this.clock.invalidate();
    };
    const cap = dprCap(this.nodes);
    const base = fitRatio(m, cap, budget.set(this, desiredPixels(m, cap), changed));
    let full = base;
    if (drawsEdges(plan))
      full = Math.max(base, fitRatio(m, DPR_EDGES, detail.set(this, desiredPixels(m, DPR_EDGES), changed), DETAIL_MAX_SIDE));
    else detail.remove(this);
    this.governor.limit(plan?.tier === "T2" || plan?.tier === "T3" ? MIN_SCALE : 1, base > 0 ? full / base : 1);
    this.budgetScale = full / cappedRatio(m, full > base ? DPR_EDGES : cap);
    const next = sizeAt(m, base * this.governor.scale);
    const soft = this.governor.scale > 1 ? sizeAt(m, base) : next;
    if (soft.width !== this.softSize.width || soft.height !== this.softSize.height) {
      this.disposeTargets();
      this.cacheDirty = true;
    }
    this.softSize = soft;
    if (next.width !== this.size.width || next.height !== this.size.height) {
      this.canvas.width = next.width;
      this.canvas.height = next.height;
      this.disposeTargets();
      this.cacheDirty = true;
    }
    this.size = next;
  }

  private onSize = (m: MeasuredSize): void => {
    this.measured = m;
    this.measureRect();
    this.sizeDirty = true;
    // Where a preprocessed source sits in the canvas moves with the layout.
    if (this.active && this.pre.size) this.runPreprocess();
    this.clock.invalidate();
  };

  private measureRect(): void {
    const r = this.container.getBoundingClientRect();
    this.rect = { left: r.left, top: r.top, width: Math.max(1, r.width), height: Math.max(1, r.height) };
  }

  /** The pointer over this canvas in uv (y up), unclamped; null without a fine pointer on the page. */
  private pointerUv(): [number, number] | null {
    // A still has the pointer only where its request put it (replayStill), and only when the gates below hold.
    if (this.still) return this.stillPoint && this.fine && !this.reduced ? [this.stillPoint[0], this.stillPoint[1]] : null;
    if (!this.fine || this.reduced || !this.uses.pointer) return null;
    const s = pointerSample();
    if (!s.inside || s.version === 0) return null;
    if (s.x < this.rect.left || s.x > this.rect.left + this.rect.width || s.y < this.rect.top || s.y > this.rect.top + this.rect.height) return null;
    return [(s.x - this.rect.left) / this.rect.width, 1 - (s.y - this.rect.top) / this.rect.height];
  }

  // ---- watching ---------------------------------------------------------------------------------------

  private watch(): void {
    const el = this.container;
    const on = (target: EventTarget, type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
      target.addEventListener(type, fn, opts);
      this.cleanups.push(() => target.removeEventListener(type, fn, opts));
    };
    const io = (margin: string, fn: (hit: boolean) => void) => {
      if (typeof IntersectionObserver !== "function") return fn(true);
      const o = new IntersectionObserver((es) => fn(es[es.length - 1].isIntersecting), { rootMargin: margin });
      o.observe(el);
      this.cleanups.push(() => o.disconnect());
    };
    if (!this.still) {
      io("0px", (hit) => this.clock.set({ onScreen: hit }));
      io(NEAR_MARGIN, (hit) => {
        this.near = hit;
        if (hit && !this.gl) this.requestContext();
        else policy.changed(this);
      });
      io(FAR_MARGIN, (hit) => {
        this.far = !hit;
        policy.changed(this);
      });
    }
    if (typeof ResizeObserver === "function") this.cleanups.push(observeSize(el, this.onSize));
    if (typeof document !== "undefined") {
      const vis = () => this.clock.set({ pageVisible: document.visibilityState !== "hidden" });
      on(document, "visibilitychange", vis);
      vis();
    }
    const mq = (query: string, fn: () => void) => {
      if (typeof matchMedia !== "function") return;
      const list = matchMedia(query);
      list.addEventListener?.("change", fn);
      this.cleanups.push(() => list.removeEventListener?.("change", fn));
    };
    const motion = () => {
      const reduced = readReduced(el);
      if (reduced === this.reduced && this.clock.gates.reduced === reduced) return;
      this.reduced = reduced;
      if (reduced) {
        this.cpuState.clear();
        this.disposeTargets();
      }
      this.clock.set({ reduced });
      if (reduced && !this.still && !this.clock.gates.paused) this.clock.seek(this.stillFrame);
      else this.clock.invalidate();
      this.applyRates(this.active?.plan ?? this.pending?.plan ?? null);
      this.notify();
    };
    const theme = () => {
      this.dark = this.readDark();
      this.colorCache.clear();
      this.cacheDirty = true;
      this.clock.invalidate();
    };
    const pointerKind = () => {
      this.fine = isFinePointer();
      this.applyRates(this.active?.plan ?? this.pending?.plan ?? null);
      budget.update();
      detail.update();
    };
    const transparency = () => {
      const next = matches("(prefers-reduced-transparency: reduce)");
      if (next === this.reducedTransparency) return;
      this.reducedTransparency = next;
      if (next) this.host.dataset.reducedTransparency = "";
      else delete this.host.dataset.reducedTransparency;
      if (this.gl) this.replan();
    };
    mq("(forced-colors: active)", () => {
      this.forced = matches("(forced-colors: active)");
      if (this.posterOnly) {
        policy.release(this);
        this.releaseGL(true);
        this.setState("poster");
      } else if (pageFailure() || this.gaveUp || this.compileFailed) this.setState("unavailable");
      else this.requestContext();
    });
    motion();
    theme();
    pointerKind();
    transparency();
    mq("(prefers-reduced-motion: reduce)", motion);
    mq("(prefers-color-scheme: dark)", theme);
    mq("(pointer: coarse)", pointerKind);
    mq("(hover: hover) and (pointer: fine)", pointerKind);
    mq("(prefers-reduced-transparency: reduce)", transparency);
    if (typeof MutationObserver === "function" && typeof document !== "undefined") {
      const mo = new MutationObserver((records) => {
        if (records.some((r) => r.attributeName === "data-motion")) motion();
        if (records.some((r) => r.attributeName === "data-color-scheme")) theme();
      });
      mo.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["data-motion", "data-color-scheme"] });
      this.cleanups.push(() => mo.disconnect());
    }
    try {
      this.cleanups.push(this.colors.watch(el, theme));
    } catch {
      // No theme watcher: the MutationObserver and the color-scheme query above still catch scheme changes.
    }
    // A font that finishes loading moves text: preprocessed text is measured again (and redrawn when its key changes).
    if (typeof document !== "undefined" && "fonts" in document) {
      on(document.fonts as unknown as EventTarget, "loadingdone", () => {
        if (this.active && this.pre.size) this.runPreprocess();
      });
    }
    this.cleanups.push(onSceneLayout((id) => {
      if (this.uses.scroll && !this.clock.gates.paused && (id === this.scene || id === `canvas:${this.id}` || this.bindings.scenes.includes(id))) this.clock.invalidate();
    }));
    // Scroll: only invalidates; the frame reads scrollY once. The canvas's own rect is re-measured here,
    // outside the frame loop, for the pointer's uv.
    on(window, "scroll", () => {
      if (this.uses.pointer && this.fine) {
        this.measureRect();
        if (!this.clock.gates.paused && (this.pointerKnown || this.pointerUv())) this.clock.invalidate();
      }
      if (this.uses.scroll && !this.clock.gates.paused) this.clock.invalidate();
    }, { passive: true });
    const entry = this.probeEntry;
    this.cleanups.push(
      registerProbe({
        entry,
        get contexts() {
          return entry.contexts;
        },
        preview: (frame) => this.preview(frame),
        loseContext: () => this.simulateLoss(),
        restoreContext: () => this.restoreLoss(),
      }),
    );
  }

  /** Frame rate, pointer and scroll subscriptions from the plan's fields and the live bindings. */
  private applyRates(plan: Plan | null): void {
    const fields = plan ? plan.passes.flatMap((p) => p.block.fields) : [];
    const ctxUses = (name: string) => fields.some((f) => f.source.kind === "ctx" && f.source.field === name);

    const usesPointer = (plan?.activity?.pointer ?? ctxUses("pointer")) || this.bindings.kinds.has("pointer");
    const readsProgress = plan?.activity?.progress ?? ctxUses("progress");
    const usesScroll = readsProgress || this.bindings.kinds.has("scroll") || this.bindings.kinds.has("scroll-velocity");
    const interactive = !this.reduced && !this.still;
    this.setUses(interactive && this.fine && usesPointer, interactive && usesScroll, readsProgress);
    const fast = interactive && ((usesPointer && this.fine) || usesScroll);
    this.clock.setFps(fast ? 60 : 30);
  }

  private pointerOff: (() => void) | null = null;
  private sceneOff: (() => void) | null = null;

  private setUses(pointer: boolean, scroll: boolean, readsProgress: boolean): void {
    this.uses = { pointer, scroll };
    if (pointer && !this.pointerOff) {
      this.pointerOff = subscribePointer(() => {
        // One last frame clears the previous position. Ignore movement elsewhere on the page.
        if (!this.clock.gates.paused && (this.pointerKnown || this.pointerUv())) this.clock.invalidate();
      });
    } else if (!pointer && this.pointerOff) {
      this.pointerOff();
      this.pointerOff = null;
    }
    // Ctx.progress and unnamed scroll bindings share the same pass through the viewport.
    const needsOwn = scroll && !this.scene && (readsProgress || this.bindings.scenes.some((s) => s === undefined));
    if (needsOwn && !this.sceneOff) {
      this.sceneOff = registerScene(`canvas:${this.id}`, this.container, "pass");
    } else if (!needsOwn && this.sceneOff) {
      this.sceneOff();
      this.sceneOff = null;
    }
  }

  /** Preview controls never clear a user's pause or run verify's synchronous timing passes. */
  private preview({ mode, time, progress }: PreviewFrame): void {
    if (this.destroyed || this.still && !this.previewStill) return;
    this.previewPoster = mode === "poster";
    this.previewStill = mode === "still";
    this.still = this.previewStill ? { frame: time, progress, pointer: null } : null;
    this.clock.set({ still: this.previewStill });
    if (this.posterOnly) {
      policy.release(this);
      this.releaseGL(true);
      this.setState("poster");
      return;
    }
    this.requestContext();
    this.applyRates(this.active?.plan ?? null);
    this.cpuState.clear();
    this.pointerKnown = false;
    this.introElapsedMs = time;
    this.disposeTargets();
    this.sizeDirty = this.cacheDirty = true;
    this.clock.seek(this.reduced && !this.previewStill ? this.stillFrame : time);
    if (this.active) {
      this.setState("compiling");
      this.settleState();
    }
  }

  private applyTiming(): void {
    const t = stillTiming(this.nodes);
    this.stillFrame = t.frame;
    this.clock.offsetMs = t.offset;
    if (this.still) this.clock.seek(this.still.frame);
    else if (this.reduced && !this.clock.gates.paused) this.clock.seek(this.stillFrame);
    this.host.dataset.tier = highestTier(this.nodes);
  }

  // ---- loss and release -------------------------------------------------------------------------------

  private readonly onLost = (e: Event): void => {
    e.preventDefault();
    if (this.releasing) return;
    const gl = this.gl;
    if (gl) programs.forget(gl);
    this.dropGLState();
    this.clock.set({ ready: false });
    if (this.losses.record(performance.now())) {
      this.gaveUp = true;
      this.failure = { reason: "context-lost", error: null };
      this.setState("unavailable");
      policy.release(this);
    } else {
      this.setState("poster");
    }
  };

  private readonly onRestored = (): void => {
    if (this.gaveUp || this.destroyed || !this.gl) return;
    this.build();
  };

  private restoreLoss(): void {
    const gl = this.gl;
    if (gl?.isContextLost()) gl.getExtension("WEBGL_lose_context")?.restoreContext();
  }

  /**
   * Time a still for verify: the first draw includes the driver's lazy compile (30 ms against 4.7 ms on
   * SwiftShader), so draw once more untimed, then time ten draws, each read back so the GPU has finished.
   */
  private measureStill(gl: WebGL2RenderingContext, tick: FrameTick): void {
    if (!this.active) return;
    const base = this.baselineFor(gl, tick.now);
    // The baseline is still compiling (a driver that compiles in parallel): time the still a frame later.
    if (base === "pending" && this.baselineWaits++ < BASELINE_WAIT_FRAMES) {
      this.clock.invalidate();
      return;
    }
    this.stillMeasured = true;
    const pass = base === "pending" ? null : base;
    const pixel = new Uint8Array(4);
    const timed = (draw: () => void): number => {
      const start = performance.now();
      draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return performance.now() - start;
    };
    const held: FrameTick = { ...tick, dt: 0 };
    const frame = () => void this.draw(gl, held);
    // Untimed first: each program once more, and the baseline's two sizes.
    timed(frame);
    if (pass) {
      timed(() => this.drawBaseline(gl, pass, true));
      timed(() => this.drawBaseline(gl, pass, false));
    }
    const timing = { frame: [] as number[], baseline: [] as number[], sync: [] as number[] };
    // In turn, so each frame has a baseline timed next to it under the same load. The frame goes last: it is what stays on screen.
    for (let i = 0; i < STILL_SAMPLES; i++) {
      if (pass) {
        timing.sync.push(timed(() => this.drawBaseline(gl, pass, true)));
        timing.baseline.push(timed(() => this.drawBaseline(gl, pass, false)));
      }
      timing.frame.push(timed(frame));
    }
    this.frameTimes = timing.frame;
    this.stillTiming = pass ? timing : null;
  }

  /**
   * The baseline pass verify's tier ratio divides by (README, Tiers): a flat gradient with one sin, compiled by
   * the same compiler as any layer, so it carries the same tail (the uniform block, sRGB, premultiplied alpha,
   * the dither). Null when it cannot be had; "pending" while its program compiles.
   */
  private baselineFor(gl: WebGL2RenderingContext, now: number): BaselinePass | "pending" | null {
    if (this.baselinePass) {
      const status = programs.poll(gl, this.baselinePass.entry, now);
      return status === "ready" ? this.baselinePass : status === "failed" ? null : "pending";
    }
    try {
      const plan = peers.planTree([baselineLayer()], this.env());
      const spec = plan.passes[0];
      if (plan.passes.length !== 1 || spec.target !== "screen" || spec.inputs.length) return null;
      const key = `${plan.key}#${spec.id}`;
      const entry = programs.acquire(gl, key, spec.fragment, now);
      const status = programs.poll(gl, entry, now);
      if (status === "failed") {
        programs.release(gl, key);
        return null;
      }
      const pass: BaselinePass = { key, entry, spec, block: null, noise: null };
      this.baselinePass = pass;
      return status === "ready" ? pass : "pending";
    } catch {
      return null;
    }
  }

  /** One draw of the baseline pass to the canvas; `onePixel` draws a single pixel of it. */
  private drawBaseline(gl: WebGL2RenderingContext, pass: BaselinePass, onePixel: boolean): void {
    const m = this.measured;
    if (!m) return;
    const prog = pass.entry.program;
    if (!pass.block) {
      const index = gl.getUniformBlockIndex(prog, "U");
      if (index !== gl.INVALID_INDEX) gl.uniformBlockBinding(prog, index, 0);
      pass.block = new UniformBlock(gl, pass.spec.block);
      pass.noise = gl.getUniformLocation(prog, "u_noise");
      if (pass.noise && !this.noiseTexture) this.noiseTexture = createNoiseTexture(gl);
    }
    const ctx: CtxValues = {
      res: [m.cssWidth, m.cssHeight],
      aspect: m.cssWidth / Math.max(1, m.cssHeight),
      time: this.clock.time,
      seed: this.seed,
      reveal: 1,
      progress: 0,
      pointer: [-1, -1],
      dark: this.dark ? 1 : 0,
      pixelRatio: this.size.pixelRatio,
      renderRes: [this.size.width, this.size.height],
    };
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, onePixel ? 1 : this.size.width, onePixel ? 1 : this.size.height);
    gl.useProgram(prog);
    pass.block.upload(this.sources(ctx));
    if (pass.noise && this.noiseTexture) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.noiseTexture);
      gl.uniform1i(pass.noise, 0);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private simulateLoss(): void {
    const gl = this.gl;
    const ext = gl?.getExtension("WEBGL_lose_context");
    if (!gl || !ext) return;
    ext.loseContext();
    setTimeout(() => {
      if (this.gl === gl && gl.isContextLost() && !this.gaveUp && !this.destroyed) ext.restoreContext();
    }, RESTORE_AFTER_MS);
  }

  /** Forget GL objects without calling GL (the context is gone). */
  private dropGLState(): void {
    this.baselinePass = null;
    if (this.active) for (const p of this.active.passes) p.block = null;
    if (this.pending) for (const p of this.pending.passes) p.block = null;
    this.active = null;
    this.pending = null;
    this.targets.clear();
    this.vao = null;
    this.noiseTexture = null;
    this.emptyTexture = null;
    this.preGl.clear();
    this.fence = null;
    if (this.fenceTimer !== null) clearTimeout(this.fenceTimer);
    this.fenceTimer = null;
    this.size = this.softSize = { width: 0, height: 0, pixelRatio: 0 };
    if (this.canvas) this.canvas.style.opacity = "0";
  }

  /** Give the context back (to the policy, or on unmount): free GL and remove the canvas. */
  private releaseGL(lose: boolean): void {
    const gl = this.gl;
    const canvas = this.canvas;
    this.clock.set({ ready: false });
    budget.remove(this);
    detail.remove(this);
    if (gl && !gl.isContextLost()) {
      if (this.active) this.releasePlan(this.active);
      if (this.pending) this.releasePlan(this.pending);
      if (this.baselinePass) {
        this.baselinePass.block?.dispose();
        programs.release(gl, this.baselinePass.key);
      }
      this.disposeTargets();
      if (this.fence) gl.deleteSync(this.fence.sync);
      for (const tex of this.preGl.values()) gl.deleteTexture(tex);
      if (this.emptyTexture) gl.deleteTexture(this.emptyTexture);
    }
    if (gl) programs.forget(gl);
    this.dropGLState();
    if (canvas) {
      canvas.removeEventListener("webglcontextlost", this.onLost);
      canvas.removeEventListener("webglcontextrestored", this.onRestored);
      this.releasing = true;
      if (lose && gl && !gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
      this.releasing = false;
      canvas.remove();
    }
    this.canvas = null;
    this.gl = null;
  }

  private fail(reason: "compile" | "out of memory", error: ProbeError | null = null): void {
    if (reason === "out of memory") markPageFailure("out-of-memory");
    else this.compileFailed = true;
    this.failure = { reason: reason === "compile" ? "compile" : "out-of-memory", error };
    policy.release(this);
    this.releaseGL(true);
    this.setState("unavailable");
  }

  private readDark(): boolean {
    if (this.colors.isDark) {
      try {
        return this.colors.isDark(this.container);
      } catch {
        // Fall through to the attribute and the media query.
      }
    }
    return schemeIsDark(this.container);
  }

  private reported = new Set<string>();
  private reportError(error: unknown): void {
    const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    if (this.reported.has(text)) return;
    this.reported.add(text);
    console.error(`[effects] ${this.id}:`, error);
  }

  // ---- state ------------------------------------------------------------------------------------------

  private setState(state: CanvasState): void {
    this._state = state;
    if (state !== "live" && state !== "paused" && state !== "still") this.submitted = null;
    this.host.dataset.state = state;
    this.markLive();
    if (this.canvas && state !== "live" && state !== "still" && state !== "paused") this.canvas.style.opacity = "0";
    this.notify();
  }

  private writeAttributes(plan: Plan): void {
    this.host.dataset.passes = String(plan.passes.length);
    this.host.dataset.tier = plan.tier;
    this.notify();
  }

  private notify(): void {
    if (this.destroyed) return;
    const plan = this.active?.plan ?? this.pending?.plan;
    this.onChange?.({
      state: this._state,
      movesOnItsOwn: this.clock.movesOnItsOwn,
      passes: plan?.passes.length ?? 0,
      tier: plan?.tier ?? highestTier(this.nodes),
    });
  }

  private makeProbeEntry(): ProbeCanvas {
    const self = this;
    return {
      id: this.id,
      get state() {
        return self._state;
      },
      get tier() {
        return self.active?.plan.tier ?? highestTier(self.nodes);
      },
      get passes() {
        return self.active?.plan.passes.length ?? 0;
      },
      get cost() {
        return self.active?.plan.cost ?? 0;
      },
      get renderScale() {
        return Math.round(self.budgetScale * self.governor.share * 1000) / 1000;
      },
      get pixels() {
        return self.canvas ? self.canvas.width * self.canvas.height : 0;
      },
      get contexts() {
        return self.gl && !self.gl.isContextLost() ? 1 : 0;
      },
      get compileMs() {
        return Math.round(self.compileMs * 10) / 10;
      },
      get frameMs() {
        if (self.frameTimes.length === 0) return null;
        return Math.round((self.frameTimes.reduce((a, b) => a + b, 0) / self.frameTimes.length) * 10) / 10;
      },
      get rendered() {
        return self.submitted;
      },
      get throttle() {
        return { governor: self.governor.share, budget: self.budgetScale };
      },
      get edges() {
        return drawsEdges(self.active?.plan);
      },
      get timing() {
        return self.stillTiming;
      },
      get idle() {
        return self.clock.idle;
      },
      get pointer() {
        // On a coarse pointer and under reduced motion there is no pointer (a still's too is ignored): the pointer
        // cannot change this canvas, whatever its layers read.
        if (!self.fine || self.reduced) return false;
        if (self.cpuReadPointer || self.bindings.kinds.has("pointer")) return true;
        for (const node of self.layers.values()) if (peers.readsPointer(node.effect) && peers.pointerApplies(node.effect, node.props)) return true;
        return false;
      },
      get layers() {
        return [...self.layers.values()].map((node) => ({
          id: node.id,
          effect: node.effect.name,
          tier: node.effect.tier,
          budget: peers.budgetTier(node.effect, node.props),
          visible: node.common.visible !== false,
        }));
      },
      get warnings() {
        return (self.active?.plan.warnings ?? []).filter((w) => w.cost).map(({ layer, effect, line, column, message }) => ({ layer, effect, line, column, message }));
      },
      get reason() {
        if (self.forced) return "forced-colors";
        if (self.previewPoster) return "preview";
        if (self.textureFailed()) return "texture";
        if (self._state !== "unavailable") return null;
        return self.failure?.reason ?? pageFailure();
      },
      get error() {
        return self._state === "unavailable" ? (self.failure?.error ?? null) : null;
      },
    };
  }
}

/** What it puts on the screen has edges: it renders at the screen's own pixels when the budget allows. */
const drawsEdges = (plan: Plan | undefined): boolean => !!plan?.passes.some((p) => p.edges && p.target === "screen");

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Timed draws of a still, after one untimed warm-up draw. */
const STILL_SAMPLES = 10;
/** Frames a still's timing waits for the baseline's program before it goes without one. */
const BASELINE_WAIT_FRAMES = 120;

interface BaselinePass {
  key: string;
  entry: ProgramEntry;
  spec: PassSpec;
  block: UniformBlock | null;
  noise: WebGLUniformLocation | null;
}

/**
 * The baseline of every cost in the README: a flat gradient with one sin and nothing else an effect would add.
 * Black to white, so it needs no token; what it draws is never shown.
 */
let baselineEffect: ReturnType<typeof peers.defineEffect> | null = null;
function baselineLayer(): LayerNode {
  baselineEffect ??= peers.defineEffect({
    name: "pottery-baseline",
    kind: "generator",
    tier: "T1",
    description: { en: "The pass verify measures every effect against", ko: "verify가 모든 효과의 비용을 견주는 기준 패스" },
    glsl: /* glsl */ `
vec4 effect(Ctx c) {
  return vec4(vec3(clamp(c.uv.y + 0.1 * sin(c.uv.x * 6.0 + c.time), 0.0, 1.0)), 1.0);
}
`,
  });
  return { id: "pottery-baseline", effect: baselineEffect, props: {}, common: { blend: "normal", opacity: 1, visible: true } };
}

function probeError(e: { layer: string; effect: string; line: number; column: number; message: string }): ProbeError {
  return { layer: e.layer, effect: e.effect, line: e.line, column: e.column, message: e.message };
}

export function mountEffect(container: HTMLElement, options: MountOptions): EffectHandle {
  started = true;
  return new EffectMount(container, options);
}
