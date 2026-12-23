/**
 * `defineEffect` describes an effect: its kind, tier, props, GLSL and still. `layer(def)` turns it into a
 * React component that renders nothing; `<EffectCanvas>` reads its children into `LayerNode`s
 * (`readLayers`) and hands them to the compiler. See `design-system/effects/README.md`.
 */

import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import {
  BINDING_KINDS,
  EffectCompileError,
  type Binding,
  type BindingKind,
  type Blend,
  type BudgetWhen,
  type PointerWhen,
  type ColorToken,
  type EffectDefinition,
  type EffectSpec,
  type ExtraSpec,
  type FrameInfo,
  type LayerCommon,
  type LayerNode,
  type MaskMode,
  type PropSpec,
  type RampStop,
  type Tier,
} from "./types";

// ---------------------------------------------------------------------------------------------------------
// Type-level checks. A literal number outside a prop's range, an int prop given a fraction, an option that is
// not in an enum, an unknown prop name or a binding the prop does not list are type errors on the layer
// component. A value TypeScript only knows as `number` is clamped at runtime instead.

type DigitLt<A extends string, B extends string> = A extends B
  ? false
  : "0123456789" extends `${string}${A}${string}${B}${string}`
    ? true
    : false;
/** Compares the lengths of two strings: -1, 0 or 1. */
type LenCmp<A extends string, B extends string> = A extends ""
  ? B extends ""
    ? 0
    : -1
  : B extends ""
    ? 1
    : A extends `${string}${infer AR}`
      ? B extends `${string}${infer BR}`
        ? LenCmp<AR, BR>
        : never
      : never;
/** Digit by digit; a string that is a prefix of the other is smaller (`${number}` has no trailing zeros). */
type DigitsCmp<A extends string, B extends string> = A extends `${infer a}${infer AR}`
  ? B extends `${infer b}${infer BR}`
    ? a extends b
      ? DigitsCmp<AR, BR>
      : DigitLt<a, b> extends true
        ? -1
        : 1
    : 1
  : B extends ""
    ? 0
    : -1;
type Split<S extends string> = S extends `${infer I}.${infer F}` ? [I, F] : [S, ""];
type UCmp<A extends string, B extends string> =
  Split<A> extends [infer AI extends string, infer AF extends string]
    ? Split<B> extends [infer BI extends string, infer BF extends string]
      ? LenCmp<AI, BI> extends 0
        ? DigitsCmp<AI, BI> extends 0
          ? DigitsCmp<AF, BF>
          : DigitsCmp<AI, BI>
        : LenCmp<AI, BI>
      : 0
    : 0;
type Neg<O> = O extends -1 ? 1 : O extends 1 ? -1 : 0;
/** -1, 0 or 1 for two number literals; 0 when either is in exponent notation (not checked). */
export type NumCmp<A extends number, B extends number> = `${A}` extends `${string}e${string}`
  ? 0
  : `${B}` extends `${string}e${string}`
    ? 0
    : `${A}` extends `-${infer a}`
      ? `${B}` extends `-${infer b}`
        ? Neg<UCmp<a, b>>
        : -1
      : `${B}` extends `-${string}`
        ? 1
        : UCmp<`${A}`, `${B}`>;

/** Shows as `Type '1.5' is not assignable to type '1.5 & TypeError<"must be from -1 to 1">'`. */
type TypeError<M extends string> = { "type error": M };

type InRange<V extends number, R> = R extends readonly [infer Lo extends number, infer Hi extends number]
  ? NumCmp<V, Lo> extends -1
    ? TypeError<`must be from ${Lo} to ${Hi}`>
    : NumCmp<V, Hi> extends 1
      ? TypeError<`must be from ${Lo} to ${Hi}`>
      : V
  : V;

type AllowedBinding<S> = S extends { bindable: readonly (infer K)[] } ? Extract<Binding, { bind: K }> : never;

