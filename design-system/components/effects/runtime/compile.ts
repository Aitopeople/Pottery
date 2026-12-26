/**
 * The compiler: a layer tree becomes a plan of GPU passes (README, "How a tree becomes passes" and "Internal
 * interfaces"). Pure: no WebGL. Generators, shapes, pointwise layers, blends and masks fold into one fragment
 * shader; runs of warps fold into one coordinate function. A pass is cut only at a gather, a history layer, a
 * T2 field (rendered at 0.5×), a layer transform and a mask read through warped coordinates.
 */

import {
  EffectCompileError,
  type Blend,
  type CompileEnv,
  type CtxValues,
  type EffectCompileWarning,
  type EffectDefinition,
  type Kind,
  type LayerNode,
  type MipFilter,
  type PassSpec,
  type Plan,
  type PropSpec,
  type Tier,
  type UniformField,
} from "../types";
import { chunkOrder, LOOP_BOUND, LOOP_MAX, loopSteps, readAuthor, renderAuthor, type AuthorCode, type Bound, type StdRegistry } from "./compile-glsl";
import { STD } from "../std/index";

export type { StdRegistry };

const TIER_COST: Record<Tier, number> = { T0: 0, T1: 1, T2: 3, T3: 5 };
const TIER_RANK: Record<Tier, number> = { T0: 0, T1: 1, T2: 2, T3: 3 };
/**
 * The tier a layer counts as in the page budget: the first `budgetWhen` entry whose props all match the
 * layer's (defaults filled in, numbers clamped to the range as the compiler does), else the effect's tier.
 */
export function budgetTier(effect: Pick<EffectDefinition, "tier" | "props" | "budgetWhen">, layerProps: Record<string, unknown>): Tier {
  for (const entry of effect.budgetWhen ?? []) if (propsMatch(effect, layerProps, entry.props)) return entry.as;
  return effect.tier;
}

/**
 * Whether a layer of this effect follows the pointer in its configuration: always without `pointerWhen`, else
 * when one entry's props all match the layer's. A prop bound to anything (its value moves) counts as matching.
 * Says nothing about the GLSL: pair it with `readsPointer`.
 */
export function pointerApplies(effect: Pick<EffectDefinition, "props" | "pointerWhen">, layerProps: Record<string, unknown>): boolean {
  if (!effect.pointerWhen?.length) return true;
  return effect.pointerWhen.some((entry) => propsMatch(effect, layerProps, entry.props, true));
}

/** A layer's prop values against wanted ones: defaults filled in, numbers clamped and rounded as the compiler does. */
function propsMatch(effect: Pick<EffectDefinition, "props">, layerProps: Record<string, unknown>, wanted: Readonly<Record<string, unknown>>, boundMatches = false): boolean {
  return Object.entries(wanted).every(([key, want]) => {
    const spec = effect.props[key];
    let value = layerProps[key] ?? spec?.default;
    if (boundMatches && value !== null && typeof value === "object" && "bind" in (value as object)) return true;
    if (typeof value === "number" && spec && "range" in spec && spec.range) value = Math.min(spec.range[1], Math.max(spec.range[0], value));
    if (typeof value === "number" && spec?.type === "int") value = Math.round(value);
    return value === want;
  });
}

/** Re-evaluate at plan time even when the program key is unchanged. A bound control can start moving later. */
function usesClock({ code, node, tier }: Info): boolean {
  const { effect, props } = node;
  if (!code.reads.has("time") && !(effect.cpu && !effect.cpuInput && tier !== "T0")) return false;
  return !effect.timeInputs || effect.timeInputs.some((key) => !propsMatch(effect, props, { [key]: 0 }));
}

function followsPointer({ code, node }: Info): boolean {
  return (code.readsPointer || node.effect.cpuInput === "pointer") && pointerApplies(node.effect, node.props);
}

/** Whether an effect's GLSL reads `c.pointer`. False for code the compiler cannot read (its error is planTree's to report). */
export function readsPointer(effect: EffectDefinition, std: StdRegistry = STD): boolean {
  try {
    return readAuthor(effect, std).readsPointer;
  } catch {
    return false;
  }
}

/** The standard chunk the compiler calls for a "radius" or "height" reveal, and the mode constant of each. */
const REVEAL_CHUNK = "finish.applyReveal";
const REVEAL_MODE = { radius: "FINISH_REVEAL_RADIUS", height: "FINISH_REVEAL_HEIGHT" } as const;
/** The WebGL2 minimum for MAX_UNIFORM_BLOCK_SIZE. */
export const MAX_BLOCK_BYTES = 16384;
/** The length of every `colors` / `ramp` uniform array. */
const COLOR_SLOTS = 8;
/** The scale a T2 field renders at. */
const FIELD_SCALE = 0.5;

const CTX_FIELDS: [keyof CtxValues, UniformField["type"]][] = [
  ["res", "vec2"],
  ["aspect", "float"],
  ["time", "float"],
  ["seed", "float"],
  ["reveal", "float"],
  ["progress", "float"],
  ["pointer", "vec2"],
  ["dark", "float"],
  ["pixelRatio", "float"],
  ["renderRes", "vec2"],
];

// ---------------------------------------------------------------------------------------------------------
// GLSL the compiler writes into every pass

const CTX_STRUCT = `struct Ctx {
  vec2 uv;        // 0-1 over the canvas, y up, after the warps above this layer
  vec2 px;        // pixel coordinates in CSS px
  vec2 res;       // canvas size in CSS px
  float aspect;
  float time;     // seconds, wrapped to [0, 1000)
  float seed;
  float reveal;   // 0-1, the intro binding
  float progress; // 0-1, the canvas's scroll scene
  vec2 pointer;   // uv of the smoothed pointer; (-1,-1) when there is none
  float dark;     // 1 in a dark theme
  float pixelRatio; // px of this pass per CSS px: gl_FragCoord.xy / c.pixelRatio is in CSS px
};
Ctx pottery_ctx(vec2 uv) {
  return Ctx(uv, uv * u_res, u_res, u_aspect, u_time, u_seed, u_reveal, u_progress, u_pointer, u_dark, u_pixelRatio * POTTERY_PASS_SCALE);
}`;

