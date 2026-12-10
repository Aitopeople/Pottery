/**
 * TEMPORARY: what the other parts of phase 1 provide, so the runtime builds before they land. The types are a
 * subset of part (a)'s `types.ts` as it stood when this was written (same names, same shapes); the functions
 * are stubs that tests mock. When `types.ts`, `runtime/compile.ts` and `runtime/color.ts` are merged, this
 * file is reduced to re-exports of them:
 *
 *   export type { … } from "../types";  export { EffectCompileError } from "../types";
 *   export { planTree } from "./compile";  export { resolveColor, watchTheme, isDark, type Oklab } from "./color";
 *   export { readLayers } from "../define";
 *
 * The runtime imports every outside name from here and nowhere else.
 */

import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";

export type Tier = "T0" | "T1" | "T2" | "T3";
export type Kind = "generator" | "shape" | "pointwise" | "warp" | "gather" | "history";
export type Blend = "normal" | "multiply" | "screen" | "overlay" | "soft-light" | "add" | "difference" | "color";
export type MaskMode = "alpha" | "luma" | "invert";
export type Ease = "linear" | "in" | "out" | "in-out";

export type Binding =
  | { bind: "time"; speed?: number }
  | { bind: "pointer"; axis: "x" | "y" | "xy"; to: readonly [number, number]; smoothing?: number }
  | { bind: "scroll"; scene?: string; from?: readonly [number, number]; to: readonly [number, number]; ease?: Ease }
  | { bind: "intro"; duration?: "fast" | "slow" | number; to: readonly [number, number]; ease?: Ease }
  | { bind: "scroll-velocity"; to: readonly [number, number]; decay?: number };
export type BindingKind = Binding["bind"];

/**
 * The prop spec, reduced to what the runtime reads. Part (a)'s `PropSpec` is a union in which only some
 * members have `range` or `options`, so the runtime reads those through `propRange` / `propOptions`.
 */
export type PropSpec =
  | { type: "number" | "int"; default: number; range: readonly [number, number]; bindable?: readonly BindingKind[] }
  | { type: "vec2"; default: readonly [number, number]; range?: readonly [number, number]; bindable?: readonly BindingKind[] }
  | { type: "enum"; default: string; options: readonly [string, ...string[]] }
  | { type: "boolean"; default: boolean }
  | { type: "color"; default: `--${string}` }
  | { type: "colors"; default: readonly `--${string}`[]; min?: number; max?: number }
  | { type: "ramp"; default: readonly { color: `--${string}`; at: number }[]; min?: number; max?: number };

export interface FrameInfo {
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

export interface EffectDefinition {
  name: string;
  kind: Kind;
  tier: Tier;
  description: { en: string; ko: string };
  glsl: string;
  readonly props: Readonly<Record<string, PropSpec>>;
  readonly uses: readonly string[];
  readonly mood: readonly string[];
  readonly extra: Readonly<Record<string, { type: string; size?: number }>>;
  cpu?: (props: Record<string, unknown>, frame: FrameInfo) => Record<string, unknown>;
  still?: { frame: number; seed?: number };
  firstFrameOffset?: number;
}

export interface LayerCommon {
  blend: Blend;
  opacity: number;
  visible: boolean;
  mask?: string;
  maskMode?: MaskMode;
  transform?: { rotate?: number; scale?: number };
}

export interface LayerNode {
  id: string;
  effect: EffectDefinition;
  props: Record<string, unknown>;
  common: LayerCommon;
  children?: LayerNode[];
}

export interface CompileEnv {
  coarse: boolean;
  floatTargets: boolean;
}

export interface CtxValues {
  res: [number, number];
  aspect: number;
  time: number;
  seed: number;
  reveal: number;
  progress: number;
  pointer: [number, number];
  dark: number;
  pixelRatio: number;
  renderRes: [number, number];
}

export interface UniformField {
  name: string;
  type: "float" | "int" | "vec2" | "vec3" | "vec4";
  count?: number;
  offset: number;
  source:
    | { kind: "ctx"; field: keyof CtxValues }
    | { kind: "prop"; layer: string; prop: string }
    | { kind: "extra"; layer: string; name: string }
    | { kind: "common"; layer: string; field: "opacity" | "rotate" | "scale" };
}

export interface PassSpec {
  id: string;
  fragment: string;
  scale: 1 | 0.5 | 0.35;
  target: "screen" | { format: "rgba16f" | "rgba8"; mipmaps: boolean };
  inputs: { sampler: string; from: string }[];
  block: { name: "U"; byteSize: number; fields: UniformField[] };
  cacheable: boolean;
}

export interface EffectCompileWarning {
  layer: string;
  effect: string;
  line: number;
  column: number;
  message: string;
}

export interface Plan {
  key: string;
  tier: Tier;
  cost: number;
  passes: PassSpec[];
  animated: boolean;
  warnings: EffectCompileWarning[];
}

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

export interface Oklab {
  L: number;
  a: number;
  b: number;
  alpha: number;
}

/** Part (a). */
export function planTree(_layers: LayerNode[], _env: CompileEnv): Plan {
  throw new Error("planTree is provided by runtime/compile.ts");
}

/** Part (c). */
export function resolveColor(_token: string, _el: Element): Oklab {
  throw new Error("resolveColor is provided by runtime/color.ts");
}

/** Part (c). */
export function watchTheme(_el: Element, _onChange: () => void): () => void {
  throw new Error("watchTheme is provided by runtime/color.ts");
}

/** Part (c). */
export function isDark(_el: Element): boolean {
  throw new Error("isDark is provided by runtime/color.ts");
}

/**
 * Part (a), `define.ts`: read `<EffectCanvas>`'s children into layer nodes, bottom (first child) to top. A
 * copy of (a)'s reading rules (fragments flattened, non-layers skipped, ids from position) so the canvas
 * works before (a) lands; layer components carry their definition as a static `effect`.
 */
export function readLayers(children: ReactNode, path = ""): LayerNode[] {
  const out: LayerNode[] = [];
  const flat: ReactElement[] = [];
  const walk = (nodes: ReactNode) =>
    Children.forEach(nodes, (child) => {
      if (!isValidElement(child)) return;
      if (child.type === Fragment) walk((child.props as { children?: ReactNode }).children);
      else flat.push(child);
    });
  walk(children);
  for (const el of flat) {
    const type = el.type as { effect?: EffectDefinition } | string;
    const effect = typeof type === "string" ? undefined : type.effect;
    if (!effect) continue;
    const all = el.props as Record<string, unknown> & Partial<LayerCommon> & { id?: string; children?: ReactNode };
    const pos = path ? `${path}.${out.length}` : String(out.length);
    const props: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(all)) if (!COMMON_KEYS.has(k) && v !== undefined) props[k] = v;
    const common: LayerCommon = { blend: all.blend ?? "normal", opacity: all.opacity ?? 1, visible: all.visible ?? true };
    if (all.mask !== undefined) common.mask = all.mask;
    if (all.maskMode !== undefined) common.maskMode = all.maskMode;
    if (all.transform !== undefined) common.transform = all.transform;
    const node: LayerNode = { id: all.id ?? pos, effect, props, common };
    if (all.children !== undefined) {
      const kids = readLayers(all.children, pos);
      if (kids.length) node.children = kids;
    }
    out.push(node);
  }
  return out;
}

const COMMON_KEYS = new Set(["id", "blend", "opacity", "visible", "mask", "maskMode", "transform", "children"]);