type CheckNumber<V, S, Int extends boolean> = V extends number
  ? number extends V
    ? number
    : Int extends true
      ? `${V}` extends `${string}.${string}`
        ? TypeError<"must be a whole number">
        : InRange<V, S extends { range: infer R } ? R : never>
      : InRange<V, S extends { range: infer R } ? R : never>
  : V extends { bind: infer K }
    ? K extends AllowedBinding<S>["bind"]
      ? V
      : TypeError<`this prop takes no "${K & string}" binding`>
    : V;

type CheckLength<V, S> = V extends readonly unknown[]
  ? number extends V["length"]
    ? V
    : S extends { min: infer Min extends number }
      ? NumCmp<V["length"], Min> extends -1
        ? TypeError<`needs at least ${Min}`>
        : CheckMax<V, S>
      : CheckMax<V, S>
  : V;
type CheckMax<V extends readonly unknown[], S> = S extends { max: infer Max extends number }
  ? NumCmp<V["length"], Max> extends 1
    ? TypeError<`takes at most ${Max}`>
    : V
  : NumCmp<V["length"], 8> extends 1
    ? TypeError<"takes at most 8">
    : V;

/** What a prop accepts before the literal checks. */
export type PropInput<S> = S extends { type: "shape" }
  ? string
  : S extends { type: "number" | "int" }
  ? number | AllowedBinding<S>
  : S extends { type: "boolean" }
    ? boolean
    : S extends { type: "enum"; options: readonly (infer O)[] }
      ? O
      : S extends { type: "vec2" }
        ? readonly [number, number] | AllowedBinding<S>
        : S extends { type: "color" }
          ? ColorToken
          : S extends { type: "colors" }
            ? readonly ColorToken[]
            : S extends { type: "ramp" }
              ? readonly RampStop[]
              : never;

/** The value a prop has once bindings are resolved, as `cpu` sees it. */
export type PropValue<S> = S extends { type: "shape" }
  ? string | undefined
  : S extends { type: "number" | "int" }
  ? number
  : S extends { type: "boolean" }
    ? boolean
    : S extends { type: "enum"; options: readonly (infer O)[] }
      ? O
      : S extends { type: "vec2" }
        ? [number, number]
        : S extends { type: "color" }
          ? ColorToken
          : S extends { type: "colors" }
            ? ColorToken[]
            : S extends { type: "ramp" }
              ? RampStop[]
              : never;

type CheckProp<V, S> = S extends { type: "number" }
  ? CheckNumber<V, S, false>
  : S extends { type: "int" }
    ? CheckNumber<V, S, true>
    : S extends { type: "colors" | "ramp" }
      ? CheckLength<V, S>
      : V;

/** The props every layer component takes next to its effect's own. */
export interface CommonLayerProps {
  /** Names the layer for another layer's `mask`. */
  id?: string;
  blend?: Blend;
  /** 0–1. Do not hide with 0: use `visible={false}`. */
  opacity?: number;
  visible?: boolean;
  mask?: string;
  maskMode?: MaskMode;
  transform?: { rotate?: number; scale?: number };
  /** Layers this effect applies to, instead of everything below it. */
  children?: ReactNode;
}

type PropsSpec = Readonly<Record<string, PropSpec>>;

export type LayerInput<P extends PropsSpec> = { [K in keyof P]?: PropInput<P[K]> } & CommonLayerProps;

export type CheckLayerProps<P extends PropsSpec, V> = {
  [K in keyof V]: K extends keyof P
    ? CheckProp<V[K], P[K]>
    : K extends "opacity"
      ? V[K] extends number
        ? number extends V[K]
          ? number
          : InRange<V[K], readonly [0, 1]>
        : V[K]
      : K extends keyof CommonLayerProps
        ? V[K]
        : TypeError<"not a prop of this effect">;
};

/** What defineEffect returns for props P: an EffectDefinition that keeps P's literal types. */
export type DefinedEffect<P extends PropsSpec = PropsSpec> = Omit<EffectDefinition, "props"> & { readonly props: P };