function prelude(env: CompileEnv): string {
  const decode = env.floatTargets ? "c" : "vec4(c.rgb / max(1.0 - c.rgb, vec3(1.0 / 255.0)), c.a)";
  return `float pottery_ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec3 pottery_srgb(vec3 c) { return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float pottery_coverage(float d) { return clamp(0.5 - d * u_pixelRatio, 0.0, 1.0); }
vec4 pottery_decode(vec4 c) { return ${decode}; }
vec4 pottery_texture(sampler2D s, vec2 uv) { return pottery_decode(texture(s, uv)); }
vec4 pottery_texture(sampler2D s, vec2 uv, float bias) { return pottery_decode(texture(s, uv, bias)); }
vec4 pottery_textureLod(sampler2D s, vec2 uv, float lod) { return pottery_decode(textureLod(s, uv, lod)); }
vec4 pottery_texelFetch(sampler2D s, ivec2 p, int lod) { return pottery_decode(texelFetch(s, p, lod)); }
vec4 pottery_transformed(sampler2D s, vec2 uv, float rotateDeg, float scale) {
  vec2 p = (uv - 0.5) * vec2(u_aspect, 1.0);
  float a = radians(rotateDeg);
  p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p / max(scale, 1e-4);
  vec2 q = p / vec2(u_aspect, 1.0) + 0.5;
  if (any(lessThan(q, vec2(0.0))) || any(greaterThan(q, vec2(1.0)))) return vec4(0.0);
  return pottery_texture(s, q);
}
vec4 pottery_over(vec4 b, vec4 s) { return s + b * (1.0 - s.a); }`;
}

/** The blend modes besides normal, in linear RGB with straight alpha (W3C compositing). */
const BLENDS: Record<Exclude<Blend, "normal">, string> = {
  multiply: "cb * cs",
  screen: "cb + cs - cb * cs",
  overlay: "mix(2.0 * cs * cb, 1.0 - 2.0 * (1.0 - cs) * (1.0 - cb), step(0.5, cb))",
  "soft-light":
    "mix(cb - (1.0 - 2.0 * cs) * cb * (1.0 - cb), cb + (2.0 * cs - 1.0) * (mix(((16.0 * cb - 12.0) * cb + 4.0) * cb, sqrt(cb), step(0.25, cb)) - cb), step(0.5, cs))",
  add: "cb + cs",
  difference: "abs(cb - cs)",
  color: "pottery_clipColor(cs + (pottery_lum(cb) - pottery_lum(cs)))",
};

const BLEND_BASE = `vec3 pottery_straight(vec4 c) { return c.a > 0.0 ? c.rgb / c.a : vec3(0.0); }
vec4 pottery_mixBlend(vec4 b, vec4 s, vec3 B) {
  vec3 cr = (1.0 - b.a) * pottery_straight(s) + b.a * B;
  return vec4(s.a * cr + (1.0 - s.a) * b.rgb, s.a + b.a * (1.0 - s.a));
}`;
const COLOR_HELPERS = `float pottery_lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 pottery_clipColor(vec3 c) {
  float l = pottery_lum(c);
  float n = min(min(c.r, c.g), c.b);
  float x = max(max(c.r, c.g), c.b);
  if (n < 0.0) c = l + (c - l) * l / max(l - n, 1e-5);
  if (x > 1.0) c = l + (c - l) * (1.0 - l) / max(x - l, 1e-5);
  return c;
}`;

/**
 * A lit layer (`isLit`) where nothing lies under it in the canvas, in a dark theme. Its color is light on its way to
 * the page, and the browser adds the canvas to the page in sRGB. Read as coverage, a faint glow (bright color, low
 * alpha) would come out darker than it was computed, and light brighter than its alpha would be cut to grey. So its
 * alpha rises to the brightest channel as the page will show it, and its color is rewritten to encode back to exactly
 * the light. Over an opaque layer (`under` = 1) light still adds in linear RGB. Applied before mask and opacity, which
 * then fade it like anything else. The half level above the brightest channel is room for the output dither.
 * `pottery_litScreen` is the same light written straight to the screen, for a canvas with nothing over it: encoded once
 * instead of three times (about one baseline pass on SwiftShader).
 */
const LIT = `vec3 pottery_linear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
float pottery_litAlpha(vec3 shown, float a) {
  float peak = max(shown.r, max(shown.g, shown.b));
  return clamp(max(a, peak + min(peak, 0.5 / 255.0)), 0.0, 1.0);
}
vec4 pottery_lit(vec4 s, float under) {
  if (u_dark < 0.5) return s;
  vec3 shown = pottery_srgb(clamp(s.rgb, 0.0, 1.0));
  float a = pottery_litAlpha(shown, s.a);
  vec4 page = a > 0.0 ? vec4(pottery_linear(shown / a) * a, a) : vec4(0.0);
  return mix(page, s, clamp(under, 0.0, 1.0));
}
vec4 pottery_litScreen(vec4 s) {
  if (u_dark < 0.5) return pottery_encode(s);
  vec3 shown = pottery_srgb(clamp(s.rgb, 0.0, 1.0));
  return vec4(shown, pottery_litAlpha(shown, s.a));
}`;

/** Linear premultiplied to what the browser composites: sRGB, premultiplied. */
const ENCODE = `vec4 pottery_encode(vec4 c) {
  float a = clamp(c.a, 0.0, 1.0);
  return vec4(pottery_srgb(clamp(c.a > 0.0 ? c.rgb / c.a : vec3(0.0), 0.0, 1.0)) * a, a);
}`;

const blendFn = (mode: Blend) => (mode === "normal" ? "pottery_over" : `pottery_blend_${mode.replace("-", "_")}`);

function blendSource(mode: Exclude<Blend, "normal">): string {
  const clamp = mode === "soft-light" || mode === "overlay";
  const cb = clamp ? "clamp(pottery_straight(b), 0.0, 1.0)" : "pottery_straight(b)";
  const cs = clamp ? "clamp(pottery_straight(s), 0.0, 1.0)" : "pottery_straight(s)";
  return `vec4 ${blendFn(mode)}(vec4 b, vec4 s) {
  vec3 cb = ${cb};
  vec3 cs = ${cs};
  return pottery_mixBlend(b, s, ${BLENDS[mode]});
}`;
}

/** The last line of every screen pass: ±0.5/255 interleaved-gradient-noise dither, which cannot be turned off. */
export const DITHER_LINE = "pottery_out.rgb = clamp(pottery_out.rgb + (pottery_ign(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, pottery_out.a);";

// ---------------------------------------------------------------------------------------------------------
// The tree

