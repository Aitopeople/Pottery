/**
 * Types shared by the parts of the effects runtime: `defineEffect` and `layer()` (define.ts), the compiler
 * (runtime/compile.ts), the runtime and verify. They follow `design-system/effects/README.md`, "Internal
 * interfaces"; where the README is silent (CtxValues, the `common` uniform source, Plan.warnings) the choice is
 * documented here.
 */

export type Tier = "T0" | "T1" | "T2" | "T3";

/** What a layer reads, and so whether it folds into one shader (README, "Layer kinds"). */
export type Kind = "generator" | "shape" | "pointwise" | "warp" | "gather" | "history";

/** In linear RGB, straight alpha. */
export type Blend = "normal" | "multiply" | "screen" | "overlay" | "soft-light" | "add" | "difference" | "color";

export type MaskMode = "alpha" | "luma" | "invert";

export type Ease = "linear" | "in" | "out" | "in-out";

/** A number or vector prop that lists the binding in `bindable` takes one of these instead of a value. */
export type Binding =
  | { bind: "time"; speed?: number }
  | { bind: "pointer"; axis: "x" | "y" | "xy"; to: readonly [number, number]; smoothing?: number }
  | { bind: "scroll"; scene?: string; from?: readonly [number, number]; to: readonly [number, number]; ease?: Ease }
  | { bind: "intro"; duration?: "fast" | "slow" | number; to: readonly [number, number]; ease?: Ease }
  | { bind: "scroll-velocity"; to: readonly [number, number]; decay?: number };

export type BindingKind = Binding["bind"];

export const BINDING_KINDS: readonly BindingKind[] = ["time", "pointer", "scroll", "intro", "scroll-velocity"];

/** A token variable, e.g. `--color-primary`. Colors only ever come from tokens. */
export type ColorToken = `--${string}`;

export interface RampStop {
  color: ColorToken;
  /** 0–1 along the ramp. */
  at: number;
}

interface PropBase {
  /** Show the control only for this choice of an enum. Does not change the shader or the supplied value. */
  showWhen?: { prop: string; equals: string };
  /** Shown in the spec and to the agent. */
  description?: { en: string; ko: string };
}

/** Bindings and recompiles exclude each other: a bound value changes every frame. */
type Live = { bindable?: readonly BindingKind[]; compileTime?: false; recompile?: undefined };
type CompileTime = { compileTime: true; bindable?: undefined; recompile?: undefined };
type Recompile = { recompile: { crosses: number }; bindable?: undefined; compileTime?: false };

export type NumberPropSpec = PropBase & {
  type: "number";
  default: number;
  range: readonly [number, number];
  step?: number;
} & (Live | CompileTime | Recompile);

export type IntPropSpec = PropBase & {
  type: "int";
  default: number;
  range: readonly [number, number];
} & (Live | CompileTime | Recompile);

export type BooleanPropSpec = PropBase & { type: "boolean"; default: boolean; compileTime?: boolean };

export type EnumPropSpec = PropBase & {
  type: "enum";
  options: readonly [string, ...string[]];
  default: string;
  compileTime?: boolean;
};

export type Vec2PropSpec = PropBase & {
  type: "vec2";
  default: readonly [number, number];
  range?: readonly [number, number];
  bindable?: readonly BindingKind[];
};

export type ColorPropSpec = PropBase & { type: "color"; default: ColorToken };

export type ColorsPropSpec = PropBase & {
  type: "colors";
  default: readonly ColorToken[];
  /** At least 1, at most 8 (the size of the uniform array). */
  min?: number;
  max?: number;
};

export type RampPropSpec = PropBase & {
  type: "ramp";
  default: readonly RampStop[];
  min?: number;
  max?: number;
};

/**
 * The id of a shape layer in the same canvas (README: Shape props). The effect's GLSL calls `p_<name>(c)` for that
 * shape's signed distance in px (1e5 when none is named) and `p_<name>_edge(c)` for its edge gradient, 0 on
 * the outline to 1 deep inside (-1 when the shape has no `edge` function). A material reads a shape with it;
 * a shape unions with another through it. Part of the shader's structure: changing it recompiles.
 */
export type ShapePropSpec = PropBase & { type: "shape"; default?: undefined };

export type PropSpec =
  | ShapePropSpec
  | NumberPropSpec
  | IntPropSpec
  | BooleanPropSpec
  | EnumPropSpec
  | Vec2PropSpec
  | ColorPropSpec
  | ColorsPropSpec
  | RampPropSpec;

export type PropType = PropSpec["type"];