/** A layer component: renders nothing, carries its effect for `<EffectCanvas>`. */
export interface LayerComponent<P extends PropsSpec = PropsSpec> {
  <const V extends LayerInput<P>>(props: V & CheckLayerProps<P, V>): ReactNode;
  readonly effect: DefinedEffect<P>;
  displayName?: string;
}

/** The spec as `defineEffect` takes it, with `cpu` typed from the props and extras. */
export type EffectSpecFor<P extends PropsSpec, X extends Readonly<Record<string, ExtraSpec>>> = Omit<
  EffectSpec,
  "props" | "extra" | "cpu"
> & {
  props?: P;
  extra?: X;
  cpu?: (props: { [K in keyof P]: PropValue<P[K]> }, frame: FrameInfo, state: Record<string, unknown>) => { [K in keyof X]?: unknown };
};

// ---------------------------------------------------------------------------------------------------------
// defineEffect

const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
/** Prop and extra names: they become `p_<name>` / `x_<name>`, and the compiler adds `_count` itself. */
const IDENT = /^[a-z][a-zA-Z0-9]*$/;
const KINDS = new Set(["generator", "shape", "pointwise", "warp", "gather", "history"]);
const TIERS = new Set(["T0", "T1", "T2", "T3"]);
const TIER_ORDER: readonly Tier[] = ["T0", "T1", "T2", "T3"];
const REVEALS = new Set(["alpha", "radius", "height", "none"]);
const THEME_LOOKS = new Set(["ink", "own"]);
const EXTRA_TYPES = new Set(["float", "int", "vec2", "vec3", "vec4", "float[]", "int[]", "vec2[]", "vec3[]", "vec4[]"]);
const TOKEN = /^--[A-Za-z0-9-_]+$/;
/** The uniform arrays for `colors` and `ramp` are this long. */
export const MAX_COLORS = 8;

function specError(name: string, message: string): EffectCompileError {
  return new EffectCompileError({ layer: "", effect: name, line: 0, column: 0, message });
}

function checkRange(name: string, prop: string, value: number, range: readonly [number, number], int: boolean) {
  if (!(range[0] <= range[1])) throw specError(name, `prop "${prop}": range must be [low, high]`);
  if (!(value >= range[0] && value <= range[1])) throw specError(name, `prop "${prop}": default ${value} is outside [${range[0]}, ${range[1]}]`);
  if (int && !Number.isInteger(value)) throw specError(name, `prop "${prop}": an int default must be a whole number`);
}