interface Info {
  node: LayerNode;
  /** Depth-first position: names the layer in the GLSL (`l3_`) and its #line source number (index + 1). */
  index: number;
  prefix: string;
  kind: Kind;
  /** How it renders (a T2 generator is a half-resolution field) and its loop bound. */
  tier: Tier;
  /** What it counts as in the page budget: `tier`, or lower for a configuration in `budgetWhen`. */
  budget: Tier;
  /** The intro the compiler applies to its result; "none" for everything but a generator that declares one. */
  reveal: "alpha" | "radius" | "height" | "none";
  code: AuthorCode;
  children?: Info[];
  /** Shape props: the shape layer each one names, or null when it names none. */
  refs: Map<string, Info | null>;
  /** Changes over time or input: reads c.time/pointer/progress/reveal, is revealed, has a binding, or a cpu step. */
  changes: boolean;
}

const isBinding = (v: unknown): v is { bind: string } => typeof v === "object" && v !== null && !Array.isArray(v) && typeof (v as { bind?: unknown }).bind === "string";

/** Its dark picture is light, not paint: declared with `lit`, or by a light theme that turns the light into ink. */
const isLit = (L: Info) => L.kind === "generator" && (L.node.effect.lit === true || L.node.effect.themes?.light === "ink");
const visible = (L: Info) => L.node.common.visible !== false;
const hasTransform = (L: Info) => {
  const t = L.node.common.transform;
  return !!t && ((t.rotate ?? 0) % 360 !== 0 || (t.scale ?? 1) !== 1);
};
/** A T2 generator renders at 0.5× into its own target and is composited at full resolution. */
const lowRes = (L: Info) => L.tier === "T2" && L.kind === "generator";
/** Draws an image of its own (not a change of what is below). */
const selfContained = (L: Info) => L.kind === "generator" || L.kind === "shape" || !!L.children;

function glslFloat(n: number): string {
  if (!Number.isFinite(n)) throw new Error(`not a finite number: ${n}`);
  const s = String(n);
  return /[.eE]/.test(s) ? s : `${s}.0`;
}

const clampTo = (v: number, r: readonly [number, number]) => Math.min(r[1], Math.max(r[0], v));

/** cyrb53: a 53-bit string hash, as hex. */
function hash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
}

// ---------------------------------------------------------------------------------------------------------
// Passes while they are being built

interface UV {
  expr: string;
  /** Not the pass's own coordinates: a warp above changed them. */
  warped: boolean;
}
const ROOT: UV = { expr: "pottery_uv", warped: false };

class PassBuilder {
  readonly code = new Set<Info>();
  readonly commons = new Map<Info, Set<"opacity" | "rotate" | "scale">>();
  readonly inputs: { pass: PassBuilder; prev: boolean; sampler: string }[] = [];
  readonly lines: string[] = [];
  readonly blends = new Set<Blend>();
  /** A lit layer is composited here, so the pass needs `pottery_lit`. */
  lit = false;
  /** The first layer, when it is lit: its lines start at `from`. If the pass ends with it, it goes straight to the screen. */
  first: { from: number; out: string; img: string; k: string } | null = null;
  /** Standard chunks the compiler's own lines call, beside the layers' `uses`. */
  readonly chunks = new Set<string>();
  out = "vec4(0.0)";
  id = "";
  private n = 0;
  readonly kind: "screen" | "texture" | "history";
  readonly scale: 1 | 0.5 | 0.35;
  mipmaps: MipFilter | false;

  constructor(kind: "screen" | "texture" | "history", scale: 1 | 0.5 | 0.35, mipmaps: MipFilter | false) {
    this.kind = kind;
    this.scale = scale;
    this.mipmaps = mipmaps;
  }

  v(type: string, expr: string): string {
    const name = `v${this.n++}`;
    this.lines.push(`  ${type} ${name} = ${expr};`);
    return name;
  }

  input(pass: PassBuilder, prev = false): string {
    const found = this.inputs.find((i) => i.pass === pass && i.prev === prev);
    if (found) return found.sampler;
    const sampler = `s${this.inputs.length}`;
    this.inputs.push({ pass, prev, sampler });
    return sampler;
  }

  common(L: Info, field: "opacity" | "rotate" | "scale"): string {
    let set = this.commons.get(L);
    if (!set) this.commons.set(L, (set = new Set()));
    set.add(field);
    return `${L.prefix}c_${field}`;
  }
}

// ---------------------------------------------------------------------------------------------------------
// planTree

/**
 * Turn a layer tree (bottom to top) into passes. Throws EffectCompileError, with the line in the author's
 * GLSL where there is one. `std` defaults to the standard chunks; tests pass a small registry.
 */