/** A uniform the `cpu` step fills once per frame, sent as `x_<name>`. */
export type ExtraType = "float" | "int" | "vec2" | "vec3" | "vec4" | "float[]" | "int[]" | "vec2[]" | "vec3[]" | "vec4[]";
export interface ExtraSpec {
  type: ExtraType;
  /** Array length, for the `[]` types. */
  size?: number;
}

/** What the `cpu` step is given each frame. */
export interface FrameInfo {
  /** An input-driven CPU step can request one more frame to finish easing. */
  requestFrame?: () => void;
  /** Seconds, wrapped to [0, 1000). */
  time: number;
  frame: number;
  dt: number;
  seed: number;
  progress: number;
  reveal: number;
  pointer: [number, number];
  res: [number, number];
  dark: number;
}

/** What a preprocess step sees: the layer, its props (bindings resolved to their rest value) and the canvas's container. */
export interface PreprocessInput {
  layer: string;
  props: Record<string, unknown>;
  container: HTMLElement;
}

/** One RGBA8 image for a `t_<name>` sampler, bottom row first (as GL reads it). */
export interface PreprocessTexture {
  width: number;
  height: number;
  data: Uint8Array;
}

/**
 * The `preprocess` runtime slot (plan §3.2; README: Preprocess). Work that runs on the CPU once, outside the frame
 * loop, and is cached page-wide: text or an SVG rasterised into a distance field. `measure` is cheap and runs at
 * mount, on resize and when fonts load: it finds the source and says where it sits (`extra`, merged into the
 * layer's `x_<name>` uniforms) and what to make (`key`). `make` runs once per key. Until it resolves the textures
 * read as (1, 0, 0, 0): far outside, for a distance in R.
 */
export interface PreprocessSpec {
  /** Sampled in the GLSL as `t_<name>` with `texture` or `texelFetch`. */
  textures: readonly string[];
  measure(input: PreprocessInput): PreprocessMeasure | null;
  make?(input: PreprocessInput, measured: PreprocessMeasure): Promise<Record<string, PreprocessTexture>>;
}

export interface PreprocessMeasure {
  /** Same key, same textures: the cached result is reused. Omitted: nothing to make (only `extra`). */
  key?: string;
  extra?: Record<string, unknown>;
  /** Gets `data-effect-live` while the canvas draws from it, so a page can hide the DOM copy with CSS. */
  element?: Element;
  /** Anything `make` needs from the measurement (an element, a rect). */
  data?: unknown;
}

/** What `defineEffect` takes. */
export interface EffectSpec {
  /** kebab-case, says what is drawn: `mesh-gradient`. */
  name: string;
  kind: Kind;
  tier: Tier;
  description: { en: string; ko: string };
  /** Free tags the agent filters by. */
  mood?: readonly string[];
  props?: Readonly<Record<string, PropSpec>>;
  /** Standard chunk ids the GLSL may call. Nothing else is included. */
  uses?: readonly string[];
  /**
   * Values that are the same for every pixel, computed once per frame and sent as `x_<name>`. `state` is an
   * object that persists for the layer while it is mounted: a pointer trail keeps its points
   * there.
   */
  cpu?: (props: Record<string, unknown>, frame: FrameInfo, state: Record<string, unknown>) => Record<string, unknown>;
  /** Opt a CPU step into input-driven updates instead of permanent autoplay. */
  cpuInput?: "pointer";
  /**
   * Numeric controls for time-dependent work in both GLSL and the CPU step. When all are literal zero,
   * the layer no longer needs the clock. Other layers, bindings, reveal and input can still request frames.
   * Omit for unconditional animation. Binding values are treated as potentially nonzero.
   */
  timeInputs?: readonly string[];
  /** CPU work done once and cached, read as `t_<name>` textures and `x_<name>` extras. */
  preprocess?: PreprocessSpec;
  extra?: Readonly<Record<string, ExtraSpec>>;
  /** What a `gather` reads, when it is not a full-size texture of the layers below (README: Layer kinds). */
  input?: GatherInput;
  /** One function named `effect` with the kind's signature, plus helpers. */
  glsl: string;
  /** The default still (ms). */
  still?: { frame: number; seed?: number };
  /** Added to every frame, so frame 0 already looks finished. */
  firstFrameOffset?: number;
  /**
   * How a generator appears with the canvas's intro (`Ctx.reveal`, 0→1). The compiler applies it to the layer's
   * result: "alpha" fades it in, "radius" opens it from the centre, "height" raises it from the bottom. Only a
   * generator takes one, and an effect that declares one does not read `c.reveal` itself (that would apply it
   * twice); to place the intro by hand, declare "none" and read `c.reveal`.
   */
  reveal?: Reveal;
  /**
   * The effect draws a different picture in a light theme, in its own GLSL, by reading `c.dark`. "ink": light
   * on dark becomes ink on paper. "own": any other treatment of its own. A declaration the compiler checks
   * against the GLSL (declared without reading `c.dark`, or the other way round, is an error) and the registry
   * item repeats; the runtime changes nothing.
   */
  themes?: { light?: ThemeLook };
  /**
   * A generator that draws light, not paint. In a dark theme its color reaches the page as bright as computed, even
   * where its alpha is low, instead of being covered by that alpha. `themes: { light: "ink" }` implies it; declare it
   * on a light that draws the same in both themes (neon). Shapes, solid fields and grain are not lit.
   */
  lit?: boolean;
  /**
   * The effect draws fine detail that has to stay sharp: dots, lines, letters, hard-edged cells. Its canvas renders at
   * the screen's own resolution (up to DPR 2) as long as the GPU keeps up, instead of the smaller size that is enough
   * for soft fields. A `shape`, and an effect drawn along one, count without it.
   */
  edges?: boolean;
  /**
   * Configurations that weigh less in the page budget than `tier` says. `tier` is how the effect renders and
   * what its most expensive configuration costs; an entry says "with these compile-time props, count the layer
   * as this lower tier" (cost and the one-T2-per-viewport rule). It still renders as its `tier`.
   */
  budgetWhen?: readonly BudgetWhen[];
  /**
   * The configurations in which the effect follows the pointer, when its GLSL reads `c.pointer` only behind a
   * prop (ripple's `follow`). Without it, an effect whose GLSL reads `c.pointer` follows the pointer in every
   * configuration. The probe's `pointer` and verify's `pointer-responds` read it.
   */
  pointerWhen?: readonly PointerWhen[];
}