function checkProp(name: string, prop: string, spec: PropSpec): void {
  if (!IDENT.test(prop)) throw specError(name, `prop "${prop}": names are camelCase letters and digits`);
  const s = spec as PropSpec & { bindable?: readonly string[]; compileTime?: boolean; recompile?: { crosses: number } };
  if (s.bindable) {
    for (const b of s.bindable) if (!BINDING_KINDS.includes(b as BindingKind)) throw specError(name, `prop "${prop}": unknown binding "${b}"`);
    if (s.type !== "number" && s.type !== "int" && s.type !== "vec2") throw specError(name, `prop "${prop}": only number, int and vec2 props are bindable`);
    if (s.compileTime || s.recompile) throw specError(name, `prop "${prop}": a bindable prop cannot be compileTime or recompile`);
  }
  if (s.recompile && s.compileTime) throw specError(name, `prop "${prop}": compileTime and recompile exclude each other`);
  switch (spec.type) {
    case "number":
    case "int":
      if (!spec.range) throw specError(name, `prop "${prop}": ${spec.type} props need a range`);
      checkRange(name, prop, spec.default, spec.range, spec.type === "int");
      if (s.recompile && typeof s.recompile.crosses !== "number") throw specError(name, `prop "${prop}": recompile needs { crosses: number }`);
      break;
    case "boolean":
      if (typeof spec.default !== "boolean") throw specError(name, `prop "${prop}": default must be a boolean`);
      break;
    case "enum":
      if (!spec.options?.length) throw specError(name, `prop "${prop}": an enum needs options`);
      if (!spec.options.includes(spec.default)) throw specError(name, `prop "${prop}": default "${spec.default}" is not one of its options`);
      break;
    case "vec2":
      if (!Array.isArray(spec.default) || spec.default.length !== 2) throw specError(name, `prop "${prop}": default must be [x, y]`);
      break;
    case "shape":
      if (spec.default !== undefined) throw specError(name, `prop "${prop}": a shape prop has no default; it names a shape layer`);
      break;
    case "color":
      if (!TOKEN.test(spec.default)) throw specError(name, `prop "${prop}": colors are token variables like --color-primary`);
      break;
    case "colors":
    case "ramp": {
      const min = spec.min ?? 1;
      const max = spec.max ?? MAX_COLORS;
      if (min < 1 || max > MAX_COLORS || min > max) throw specError(name, `prop "${prop}": min/max must be within 1–${MAX_COLORS}`);
      const list = spec.default as readonly (ColorToken | RampStop)[];
      if (list.length < min || list.length > max) throw specError(name, `prop "${prop}": default has ${list.length} entries; allowed ${min}–${max}`);
      for (const entry of list) {
        const token = typeof entry === "string" ? entry : entry.color;
        if (!TOKEN.test(token)) throw specError(name, `prop "${prop}": colors are token variables like --color-primary`);
        if (typeof entry !== "string" && !(entry.at >= 0 && entry.at <= 1)) throw specError(name, `prop "${prop}": ramp stops need at in 0–1`);
      }
      break;
    }
    default:
      throw specError(name, `prop "${prop}": unknown type "${(spec as { type: string }).type}"`);
  }
}

/** `budgetWhen`: entries over compile-time props only (they are already part of the program's structure), each lower than the tier. */
function checkBudgetWhen(name: string, tier: Tier, props: PropsSpec, entries: readonly BudgetWhen[] | undefined): void {
  if (entries === undefined) return;
  if (!Array.isArray(entries)) throw specError(name, "budgetWhen is a list of { props, as }");
  for (const entry of entries) {
    const keys = Object.keys(entry?.props ?? {});
    if (!keys.length) throw specError(name, "budgetWhen: an entry names at least one prop");
    if (!TIERS.has(entry.as)) throw specError(name, `budgetWhen: unknown tier "${entry.as}"`);
    if (TIER_ORDER.indexOf(entry.as) >= TIER_ORDER.indexOf(tier)) throw specError(name, `budgetWhen: "${entry.as}" is not lower than the effect's tier ${tier}`);
    for (const key of keys) {
      const spec = props[key] as (PropSpec & { compileTime?: boolean }) | undefined;
      if (!spec) throw specError(name, `budgetWhen: no prop named "${key}"`);
      if (!spec.compileTime) throw specError(name, `budgetWhen: prop "${key}" is not compileTime; only a value that is part of the shader's source can change the budget`);
      const value = entry.props[key];
      const ok =
        spec.type === "boolean"
          ? typeof value === "boolean"
          : spec.type === "enum"
            ? spec.options.includes(value as string)
            : typeof value === "number" && (spec.type === "number" || spec.type === "int") && value >= spec.range[0] && value <= spec.range[1];
      if (!ok) throw specError(name, `budgetWhen: ${JSON.stringify(value)} is not a value of prop "${key}"`);
    }
  }
}