export function planTree(layers: LayerNode[], env: CompileEnv, std: StdRegistry = STD): Plan {
  const warnings: EffectCompileWarning[] = [];
  const byId = new Map<string, Info>();
  const ordered: Info[] = [];

  const build = (nodes: LayerNode[]): Info[] =>
    nodes.map((node) => {
      const effect = node.effect;
      const err = (message: string, line = 0, column = 0) => new EffectCompileError({ layer: node.id, effect: effect.name, line, column, message });
      if (byId.has(node.id)) throw err(`two layers have the id "${node.id}"`);
      let code: AuthorCode;
      try {
        code = readAuthor(effect, std);
      } catch (e) {
        if (e instanceof EffectCompileError) throw err(e.message, e.line, e.column);
        throw err(e instanceof Error ? e.message : String(e));
      }
      const index = ordered.length;
      const reveal = effect.kind === "generator" ? (effect.reveal ?? "none") : "none";
      if (reveal !== "none" && reveal !== "alpha" && !std[REVEAL_CHUNK]) throw err(`reveal "${reveal}" needs the standard chunk ${REVEAL_CHUNK}`);
      const info: Info = { node, index, prefix: `l${index}_`, kind: effect.kind, tier: effect.tier, budget: budgetTier(effect, node.props), reveal, code, refs: new Map(), changes: false };
      byId.set(node.id, info);
      ordered.push(info);
      for (const w of code.warnings) warnings.push({ ...w, layer: node.id });
      const common = node.common;
      if (node.children?.length) {
        if (effect.kind === "generator" || effect.kind === "shape") throw err(`a ${effect.kind} draws on its own and takes no children`);
        info.children = build(node.children);
      }
      if (effect.kind === "warp" && !info.children && common.blend !== "normal")
        throw err(`a warp moves what is below it; blend "${common.blend}" applies only to a warp with children`);
      if (hasTransform(info) && !selfContained(info))
        throw err(`a transform needs a layer that draws an image of its own: a generator, a shape, or a layer with children`);
      if (!(common.opacity >= 0 && common.opacity <= 1)) throw err(`opacity must be from 0 to 1, not ${common.opacity}`);
      let bound = false;
      for (const [name, value] of Object.entries(node.props)) {
        const spec = effect.props[name] as (PropSpec & { bindable?: readonly string[]; compileTime?: boolean; recompile?: unknown }) | undefined;
        if (!spec) {
          if (value !== undefined) warnings.push({ layer: node.id, effect: effect.name, line: 0, column: 0, message: `"${name}" is not a prop of ${effect.name}; it is ignored` });
          continue;
        }
        if (spec.type === "shape") {
          if (typeof value !== "string") throw err(`prop "${name}" names a shape layer by its id`);
          continue;
        }
        if (isBinding(value)) {
          if (!spec.bindable?.includes(value.bind)) throw err(`prop "${name}" takes no "${value.bind}" binding${spec.bindable?.length ? ` (it takes ${spec.bindable.join(", ")})` : ""}`);
          bound = true;
        } else if (spec.compileTime || spec.recompile) {
          const ok = spec.type === "boolean" ? typeof value === "boolean" : spec.type === "enum" ? spec.options.includes(value as string) : typeof value === "number" && Number.isFinite(value);
          if (!ok) throw err(`prop "${name}" is part of the shader's source and needs a ${spec.type === "enum" ? `value from ${spec.options.join(", ")}` : spec.type}`);
        }
      }
      info.changes = usesClock(info) || followsPointer(info) || code.reads.has("progress") || code.reads.has("reveal") || reveal !== "none" || bound;
      checkLoops(info, warnings);
      return info;
    });

  const roots = build(layers);

  for (const L of ordered) {
    const id = L.node.common.mask;
    if (id === undefined) continue;
    const S = byId.get(id);
    const err = (message: string) => new EffectCompileError({ layer: L.node.id, effect: L.node.effect.name, line: 0, column: 0, message });
    if (!S) throw err(`mask "${id}" names no layer`);
    if (S === L) throw err("a layer cannot mask itself");
    if ((S.kind !== "generator" && S.kind !== "shape") || S.children) throw err(`mask "${id}" must be a generator or a shape`);
  }

  // Shape props: the layer each names must be a shape without a transform, and no chain of them may loop.
  for (const L of ordered) {
    for (const [name, spec] of Object.entries(L.node.effect.props)) {
      if (spec.type !== "shape" || !L.code.props.has(name)) continue;
      const id = L.node.props[name] as string | undefined;
      const err = (message: string) => new EffectCompileError({ layer: L.node.id, effect: L.node.effect.name, line: 0, column: 0, message });
      if (id === undefined) {
        L.refs.set(name, null);
        continue;
      }
      const S = byId.get(id);
      if (!S) throw err(`prop "${name}" names no layer "${id}"`);
      if (S === L) throw err(`prop "${name}" names the layer itself`);
      if (S.kind !== "shape") throw err(`prop "${name}" names "${id}", a ${S.kind}; it takes a shape`);
      if (hasTransform(S)) throw err(`prop "${name}" names "${id}", which has a transform; read the shape without one`);
      L.refs.set(name, S);
    }
  }
  const refsOf = (L: Info): Info[] => [...L.refs.values()].filter((S): S is Info => S !== null);
  for (const L of ordered) {
    const walk = (X: Info, path: Info[]): void => {
      for (const S of refsOf(X)) {
        if (S === L || path.includes(S))
          throw new EffectCompileError({ layer: L.node.id, effect: L.node.effect.name, line: 0, column: 0, message: `shape props loop: ${[L, ...path, S].map((i) => i.node.id).join(" → ")}` });
        walk(S, [...path, S]);
      }
    };
    walk(L, []);
  }

  // Emission ------------------------------------------------------------------------------------------------
  const passes: PassBuilder[] = [];
  const fieldPasses = new Map<Info, PassBuilder>();
  const imagePasses = new Map<Info, PassBuilder>();
  const maskPasses = new Map<Info, PassBuilder>();
  const ctx = (uv: UV) => `pottery_ctx(${uv.expr})`;

  const finish = (p: PassBuilder, out: string) => {
    p.out = out;
    passes.push(p);
    return p;
  };

  const texturePass = (list: Info[], k: number, mipmaps: MipFilter | boolean, scale: 1 | 0.5 | 0.35 = 1): PassBuilder => {
    const p = new PassBuilder("texture", scale, mipmaps === true ? "linear" : mipmaps);
    return finish(p, stack(p, list, k, ROOT));
  };

  /**
   * A gather over the layers list[0..k): its result, and the color below it for its opacity, mask and blend.
   * Without `input.sharp: "inline"` the layers below render to one texture (the canvas's size unless `input.scale`
   * says less) and the effect reads it. With it, they are drawn twice: folded into this pass for the color at
   * this pixel, and again into a texture of `input.scale` that goes through the effect's `prefilter`. When they
   * cannot be folded in (a gather among them: one pass holds one gather), they render to a full-size texture
   * first and both read that: the same picture for one more pass.
   */
  const gather = (p: PassBuilder, L: Info, list: Info[], k: number, uv: UV): { out: string; below: () => string } => {
    const input = L.node.effect.input;
    const scale = input?.scale ?? 1;
    const mip: MipFilter | false = input?.mipmaps ?? (L.code.usesLod ? "linear" : false);
    p.code.add(L);
    if (input?.sharp !== "inline") {
      const s = p.input(texturePass(list, k, mip, scale));
      return { out: p.v("vec4", `${L.prefix}effect(${ctx(uv)}, ${s})`), below: () => p.v("vec4", `pottery_texture(${s}, ${uv.expr})`) };
    }
    const field = new PassBuilder("texture", scale, mip);
    let below: string;
    let stored: string;
    if (!inlineGather(list, k)) {
      below = stack(p, list, k, uv);
      stored = stack(field, list, k, ROOT);
    } else {
      const full = texturePass(list, k, false);
      below = p.v("vec4", `pottery_texture(${p.input(full)}, ${uv.expr})`);
      stored = field.v("vec4", `pottery_texture(${field.input(full)}, ${ROOT.expr})`);
      warnings.push({
        layer: L.node.id,
        effect: L.node.effect.name,
        line: 0,
        column: 0,
        message: `the layers below hold a gather, so they render to a texture before ${L.node.effect.name} can read them: one pass more than over layers that fold into its own`,
      });
    }
    if (L.code.hasPrefilter) {
      field.code.add(L);
      stored = field.v("vec4", `${L.prefix}prefilter(${ctx(ROOT)}, ${stored})`);
    }
    finish(field, stored);
    return { out: p.v("vec4", `${L.prefix}effect(${ctx(uv)}, ${below}, ${p.input(field)})`), below: () => below };
  };

  const historyPass = (L: Info, below: PassBuilder): PassBuilder => {
    const p = new PassBuilder("history", 1, false);
    const s = p.input(below);
    const prev = p.input(p, true);
    p.code.add(L);
    return finish(p, p.v("vec4", `${L.prefix}effect(${ctx(ROOT)}, ${s}, ${prev})`));
  };

  const fieldPass = (L: Info): PassBuilder => {
    let p = fieldPasses.get(L);
    if (!p) {
      p = new PassBuilder("texture", FIELD_SCALE, false);
      fieldPasses.set(L, finish(p, imageInline(p, L, ROOT)));
    }
    return p;
  };

  /** The layer's own image at the pass's coordinates, for a transform to resample. */
  const imagePass = (L: Info): PassBuilder => {
    let p = imagePasses.get(L);
    if (!p) {
      p = new PassBuilder("texture", lowRes(L) ? FIELD_SCALE : 1, false);
      imagePasses.set(L, finish(p, imageInline(p, L, ROOT)));
    }
    return p;
  };

  const maskPass = (S: Info): PassBuilder => {
    if (lowRes(S) && !hasTransform(S)) return fieldPass(S);
    let p = maskPasses.get(S);
    if (!p) {
      p = new PassBuilder("texture", 1, false);
      maskPasses.set(S, finish(p, image(p, S, ROOT)));
    }
    return p;
  };

  /** Whether the visible layers of list[0..k) put a gather's code into the current pass. */
  const inlineGather = (list: Info[], k: number): boolean => {
    for (let j = k - 1; j >= 0; j--) {
      const L = list[j];
      if (!visible(L) || hasTransform(L) || lowRes(L)) continue;
      if (L.kind === "history" && !L.children) return false;
      if (L.kind === "gather") return true;
      if (L.kind === "pointwise" && L.children && inlineGather(L.children, L.children.length)) return true;
    }
    return false;
  };

  /** The mask factor for L at uv, or "" without a mask. */
  const mask = (p: PassBuilder, L: Info, uv: UV): string => {
    const id = L.node.common.mask;
    if (id === undefined) return "";
    const S = byId.get(id)!;
    const img = uv.warped ? p.v("vec4", `pottery_texture(${p.input(maskPass(S))}, ${uv.expr})`) : image(p, S, uv);
    const mode = L.node.common.maskMode ?? "alpha";
    const expr = mode === "alpha" ? `${img}.a` : mode === "invert" ? `1.0 - ${img}.a` : `clamp(dot(${img}.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0)`;
    return p.v("float", expr);
  };

  /** Opacity times mask, or "" when both are 1. */
  const strength = (p: PassBuilder, L: Info, uv: UV): string => {
    const m = mask(p, L, uv);
    const o = L.node.common.opacity < 1 ? p.common(L, "opacity") : "";
    return [m, o].filter(Boolean).join(" * ");
  };

  const warpUv = (p: PassBuilder, W: Info, uv: UV, withStrength: boolean): UV => {
    p.code.add(W);
    let out = p.v("vec2", `${W.prefix}effect(${ctx(uv)}, ${uv.expr})`);
    const k = withStrength ? strength(p, W, uv) : "";
    if (k) out = p.v("vec2", `mix(${uv.expr}, ${out}, ${k})`);
    return { expr: out, warped: true };
  };

  /** A self-contained layer's image (premultiplied), before its mask, opacity and blend. */
  const image = (p: PassBuilder, L: Info, uv: UV): string => {
    if (hasTransform(L)) {
      const s = p.input(imagePass(L));
      return p.v("vec4", `pottery_transformed(${s}, ${uv.expr}, ${p.common(L, "rotate")}, ${p.common(L, "scale")})`);
    }
    if (lowRes(L)) return p.v("vec4", `pottery_texture(${p.input(fieldPass(L))}, ${uv.expr})`);
    return imageInline(p, L, uv);
  };

  const imageInline = (p: PassBuilder, L: Info, uv: UV): string => {
    const kids = L.children ?? [];
    switch (L.kind) {
      case "generator": {
        p.code.add(L);
        const img = p.v("vec4", `${L.prefix}effect(${ctx(uv)})`);
        // The canvas's intro, applied here so every use of the layer (drawn, as a mask, through a transform)
        // appears with it. Premultiplied, so all four channels are scaled.
        if (L.reveal === "none") return img;
        if (L.reveal === "alpha") return p.v("vec4", `${img} * u_reveal`);
        p.chunks.add(REVEAL_CHUNK);
        return p.v("vec4", `finish_applyReveal(${img}, u_reveal, ${REVEAL_MODE[L.reveal]}, ${uv.expr}, u_aspect)`);
      }
      case "shape":
        p.code.add(L);
        return p.v("vec4", `vec4(pottery_coverage(${L.prefix}effect(${ctx(uv)})))`);
      case "pointwise": {
        const below = stack(p, kids, kids.length, uv);
        p.code.add(L);
        return p.v("vec4", `${L.prefix}effect(${ctx(uv)}, ${below})`);
      }
      case "warp": {
        const wuv = warpUv(p, L, uv, false);
        if (inlineGather(kids, kids.length)) return p.v("vec4", `pottery_texture(${p.input(texturePass(kids, kids.length, false))}, ${wuv.expr})`);
        return stack(p, kids, kids.length, wuv);
      }
      case "gather":
        return gather(p, L, kids, kids.length, uv).out;
      case "history": {
        const H = historyPass(L, texturePass(kids, kids.length, L.code.usesLod));
        return p.v("vec4", `pottery_texture(${p.input(H)}, ${uv.expr})`);
      }
    }
  };

  /** Put a self-contained layer's image over what is below. */
  const compose = (p: PassBuilder, L: Info, below: string, img: string, uv: UV): string => {
    const k = strength(p, L, uv);
    const bare = below === "vec4(0.0)";
    const from = p.lines.length;
    const drawn = img;
    // Only straight on the canvas: inside a group, what lies under the group is not known here.
    if (isLit(L) && roots.includes(L)) {
      p.lit = true;
      img = p.v("vec4", `pottery_lit(${img}, ${bare ? "0.0" : `${below}.a`})`);
    }
    const s = k ? p.v("vec4", `${img} * ${k}`) : img;
    const mode = L.node.common.blend;
    if (mode === "normal" && bare) {
      if (img !== drawn) p.first = { from, out: s, img: drawn, k };
      return s;
    }
    p.blends.add(mode);
    return p.v("vec4", `${blendFn(mode)}(${below}, ${s})`);
  };

  /** A layer that changes what is below (pointwise, gather, history): its result replaces it. */
  const replace = (p: PassBuilder, L: Info, below: () => string, out: string, uv: UV): string => {
    const k = strength(p, L, uv);
    const mode = L.node.common.blend;
    if (mode === "normal") return k ? p.v("vec4", `mix(${below()}, ${out}, ${k})`) : out;
    p.blends.add(mode);
    return p.v("vec4", `${blendFn(mode)}(${below()}, ${k ? `${out} * ${k}` : out})`);
  };

  /** The composite of the visible layers list[0..k) at uv, written into pass p. */
  const stack = (p: PassBuilder, list: Info[], k: number, uv: UV): string => {
    let j = k - 1;
    while (j >= 0 && !visible(list[j])) j--;
    if (j < 0) return "vec4(0.0)";
    const L = list[j];
    if (selfContained(L)) {
      const below = stack(p, list, j, uv);
      return compose(p, L, below, image(p, L, uv), uv);
    }
    switch (L.kind) {
      case "warp": {
        // A run of warps folds into one coordinate function; the layers below are drawn at its result.
        let u = uv;
        let low = j;
        for (let q = j; ; ) {
          u = warpUv(p, list[q], u, true);
          low = q;
          let r = q - 1;
          while (r >= 0 && !visible(list[r])) r--;
          if (r < 0 || list[r].kind !== "warp" || list[r].children) break;
          q = r;
        }
        // A gather's neighbour reads cannot move with the warp: what is below renders first.
        if (inlineGather(list, low)) return p.v("vec4", `pottery_texture(${p.input(texturePass(list, low, false))}, ${u.expr})`);
        return stack(p, list, low, u);
      }
      case "pointwise": {
        const below = stack(p, list, j, uv);
        p.code.add(L);
        const out = p.v("vec4", `${L.prefix}effect(${ctx(uv)}, ${below})`);
        return replace(p, L, () => below, out, uv);
      }
      case "gather": {
        const g = gather(p, L, list, j, uv);
        return replace(p, L, g.below, g.out, uv);
      }
      case "history": {
        const T = texturePass(list, j, L.code.usesLod);
        const out = p.v("vec4", `pottery_texture(${p.input(historyPass(L, T))}, ${uv.expr})`);
        return replace(p, L, () => p.v("vec4", `pottery_texture(${p.input(T)}, ${uv.expr})`), out, uv);
      }
      default:
        throw new Error(`unreachable: ${L.kind}`);
    }
  };

  const screen = new PassBuilder("screen", 1, false);
  finish(screen, stack(screen, roots, roots.length, ROOT));

  // Ids in draw order; the last pass draws to the screen.
  passes.forEach((p, i) => (p.id = i === passes.length - 1 ? "screen" : `p${i}`));

  // A layer that reads a shape's distance brings that shape's code into its pass.
  for (const p of passes) {
    const todo = [...p.code];
    while (todo.length)
      for (const S of refsOf(todo.pop()!))
        if (!p.code.has(S)) {
          p.code.add(S);
          todo.push(S);
        }
  }

  const used = new Set<Info>();
  for (const p of passes) for (const L of p.code) used.add(L);
  const cacheable = new Map<PassBuilder, boolean>();
  const isCacheable = (p: PassBuilder): boolean => {
    let c = cacheable.get(p);
    if (c === undefined) {
      c = p.kind !== "screen" && ![...p.code].some((L) => L.changes) && p.inputs.every((i) => !i.prev && isCacheable(i.pass));
      cacheable.set(p, c);
    }
    return c;
  };

  const edged = (L: Info): boolean => L.kind === "shape" || L.node.effect.edges === true || refsOf(L).length > 0;
  const hasEdges = (p: PassBuilder): boolean => [...p.code].some(edged) || p.inputs.some((i) => !i.prev && hasEdges(i.pass));

  const specs: PassSpec[] = passes.map((p) => ({
    id: p.id,
    fragment: "",
    scale: p.scale,
    target: p.kind === "screen" ? "screen" : { format: env.floatTargets ? "rgba16f" : "rgba8", mipmaps: p.mipmaps },
    inputs: [
      ...p.inputs.map((i) => ({ sampler: i.sampler, from: i.prev ? `prev:${i.pass.id}` : i.pass.id })),
      // Preprocess textures, "pre:<layer id>:<name>": made on the CPU by the layer's preprocess step.
      ...[...p.code]
        .sort((a, b) => a.index - b.index)
        .flatMap((L) => [...L.code.textures].map((t) => ({ sampler: `${L.prefix}t_${t}`, from: `pre:${L.node.id}:${t}` }))),
    ],
    block: { name: "U", byteSize: 0, fields: [] },
    cacheable: isCacheable(p),
    ...(hasEdges(p) && { edges: true as const }),
  }));
  passes.forEach((p, i) => {
    const { fragment, block } = writePass(p, env, std);
    specs[i].fragment = fragment;
    specs[i].block = block;
  });

  let tier: Tier = "T0";
  let cost = 0;
  for (const L of used) {
    // The cost follows the budget tier (a configuration may weigh less than it renders); `tier` is how it renders.
    cost += TIER_COST[L.budget];
    if (TIER_RANK[L.tier] > TIER_RANK[tier]) tier = L.tier;
  }
  // A preprocess input is keyed without its layer id: its sampler name already says where it goes.
  const inputKey = (i: { sampler: string; from: string }) => `${i.sampler}<${i.from.startsWith("pre:") ? "pre" : i.from}`;
  const key = hash(specs.map((s) => `${s.id}|${s.scale}|${s.edges ? "edges" : ""}|${JSON.stringify(s.target)}|${s.inputs.map(inputKey).join(",")}|${s.fragment}`).join("\n"));
  const activity = { time: false, pointer: false, progress: false, reveal: false };
  for (const layer of used) {
    const { code, reveal } = layer;
    activity.time ||= usesClock(layer);
    activity.pointer ||= followsPointer(layer);
    activity.progress ||= code.reads.has("progress");
    activity.reveal ||= code.reads.has("reveal") || reveal !== "none";
  }
  return { key, tier, cost, passes: specs, activity, animated: [...used].some((L) => L.changes), warnings };
}