/**
 * A gather's input. Without it the effect reads one texture of the layers below at the canvas's size, with
 * mipmaps when its GLSL calls `textureLod`: `vec4 effect(Ctx c, sampler2D below)`.
 */
export interface GatherInput {
  /** The size of the texture the layers below render to, of the canvas. Default 1. */
  scale?: 1 | 0.5 | 0.35;
  /**
   * The texture's mip chain. "linear" blends two neighbouring levels on every read; "nearest" reads one level
   * (a fractional LOD rounds), about a third of the cost on a CPU renderer. Default: "linear" when the GLSL calls
   * `textureLod`, else none.
   */
  mipmaps?: MipFilter | false;
  /**
   * "inline": the effect gets this pixel's color below as a value, computed in its own pass, and the texture
   * beside it: `vec4 effect(Ctx c, vec4 below, sampler2D field)`. The image stays sharp whatever the
   * texture's size. The effect may then define `vec4 prefilter(Ctx c, vec4 below)`, applied to every pixel as
   * the texture is written, before its mipmaps are built (a bloom's threshold). Default "texture".
   */
  sharp?: "texture" | "inline";
}
export type MipFilter = "linear" | "nearest";

export type Reveal = "alpha" | "radius" | "height" | "none";
export type ThemeLook = "ink" | "own";

/** One entry of `budgetWhen`: every prop named must be a compile-time prop, and `as` lower than the effect's tier. */
export interface BudgetWhen {
  props: Readonly<Record<string, number | boolean | string>>;
  as: Tier;
}

/** One entry of `pointerWhen`: the props whose values together make the effect follow the pointer. */
export interface PointerWhen {
  props: Readonly<Record<string, number | boolean | string>>;
}

/** What `defineEffect` returns: the spec with its collections filled in, frozen. */
export interface EffectDefinition extends EffectSpec {
  readonly props: Readonly<Record<string, PropSpec>>;
  readonly uses: readonly string[];
  readonly mood: readonly string[];
  readonly extra: Readonly<Record<string, ExtraSpec>>;
}

/** The props every layer has, next to its effect's own. */
export interface LayerCommon {
  blend: Blend;
  /** 0–1. At 1 the compiler leaves out the mix. */
  opacity: number;
  /** `false` hides a layer at no cost; it can still be a mask. */
  visible: boolean;
  /** Another layer's `id`. */
  mask?: string;
  maskMode?: MaskMode;
  /** rotate in degrees around the canvas centre; scale is a factor. Identity makes nothing. */
  transform?: { rotate?: number; scale?: number };
}

export interface LayerNode {
  id: string;
  /** What defineEffect returned. */
  effect: EffectDefinition;
  /** Values or Binding objects, by prop name. A missing prop takes its default. */
  props: Record<string, unknown>;
  common: LayerCommon;
  /** Only to scope an effect to some layers. */
  children?: LayerNode[];
}