/** `pointerWhen`: entries over the effect's own props, with values those props can take. */
function checkPointerWhen(name: string, props: PropsSpec, entries: readonly PointerWhen[] | undefined): void {
  if (entries === undefined) return;
  if (!Array.isArray(entries)) throw specError(name, "pointerWhen is a list of { props }");
  for (const entry of entries) {
    const keys = Object.keys(entry?.props ?? {});
    if (!keys.length) throw specError(name, "pointerWhen: an entry names at least one prop");
    for (const key of keys) {
      const spec = props[key] as PropSpec | undefined;
      if (!spec) throw specError(name, `pointerWhen: no prop named "${key}"`);
      const value = entry.props[key];
      const ok =
        spec.type === "boolean"
          ? typeof value === "boolean"
          : spec.type === "enum"
            ? spec.options.includes(value as string)
            : typeof value === "number" && (spec.type === "number" || spec.type === "int") && value >= spec.range[0] && value <= spec.range[1];
      if (!ok) throw specError(name, `pointerWhen: ${JSON.stringify(value)} is not a value of prop "${key}"`);
    }
  }
}

/**
 * Describe an effect. Checks the spec (names, ranges, defaults, bindings) and returns it frozen with its
 * collections filled in. The GLSL is checked by the compiler, which knows the standard chunks.
 */
export function defineEffect<const P extends PropsSpec = {}, const X extends Readonly<Record<string, ExtraSpec>> = {}>(
  spec: EffectSpecFor<P, X>,
): DefinedEffect<P> {
  const name = spec.name;
  if (!NAME.test(name)) throw specError(name, `name "${name}" must be kebab-case, e.g. mesh-gradient`);
  if (!KINDS.has(spec.kind)) throw specError(name, `unknown kind "${spec.kind}"`);
  if (!TIERS.has(spec.tier)) throw specError(name, `unknown tier "${spec.tier}"`);
  if (!spec.description?.en || !spec.description?.ko) throw specError(name, "description needs en and ko");
  if (typeof spec.glsl !== "string" || !spec.glsl.trim()) throw specError(name, "glsl is empty");
  const props = (spec.props ?? {}) as P;
  for (const [prop, ps] of Object.entries(props)) {
    checkProp(name, prop, ps);
    if (ps.showWhen !== undefined) {
      const controlling = props[ps.showWhen?.prop];
      if (controlling?.type !== "enum" || controlling.showWhen !== undefined || !controlling.options.includes(ps.showWhen.equals))
        throw specError(name, `${prop}.showWhen needs an option of an always visible enum`);
    }
  }
  const extra = (spec.extra ?? {}) as X;
  for (const [x, xs] of Object.entries(extra)) {
    if (!IDENT.test(x)) throw specError(name, `extra "${x}": names are camelCase letters and digits`);
    if (!EXTRA_TYPES.has(xs.type)) throw specError(name, `extra "${x}": unknown type "${xs.type}"`);
    if (xs.type.endsWith("[]") && !(Number.isInteger(xs.size) && xs.size! >= 1)) throw specError(name, `extra "${x}": an array needs a size`);
  }
  if (Object.keys(extra).length && !spec.cpu && !spec.preprocess) throw specError(name, "extra uniforms need a cpu or preprocess step to fill them");
  if (spec.preprocess) {
    if (typeof spec.preprocess.measure !== "function") throw specError(name, "preprocess needs a measure function");
    for (const t of spec.preprocess.textures) if (!IDENT.test(t)) throw specError(name, `preprocess texture "${t}": names are camelCase letters and digits`);
    if (spec.preprocess.textures.length && typeof spec.preprocess.make !== "function") throw specError(name, "preprocess textures need a make function");
  }

  if (spec.input !== undefined) {
    if (spec.kind !== "gather") throw specError(name, `input describes what a gather reads; a ${spec.kind} takes none`);
    const { scale, mipmaps, sharp } = spec.input;
    if (scale !== undefined && scale !== 1 && scale !== 0.5 && scale !== 0.35) throw specError(name, `input.scale must be 1, 0.5 or 0.35, not ${scale}`);
    if (mipmaps !== undefined && mipmaps !== false && mipmaps !== "linear" && mipmaps !== "nearest") throw specError(name, `input.mipmaps must be false, "linear" or "nearest"`);
    if (sharp !== undefined && sharp !== "texture" && sharp !== "inline") throw specError(name, `input.sharp must be "texture" or "inline"`);
  }
  if (spec.reveal !== undefined && !REVEALS.has(spec.reveal)) throw specError(name, `unknown reveal "${spec.reveal}"`);
  if (spec.reveal !== undefined && spec.reveal !== "none" && spec.kind !== "generator")
    throw specError(name, `reveal "${spec.reveal}": the runtime reveals generators only; a ${spec.kind} declares "none" and reads c.reveal itself if it needs the intro`);
  if (spec.themes?.light !== undefined && !THEME_LOOKS.has(spec.themes.light)) throw specError(name, `unknown themes.light "${spec.themes.light}"`);
  if (spec.lit !== undefined && typeof spec.lit !== "boolean") throw specError(name, "lit must be true or false");
  if (spec.lit && spec.kind !== "generator") throw specError(name, `lit describes a generator's own light; a ${spec.kind} changes what is below it`);
  if (spec.edges !== undefined && typeof spec.edges !== "boolean") throw specError(name, "edges must be true or false");
  checkBudgetWhen(name, spec.tier, props, spec.budgetWhen);
  checkPointerWhen(name, props, spec.pointerWhen);
  if (spec.timeInputs !== undefined) {
    if (!Array.isArray(spec.timeInputs) || !spec.timeInputs.length) throw specError(name, "timeInputs needs at least one numeric prop");
    for (const key of spec.timeInputs) {
      const prop = props[key];
      if (prop?.type !== "number" && prop?.type !== "int") throw specError(name, `timeInputs: "${key}" must be a numeric prop`);
    }
  }
  if (spec.firstFrameOffset !== undefined && !(spec.firstFrameOffset >= 0)) throw specError(name, "firstFrameOffset must be ≥ 0");
  if (spec.still && !(spec.still.frame >= 0)) throw specError(name, "still.frame must be ≥ 0 (ms)");
  const def = {
    ...spec,
    props,
    extra,
    ...(spec.timeInputs ? { timeInputs: Object.freeze([...spec.timeInputs]) } : {}),
    uses: Object.freeze([...(spec.uses ?? [])]),
    mood: Object.freeze([...(spec.mood ?? [])]),
  } as DefinedEffect<P>;
  return Object.freeze(def);
}