// ---------------------------------------------------------------------------------------------------------
// Loops

function checkLoops(L: Info, warnings: EffectCompileWarning[]): void {
  const { code, node } = L;
  const def = node.effect;
  const resolve = (b: Bound): number | undefined => {
    if ("value" in b) return b.value;
    if (code.consts.has(b.name)) return code.consts.get(b.name);
    const m = /^p_([A-Za-z0-9]+)$/.exec(b.name);
    const spec = m ? def.props[m[1]] : undefined;
    if (spec && (spec.type === "int" || spec.type === "number") && "compileTime" in spec && spec.compileTime) {
      const v = node.props[m![1]];
      return clampTo(typeof v === "number" ? v : spec.default, spec.range);
    }
    return undefined;
  };
  const limit = LOOP_BOUND[def.tier];
  const steps = code.loops.map((l) => loopSteps(l, resolve));
  code.loops.forEach((l, i) => {
    const own = steps[i];
    const err = (message: string) => new EffectCompileError({ layer: node.id, effect: def.name, line: l.tok.line, column: l.tok.col, message });
    if (typeof own === "string") throw err(own);
    const chain = [...l.parents.map((p) => steps[p] as number), own];
    const total = chain.reduce((a, b) => a * b, 1);
    const runs = `this loop runs ${total} steps${chain.length > 1 ? ` (${chain.join(" × ")})` : ""}`;
    if (total > LOOP_MAX) throw err(`${runs}; no effect may run more than ${LOOP_MAX}`);
    if (total > limit) warnings.push({ layer: node.id, effect: def.name, line: l.tok.line, column: l.tok.col, cost: true, message: `${runs}; a ${def.tier} effect is meant to stay within ${limit}. Use fewer steps or declare a higher tier` });
  });
}