export interface CompileEnv {
  /** A coarse pointer: `POTTERY_COARSE` is 1 in the shaders (fbm caps at 3 octaves). */
  coarse: boolean;
  /** `EXT_color_buffer_float`: intermediate targets are RGBA16F; otherwise RGBA8 holding x/(1+x). */
  floatTargets: boolean;
}

/**
 * The per-frame values every Ctx is built from; `{ kind: "ctx" }` uniform fields name one of these. Every
 * pass's block holds all of them as `u_<field>`.
 */
export interface CtxValues {
  /** Canvas size in CSS px. */
  res: [number, number];
  aspect: number;
  /** Seconds, wrapped to [0, 1000). */
  time: number;
  seed: number;
  /** 0→1, the intro binding. */
  reveal: number;
  /** 0→1, the canvas's scroll scene; 0 without one. */
  progress: number;
  /** uv of the smoothed pointer; (-1, -1) when there is none. */
  pointer: [number, number];
  /** 1 in a dark theme. */
  dark: number;
  /** Render px per CSS px of the pass at full scale, after the budgets and the governor. */
  pixelRatio: number;
  /** The full-scale size of the pass in render px: the canvas's, or the base for a soft pass. A pass of scale s renders round(renderRes * s). */
  renderRes: [number, number];
}

export interface UniformField {
  name: string;
  type: "float" | "int" | "vec2" | "vec3" | "vec4";
  /** Array length; every element takes 16 bytes (std140). */
  count?: number;
  /** Bytes from the start of the block. */
  offset: number;
  source:
    | { kind: "ctx"; field: keyof CtxValues }
    /**
     * A prop's value. A `colors` or `ramp` prop has two fields with this source: the vec4[8] array and an int
     * (no count) that takes the list's length.
     */
    | { kind: "prop"; layer: string; prop: string }
    | { kind: "extra"; layer: string; name: string }
    /** Not in the README: a layer's opacity (when not 1) and transform, which are uniforms too. */
    | { kind: "common"; layer: string; field: "opacity" | "rotate" | "scale" };
}

export interface PassSpec {
  /** `p0`, `p1`, … in draw order; the last one is `screen`. */
  id: string;
  /** Complete GLSL ES 3.00 source. */
  fragment: string;
  /** Of the canvas's render size. */
  scale: 1 | 0.5 | 0.35;
  target: "screen" | { format: "rgba16f" | "rgba8"; mipmaps: MipFilter | false };
  /** from: a pass id, or "prev:<pass id>" for history (that pass's previous frame). */
  inputs: { sampler: string; from: string }[];
  /** std140 layout. */
  block: { name: "U"; byteSize: number; fields: UniformField[] };
  /** Below every animated layer: render once and reuse. */
  cacheable: boolean;
  /**
   * A layer with edges draws in this pass or in one it reads, so at full scale it renders at the canvas's size. Any
   * other texture pass keeps to the base size (sizing.ts), and a canvas whose screen pass has none does too.
   */
  edges?: true;
}

/** A problem that does not stop the compile, e.g. a color literal in the GLSL. */
export interface EffectCompileWarning {
  layer: string;
  effect: string;
  /** In the author's `glsl`, from 1; 0 when the problem is not in the GLSL. */
  line: number;
  column: number;
  message: string;
  /** The layer is built to cost more than its tier is meant to. verify reports these (`effect-tier`). */
  cost?: true;
}

export interface Plan {
  /** Structure hash: the program cache key. Never changes with colors, speeds or other uniform values. */
  key: string;
  /** The highest layer tier. */
  tier: Tier;
  /** T0 = 0, T1 = 1, T2 = 3, T3 = 5, summed over the layers that draw or mask. */
  cost: number;
  /** In draw order; the last draws to the screen. */
  passes: PassSpec[];
  /** false: render once, no frame loop. */
  animated: boolean;
  /** Present on compiled plans. Cache invalidation and autonomous playback are separate. */
  activity?: { time: boolean; pointer: boolean; progress: boolean; reveal: boolean };
  /** Not in the README: what verify and the dev console show. */
  warnings: EffectCompileWarning[];
}

/** A layer tree the compiler cannot turn into shaders. `line` is in the author's `glsl` (0: not in the GLSL). */
export class EffectCompileError extends Error {
  readonly layer: string;
  readonly effect: string;
  readonly line: number;
  readonly column: number;

  constructor(info: { layer: string; effect: string; line: number; column: number; message: string }) {
    super(info.message);
    this.name = "EffectCompileError";
    this.layer = info.layer;
    this.effect = info.effect;
    this.line = info.line;
    this.column = info.column;
  }
}