// ---------------------------------------------------------------------------------------------------------
// layer() and reading a tree

const pascal = (name: string) => name.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());

/** A component that renders nothing and carries `def`, for `<EffectCanvas>` to read. */
export function layer<P extends PropsSpec>(def: DefinedEffect<P>): LayerComponent<P> {
  const Layer = (() => null) as unknown as LayerComponent<P> & { effect: EffectDefinition; displayName: string };
  Object.defineProperty(Layer, "effect", { value: def, enumerable: true });
  Layer.displayName = pascal(def.name);
  return Layer;
}

/** The effect a React element carries, if it is a layer. */
export function effectOf(el: unknown): EffectDefinition | undefined {
  if (!isValidElement(el)) return undefined;
  const type = el.type as { effect?: EffectDefinition } | string;
  return typeof type === "object" || typeof type === "function" ? type.effect : undefined;
}

const COMMON_KEYS = new Set(["id", "blend", "opacity", "visible", "mask", "maskMode", "transform", "children"]);

/**
 * Read `<EffectCanvas>`'s children into layer nodes, bottom (first child) to top. Fragments are flattened;
 * anything that is not a layer is skipped. Layers without an `id` get one from their position (`#0`, `#2.1`).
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
  flat.forEach((el) => {
    const effect = effectOf(el);
    if (!effect) return;
    const all = el.props as Record<string, unknown> & CommonLayerProps;
    const pos = path ? `${path}.${out.length}` : `#${out.length}`;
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
  });
  return out;
}