// ---------------------------------------------------------------------------------------------------------
// Writing a pass

interface Field extends UniformField {
  decl: string;
}

function layout(fields: Omit<Field, "offset">[]): { fields: Field[]; byteSize: number } {
  let at = 0;
  const out: Field[] = [];
  for (const f of fields) {
    const align = f.count ? 16 : f.type === "vec3" || f.type === "vec4" ? 16 : f.type === "vec2" ? 8 : 4;
    const size = f.count ? 16 * f.count : f.type === "vec4" ? 16 : f.type === "vec3" ? 12 : f.type === "vec2" ? 8 : 4;
    at = Math.ceil(at / align) * align;
    out.push({ ...f, offset: at });
    at += size;
  }
  return { fields: out, byteSize: Math.ceil(at / 16) * 16 };
}

const EXTRA_BASE: Record<string, UniformField["type"]> = { float: "float", int: "int", vec2: "vec2", vec3: "vec3", vec4: "vec4" };

function writePass(p: PassBuilder, env: CompileEnv, std: StdRegistry): { fragment: string; block: PassSpec["block"] } {
  const layers = [...p.code].sort((a, b) => a.index - b.index);
  const fieldsIn: Omit<Field, "offset">[] = CTX_FIELDS.map(([field, type]) => ({ name: `u_${field}`, type, source: { kind: "ctx", field }, decl: `${type} u_${field};` }));
  const consts = new Map<Info, string[]>();
  const owner: Info[] = fieldsIn.map(() => undefined as unknown as Info);

  for (const L of layers) {
    const decls: string[] = [];
    const def = L.node.effect;
    for (const [name, spec] of Object.entries(def.props)) {
      if (!L.code.props.has(name)) continue;
      const ident = `${L.prefix}p_${name}`;
      const raw = L.node.props[name];
      const value = raw === undefined || isBinding(raw) ? spec.default : raw;
      const src = { kind: "prop" as const, layer: L.node.id, prop: name };
      const add = (type: UniformField["type"], fieldName: string, count?: number) => {
        fieldsIn.push({ name: fieldName, type, ...(count ? { count } : {}), source: src, decl: `${type} ${fieldName}${count ? `[${count}]` : ""};` });
        owner.push(L);
      };
      if (spec.type === "shape") {
        // Defined after every layer's code, once the shape it names is in.
        decls.push(`float ${ident}(Ctx c);`, `float ${ident}_edge(Ctx c);`);
        continue;
      }
      if ("compileTime" in spec && spec.compileTime) {
        if (spec.type === "number") decls.push(`const float ${ident} = ${glslFloat(clampTo(value as number, spec.range))};`);
        else if (spec.type === "int") decls.push(`const int ${ident} = ${Math.round(clampTo(value as number, spec.range))};`);
        else if (spec.type === "boolean") decls.push(`const bool ${ident} = ${value ? "true" : "false"};`);
        else if (spec.type === "enum") decls.push(`const int ${ident} = ${Math.max(0, spec.options.indexOf(value as string))};`);
        continue;
      }
      switch (spec.type) {
        case "number":
          add("float", ident);
          break;
        case "int":
        case "enum":
          add("int", ident);
          break;
        case "boolean":
          add("int", `${L.prefix}pb_${name}`);
          decls.push(`#define ${ident} (${L.prefix}pb_${name} != 0)`);
          break;
        case "vec2":
          add("vec2", ident);
          break;
        case "color":
          add("vec4", ident);
          break;
        case "colors":
        case "ramp":
          add("vec4", ident, COLOR_SLOTS);
          add("int", `${ident}_count`);
          break;
      }
      if ("recompile" in spec && spec.recompile) decls.push(`const bool ${ident}_on = ${(value as number) !== spec.recompile.crosses ? "true" : "false"};`);
    }
    for (const [name, x] of Object.entries(def.extra)) {
      if (!L.code.extras.has(name)) continue;
      const type = EXTRA_BASE[x.type.replace("[]", "")];
      const count = x.type.endsWith("[]") ? x.size : undefined;
      const fieldName = `${L.prefix}x_${name}`;
      fieldsIn.push({ name: fieldName, type, ...(count ? { count } : {}), source: { kind: "extra", layer: L.node.id, name }, decl: `${type} ${fieldName}${count ? `[${count}]` : ""};` });
      owner.push(L);
    }
    consts.set(L, decls);
  }
  for (const [L, set] of [...p.commons].sort((a, b) => a[0].index - b[0].index))
    for (const field of ["opacity", "rotate", "scale"] as const)
      if (set.has(field)) {
        fieldsIn.push({ name: `${L.prefix}c_${field}`, type: "float", source: { kind: "common", layer: L.node.id, field }, decl: `float ${L.prefix}c_${field};` });
        owner.push(L);
      }

  const { fields, byteSize } = layout(fieldsIn);
  if (byteSize > MAX_BLOCK_BYTES) {
    const over = fields.findIndex((f) => f.offset + 16 > MAX_BLOCK_BYTES);
    const L = owner[over] ?? layers[layers.length - 1];
    throw new EffectCompileError({
      layer: L?.node.id ?? "",
      effect: L?.node.effect.name ?? "",
      line: 0,
      column: 0,
      message: `the uniforms of one pass take ${byteSize} bytes; WebGL2 guarantees ${MAX_BLOCK_BYTES}. Use fewer layers`,
    });
  }

  const lines: string[] = [
    "#version 300 es",
    "precision highp float;",
    "precision highp int;",
    "precision highp sampler2D;",
    `#define POTTERY_COARSE ${env.coarse ? 1 : 0}`,
    `#define POTTERY_PASS_SCALE ${glslFloat(p.scale)}`,
    `// pottery effects: pass ${p.id}`,
    "layout(std140) uniform U {",
    ...fields.map((f) => `  ${f.decl}`),
    "};",
    ...p.inputs.map((i) => `uniform sampler2D ${i.sampler};`),
    "out vec4 pottery_out;",
    ...CTX_STRUCT.split("\n"),
    ...prelude(env).split("\n"),
  ];
  const modes = [...p.blends].filter((m): m is Exclude<Blend, "normal"> => m !== "normal");
  if (modes.length) {
    lines.push(...BLEND_BASE.split("\n"));
    if (modes.includes("color")) lines.push(...COLOR_HELPERS.split("\n"));
    for (const m of modes) lines.push(...blendSource(m).split("\n"));
  }
  if (p.kind === "screen" || p.lit) lines.push(...ENCODE.split("\n"));
  if (p.lit) lines.push(...LIT.split("\n"));
  const chunkIds: string[] = [...p.chunks];
  for (const L of layers) for (const id of L.node.effect.uses) chunkIds.push(id);
  for (const id of chunkOrder(chunkIds, std)) lines.push(`// std: ${id}`, ...std[id].glsl.split("\n"));
  const wrap = (L: Info) => L.kind === "gather" || L.kind === "history";
  for (const L of layers) {
    lines.push(`// layer ${L.index}: ${L.node.effect.name}`, ...consts.get(L)!);
    for (const t of L.code.textures) lines.push(`uniform sampler2D ${L.prefix}t_${t};`);
    // Compile errors in the author's code report their own line, with source number index + 1.
    lines.push(`#line 1 ${L.index + 1}`, ...renderAuthor(L.code, L.prefix, wrap(L)).split("\n"));
    lines.push(`#line ${lines.length + 2} 0`);
  }
  // Shape props: the named shape's distance and edge gradient (1e5 and -1 when none is named).
  for (const L of layers)
    for (const [name, S] of L.refs) {
      const ident = `${L.prefix}p_${name}`;
      lines.push(`float ${ident}(Ctx c) { return ${S ? `${S.prefix}effect(c)` : "1e5"}; }`);
      lines.push(`float ${ident}_edge(Ctx c) { return ${S?.code.hasEdge ? `${S.prefix}edge(c)` : "-1.0"}; }`);
    }
  const direct = p.kind === "screen" && p.first?.out === p.out ? p.first : null;
  lines.push("void main() {", "  vec2 pottery_uv = gl_FragCoord.xy / max(u_renderRes * POTTERY_PASS_SCALE, vec2(1.0));", ...(direct ? p.lines.slice(0, direct.from) : p.lines));
  if (p.kind === "screen") {
    lines.push(direct ? `  pottery_out = pottery_litScreen(${direct.img})${direct.k ? ` * (${direct.k})` : ""};` : `  pottery_out = pottery_encode(${p.out});`, `  ${DITHER_LINE}`);
  } else if (env.floatTargets) {
    lines.push(`  pottery_out = ${p.out};`);
  } else {
    lines.push(
      `  vec4 pottery_c = ${p.out};`,
      "  vec3 pottery_e = max(pottery_c.rgb, 0.0);",
      "  pottery_out = vec4(pottery_e / (1.0 + pottery_e), clamp(pottery_c.a, 0.0, 1.0));",
      "  pottery_out.rgb = clamp(pottery_out.rgb + (pottery_ign(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 1.0);",
    );
  }
  lines.push("}", "");
  return { fragment: lines.join("\n"), block: { name: "U", byteSize, fields: fields.map(({ decl: _d, ...f }) => f) } };
}

// ---------------------------------------------------------------------------------------------------------
// Mapping a GL compile log back to the author

/** The layers in the order the compiler numbers them: `#line` source number n is entry n - 1. */
export function layerSources(layers: LayerNode[]): { layer: string; effect: string }[] {
  const out: { layer: string; effect: string }[] = [];
  const walk = (nodes: LayerNode[]) =>
    nodes.forEach((n) => {
      out.push({ layer: n.id, effect: n.effect.name });
      if (n.children?.length) walk(n.children);
    });
  walk(layers);
  return out;
}

/**
 * Turn a shader info log ("ERROR: 3:12: …") into errors at the author's line. Lines from source 0 are the
 * compiler's own code and come back with layer "".
 */
export function locateGlslErrors(log: string, layers: LayerNode[]): EffectCompileError[] {
  const sources = layerSources(layers);
  const out: EffectCompileError[] = [];
  for (const m of log.matchAll(/ERROR:\s*(\d+):(\d+):\s*(.*)/g)) {
    const src = Number(m[1]);
    const at = src > 0 ? sources[src - 1] : undefined;
    out.push(new EffectCompileError({ layer: at?.layer ?? "", effect: at?.effect ?? "", line: Number(m[2]), column: 0, message: m[3].trim() }));
  }
  return out;
}
