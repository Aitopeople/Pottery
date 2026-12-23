/**
 * Reading an effect's GLSL: a small lexer, the author-code rules the compiler enforces (README, "defineEffect":
 * includes only from `uses`, constant loop bounds within the tier, no `fract(sin(…))` hash, `texture()` only on
 * the kind's inputs, color literals warned), and the renaming that prefixes every author identifier with the
 * layer's prefix. Pure; used by compile.ts.
 */

import { EffectCompileError, type EffectCompileWarning, type EffectDefinition, type Kind, type PropSpec, type Tier } from "../types";

/** The standard chunks, as `std/index.ts` exports them (only what the compiler reads). */
export type StdRegistry = Readonly<Record<string, { readonly glsl: string; readonly deps: readonly string[] }>>;

export interface Token {
  kind: "id" | "num" | "op";
  text: string;
  start: number;
  end: number;
  /** From 1, in the author's source. */
  line: number;
  col: number;
  /** Inside a preprocessor directive. */
  pp: boolean;
}

interface Directive {
  name: string;
  start: number;
  end: number;
  line: number;
  col: number;
}

const OPS = ["<<=", ">>=", "++", "--", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<=", ">=", "==", "!=", "&&", "||", "^^", "<<", ">>"];

export function lex(src: string): { tokens: Token[]; directives: Directive[] } {
  const tokens: Token[] = [];
  const directives: Directive[] = [];
  let i = 0;
  let line = 1;
  let lineStart = 0;
  let atLineStart = true;
  let pp: Directive | null = null;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === "\n") {
      if (pp) {
        pp.end = i;
        pp = null;
      }
      line++;
      lineStart = i + 1;
      atLineStart = true;
      i++;
      continue;
    }
    if (ch === "\\" && (src[i + 1] === "\n" || (src[i + 1] === "\r" && src[i + 2] === "\n"))) {
      i += src[i + 1] === "\r" ? 3 : 2;
      line++;
      lineStart = i;
      continue;
    }
    if (ch === " " || ch === "\t" || ch === "\r" || ch === "\f" || ch === "\v") {
      i++;
      continue;
    }
    if (ch === "/" && src[i + 1] === "/") {
      while (i < n && src[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      const close = src.indexOf("*/", i + 2);
      const stop = close < 0 ? n : close + 2;
      for (let k = i; k < stop; k++)
        if (src[k] === "\n") {
          line++;
          lineStart = k + 1;
        }
      i = stop;
      continue;
    }
    const col = i - lineStart + 1;
    if (ch === "#" && atLineStart && !pp) {
      const m = /^#[ \t]*([A-Za-z_]\w*)?/.exec(src.slice(i));
      pp = { name: m?.[1] ?? "", start: i, end: n, line, col };
      directives.push(pp);
      i += m ? m[0].length : 1;
      atLineStart = false;
      continue;
    }
    atLineStart = false;
    const rest = src.slice(i, i + 64);
    let m: RegExpExecArray | null;
    if ((m = /^[A-Za-z_]\w*/.exec(rest))) {
      // Identifiers can be longer than 64 characters.
      const full = /^[A-Za-z_]\w*/.exec(src.slice(i))![0];
      tokens.push({ kind: "id", text: full, start: i, end: i + full.length, line, col, pp: !!pp });
      i += full.length;
    } else if ((m = /^(?:0[xX][0-9a-fA-F]+|(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?)[uUfF]?/.exec(rest))) {
      tokens.push({ kind: "num", text: m[0], start: i, end: i + m[0].length, line, col, pp: !!pp });
      i += m[0].length;
    } else {
      const op = OPS.find((o) => src.startsWith(o, i)) ?? ch;
      tokens.push({ kind: "op", text: op, start: i, end: i + op.length, line, col, pp: !!pp });
      i += op.length;
    }
  }
  return { tokens, directives };
}

// ---------------------------------------------------------------------------------------------------------
// Global declarations

interface FnDecl {
  name: string;
  nameTok: Token;
  ret: string;
  params: { type: string; name?: string }[];
}

interface Globals {
  names: Set<string>;
  functions: FnDecl[];
  /** Constants with a literal value, for loop bounds. */
  consts: Map<string, number>;
  /** Names declared at global scope with a qualifier the compiler owns. */
  forbidden: { tok: Token; message: string }[];
  structs: Set<string>;
}

const QUALIFIERS = new Set(["const", "highp", "mediump", "lowp", "invariant", "flat", "smooth", "centroid", "in", "out", "inout"]);
const FORBIDDEN_GLOBAL = new Set(["uniform", "in", "out", "layout", "precision", "buffer", "attribute", "varying"]);

function literalValue(toks: Token[]): number | undefined {
  // `8`, `-2`, `8.0`, `int(8)`, `float(8)`
  let t = toks;
  if (t.length === 4 && t[0].kind === "id" && (t[0].text === "int" || t[0].text === "float") && t[1].text === "(" && t[3].text === ")") t = [t[2]];
  let sign = 1;
  if (t.length === 2 && t[0].text === "-") {
    sign = -1;
    t = [t[1]];
  }
  if (t.length === 1 && t[0].kind === "num") {
    const v = Number(t[0].text.replace(/[uUfF]$/, ""));
    return Number.isFinite(v) ? sign * v : undefined;
  }
  return undefined;
}

function parseGlobals(all: Token[], directives: Directive[], src: string): Globals {
  const g: Globals = { names: new Set(), functions: [], consts: new Map(), forbidden: [], structs: new Set() };
  for (const d of directives) {
    if (d.name !== "define") continue;
    const body = all.filter((t) => t.pp && t.start > d.start && t.end <= d.end);
    if (body[0]?.kind !== "id") continue;
    g.names.add(body[0].text);
    // `#define N 8`, not a function-like macro.
    if (src[body[0].end] !== "(") {
      const v = literalValue(body.slice(1));
      if (v !== undefined) g.consts.set(body[0].text, v);
    }
  }
  const toks = all.filter((t) => !t.pp);
  let t = 0;
  const skipBlock = (open: number) => {
    let depth = 0;
    for (let k = open; k < toks.length; k++) {
      if (toks[k].text === "{") depth++;
      else if (toks[k].text === "}" && --depth === 0) return k + 1;
    }
    return toks.length;
  };
  while (t < toks.length) {
    const first = toks[t];
    if (first.text === ";") {
      t++;
      continue;
    }
    if (first.text === "struct" && toks[t + 1]?.kind === "id") {
      g.names.add(toks[t + 1].text);
      g.structs.add(toks[t + 1].text);
      let k = t + 2;
      if (toks[k]?.text === "{") k = skipBlock(k);
      while (k < toks.length && toks[k].text !== ";") k++;
      t = k + 1;
      continue;
    }
    if (FORBIDDEN_GLOBAL.has(first.text))
      g.forbidden.push({ tok: first, message: `"${first.text}" at global scope: uniforms come from props and extra, inputs from the kind's signature` });
    // Collect a declaration up to `;` or a function body `{` at paren depth 0.
    const head: Token[] = [];
    let k = t;
    let paren = 0;
    for (; k < toks.length; k++) {
      const x = toks[k];
      if (x.text === "(") paren++;
      else if (x.text === ")") paren--;
      else if (paren === 0 && (x.text === ";" || x.text === "{")) break;
      head.push(x);
    }
    const end = toks[k];
    const lp = head.findIndex((x) => x.text === "(");
    const isFn = lp >= 2 && head[lp - 1].kind === "id" && head[lp - 2].kind === "id" && !head.slice(0, lp).some((x) => x.text === "=");
    if (isFn) {
      const nameTok = head[lp - 1];
      const params: FnDecl["params"] = [];
      const inner = head.slice(lp + 1, head.length - 1);
      if (!(inner.length === 1 && inner[0].text === "void") && inner.length) {
        let cur: Token[] = [];
        const flush = () => {
          const ids = cur.filter((x) => x.kind === "id" && !QUALIFIERS.has(x.text));
          if (ids.length) params.push({ type: ids[0].text, name: ids[1]?.text });
          cur = [];
        };
        let d = 0;
        for (const x of inner) {
          if (x.text === "(" || x.text === "[") d++;
          else if (x.text === ")" || x.text === "]") d--;
          if (x.text === "," && d === 0) flush();
          else cur.push(x);
        }
        flush();
      }
      g.names.add(nameTok.text);
      g.functions.push({ name: nameTok.text, nameTok, ret: head[lp - 2].text, params });
      t = end?.text === "{" ? skipBlock(k) : k + 1;
      continue;
    }
    // Variables: [qualifiers] type name [= init] (, name [= init])*
    let p = 0;
    let isConst = false;
    while (p < head.length && QUALIFIERS.has(head[p].text)) {
      if (head[p].text === "const") isConst = true;
      p++;
    }
    p++; // the type
    if (head[p]?.text === "[") p = head.findIndex((x, q) => q > p && x.text === "]") + 1 || head.length;
    while (p < head.length) {
      const nameTok = head[p];
      if (nameTok?.kind !== "id") break;
      g.names.add(nameTok.text);
      p++;
      const init: Token[] = [];
      let d = 0;
      let inInit = false;
      for (; p < head.length; p++) {
        const x = head[p];
        if (x.text === "(" || x.text === "[") d++;
        else if (x.text === ")" || x.text === "]") d--;
        if (d === 0 && x.text === ",") {
          p++;
          break;
        }
        if (d === 0 && x.text === "=" && !inInit) inInit = true;
        else if (inInit) init.push(x);
      }
      if (isConst) {
        const v = literalValue(init);
        if (v !== undefined) g.consts.set(nameTok.text, v);
      }
    }
    t = end?.text === "{" ? skipBlock(k) : k + 1;
  }
  return g;
}

// ---------------------------------------------------------------------------------------------------------
// The standard chunks' names

const stdNameCache = new WeakMap<StdRegistry, Map<string, string>>();

/** Every global name a standard chunk declares, to the chunk's id. */
export function stdNames(std: StdRegistry): Map<string, string> {
  let map = stdNameCache.get(std);
  if (map) return map;
  map = new Map();
  for (const [id, chunk] of Object.entries(std)) {
    const { tokens, directives } = lex(chunk.glsl);
    for (const name of parseGlobals(tokens, directives, chunk.glsl).names) if (!map.has(name)) map.set(name, id);
  }
  stdNameCache.set(std, map);
  return map;
}

/** Chunk ids in `ids` and their deps, each once, deps first. */
export function chunkOrder(ids: Iterable<string>, std: StdRegistry): string[] {
  const out: string[] = [];
  const state = new Map<string, "visiting" | "done">();
  const visit = (id: string, from: string[]) => {
    const s = state.get(id);
    if (s === "done") return;
    if (s === "visiting") throw new Error(`standard chunks depend on each other in a cycle: ${[...from, id].join(" → ")}`);
    const chunk = std[id];
    if (!chunk) throw new Error(`unknown standard chunk "${id}"${from.length ? ` (a dep of ${from[from.length - 1]})` : ""}`);
    state.set(id, "visiting");
    for (const dep of chunk.deps) visit(dep, [...from, id]);
    state.set(id, "done");
    out.push(id);
  };
  for (const id of ids) visit(id, []);
  return out;
}

// ---------------------------------------------------------------------------------------------------------
// Author code

export type Bound = { value: number } | { name: string; tok: Token };

export interface LoopInfo {
  tok: Token;
  start: Bound;
  op: "<" | "<=" | ">" | ">=" | "!=";
  bound: Bound;
  step: number;
  /** Indices (in `loops`) of the loops this one is inside. */
  parents: number[];
}

export interface AuthorCode {
  def: EffectDefinition;
  src: string;
  tokens: Token[];
  directives: Directive[];
  /** Identifiers to prefix: author globals and the p_/x_ names that exist. */
  rename: Set<string>;
  consts: Map<string, number>;
  /** Prop names the code reads (p_<name>, p_<name>_count, p_<name>_on). */
  props: Set<string>;
  extras: Set<string>;
  /** Reads c.time, c.pointer, c.progress or c.reveal. */
  readsChanging: boolean;
  reads: ReadonlySet<string>;
  /** Reads c.pointer. */
  readsPointer: boolean;
  /** Calls textureLod: its input gets mipmaps. */
  usesLod: boolean;
  /** A gather with `input.sharp: "inline"` defines `vec4 prefilter(Ctx c, vec4 below)`: applied as its texture is written. */
  hasPrefilter: boolean;
  /** Preprocess textures the code samples (t_<name>). */
  textures: Set<string>;
  /** Defines `float edge(Ctx c)`: a shape's edge gradient, read through another layer's shape prop. */
  hasEdge: boolean;
  loops: LoopInfo[];
  warnings: Omit<EffectCompileWarning, "layer">[];
}

/** The kind's `effect` signature: return type and parameter types. */
export const SIGNATURES: Record<Kind, { ret: string; params: string[]; text: string }> = {
  generator: { ret: "vec4", params: ["Ctx"], text: "vec4 effect(Ctx c)" },
  shape: { ret: "float", params: ["Ctx"], text: "float effect(Ctx c)" },
  pointwise: { ret: "vec4", params: ["Ctx", "vec4"], text: "vec4 effect(Ctx c, vec4 below)" },
  warp: { ret: "vec2", params: ["Ctx", "vec2"], text: "vec2 effect(Ctx c, vec2 uv)" },
  gather: { ret: "vec4", params: ["Ctx", "sampler2D"], text: "vec4 effect(Ctx c, sampler2D below)" },
  history: { ret: "vec4", params: ["Ctx", "sampler2D", "sampler2D"], text: "vec4 effect(Ctx c, sampler2D below, sampler2D prev)" },
};

/** A gather that declares `input.sharp: "inline"`: the color below at this pixel, and the texture beside it. */
export const GATHER_INLINE = { ret: "vec4", params: ["Ctx", "vec4", "sampler2D"], text: "vec4 effect(Ctx c, vec4 below, sampler2D field)" };

/** Loop steps an effect of each tier is meant to stay within, nested loops multiplied; more is a warning (README, Budgets). */
export const LOOP_BOUND: Record<Tier, number> = { T0: 24, T1: 24, T2: 64, T3: 128 };
/** Steps no effect may pass: with one noise call a step, a full-resolution frame would hold a weak GPU for a fifth of a second. */
export const LOOP_MAX = 256;

/** Standard chunks that cost about three times as much at full resolution as in a T2 field; a warning there (README, Budgets). */
export const FIELD_ONLY = new Set(["noise.warp1", "noise.warp2"]);

/** Texture functions authors may call on `below` / `prev`; the compiler wraps the ones that return colors. */
const TEXTURE_ALLOWED = new Set(["texture", "textureLod", "texelFetch", "textureSize"]);
export const TEXTURE_WRAPPED = new Set(["texture", "textureLod", "texelFetch"]);
/** A preprocess texture (`t_<name>`) has no mipmaps and holds plain RGBA8. */
const PRE_TEXTURE_ALLOWED = new Set(["texture", "texelFetch", "textureSize"]);
const TEXTURE_ALL = new Set([...TEXTURE_ALLOWED, "textureGrad", "textureOffset", "textureLodOffset", "textureGradOffset", "texelFetchOffset", "textureProj", "textureProjLod", "textureProjOffset", "textureProjLodOffset", "textureProjGrad", "textureProjGradOffset", "texture2D", "texture2DLod"]);
const CHANGING = new Set(["time", "pointer", "progress", "reveal"]);
const FORBIDDEN_DIRECTIVES = new Set(["version", "extension", "pragma", "line"]);

function fail(def: EffectDefinition, at: { line: number; col: number } | null, message: string): EffectCompileError {
  return new EffectCompileError({ layer: "", effect: def.name, line: at?.line ?? 0, column: at?.col ?? 0, message });
}

function matching(toks: Token[], open: number): number {
  const o = toks[open].text;
  const c = o === "(" ? ")" : o === "[" ? "]" : "}";
  let d = 0;
  for (let k = open; k < toks.length; k++) {
    if (toks[k].text === o) d++;
    else if (toks[k].text === c && --d === 0) return k;
  }
  return toks.length - 1;
}

const cache = new WeakMap<StdRegistry, WeakMap<EffectDefinition, AuthorCode>>();

/** Read and check an effect's GLSL once per definition. Throws EffectCompileError (layer "") at the author's line. */
export function readAuthor(def: EffectDefinition, std: StdRegistry): AuthorCode {
  let perStd = cache.get(std);
  if (!perStd) cache.set(std, (perStd = new WeakMap()));
  const hit = perStd.get(def);
  if (hit) return hit;
  const code = analyse(def, std);
  perStd.set(def, code);
  return code;
}

function analyse(def: EffectDefinition, std: StdRegistry): AuthorCode {
  const src = def.glsl;
  const { tokens, directives } = lex(src);
  const uses = new Set(def.uses);
  for (const id of def.uses) if (!std[id]) throw fail(def, null, `uses "${id}", which is not a standard chunk`);

  for (const d of directives) {
    if (d.name === "include") {
      const m = /^#\s*include\s*[<"]([^>"]+)[>"]/.exec(src.slice(d.start, d.end));
      const id = m?.[1].trim();
      if (!id) throw fail(def, d, `#include needs a chunk id: #include "noise.fbm"`);
      if (!uses.has(id)) throw fail(def, d, `#include "${id}" is not in uses; add it to uses (the compiler includes what uses lists)`);
    } else if (FORBIDDEN_DIRECTIVES.has(d.name)) throw fail(def, d, `#${d.name} is written by the compiler`);
  }

  const g = parseGlobals(tokens, directives, src);
  for (const f of g.forbidden) throw fail(def, f.tok, f.message);
  if (g.structs.has("Ctx")) throw fail(def, g.functions[0]?.nameTok ?? null, "Ctx is declared by the compiler");
  const main = g.functions.find((f) => f.name === "main");
  if (main) throw fail(def, main.nameTok, "main is written by the compiler; write effect()");
  const inline = def.kind === "gather" && def.input?.sharp === "inline";
  const sig = inline ? GATHER_INLINE : SIGNATURES[def.kind];
  const effects = g.functions.filter((f) => f.name === "effect");
  if (!effects.length) throw fail(def, { line: 1, col: 1 }, `no effect function; a ${def.kind} writes ${sig.text}`);
  for (const f of effects)
    if (f.ret !== sig.ret || f.params.length !== sig.params.length || f.params.some((p, k) => p.type !== sig.params[k]))
      throw fail(def, f.nameTok, `a ${def.kind} writes ${sig.text}`);
  const edges = g.functions.filter((f) => f.name === "edge");
  for (const f of edges)
    if (def.kind !== "shape" || f.ret !== "float" || f.params.length !== 1 || f.params[0].type !== "Ctx")
      throw fail(def, f.nameTok, "edge is a shape's edge gradient: float edge(Ctx c), in a shape only");
  // In a gather, `prefilter` is the function the compiler calls as the texture is written; elsewhere it is any helper.
  const prefilters = def.kind === "gather" ? g.functions.filter((f) => f.name === "prefilter") : [];
  for (const f of prefilters) {
    if (!inline) throw fail(def, f.nameTok, `prefilter changes the texture a gather reads, so the effect needs the unfiltered color too: declare input: { sharp: "inline" }`);
    if (f.ret !== "vec4" || f.params.length !== 2 || f.params[0].type !== "Ctx" || f.params[1].type !== "vec4")
      throw fail(def, f.nameTok, "prefilter runs on what is below as the texture is written: vec4 prefilter(Ctx c, vec4 below)");
  }
  const preTextures = new Set(def.preprocess?.textures ?? []);
  const textures = new Set<string>();

  const samplerParams = new Set<string>();
  for (const f of g.functions) for (const p of f.params) if (p.type === "sampler2D" && p.name) samplerParams.add(p.name);

  const names = stdNames(std);
  const props = new Set<string>();
  const extras = new Set<string>();
  const rename = new Set<string>(g.names);
  const warnings: AuthorCode["warnings"] = [];
  // On an integrated GPU: 2.3 ms (two octaves) to 9 ms at full resolution, 0.9 to 2.6 ms in a T2 field.
  if (def.tier === "T0" || def.tier === "T1") {
    for (const id of def.uses) {
      if (FIELD_ONLY.has(id)) warnings.push({ effect: def.name, line: 0, column: 0, cost: true, message: `"${id}" at full resolution costs about three times what it does in a T2 field: declare tier "T2" so it renders at half resolution, or keep it to two octaves` });
    }
  }
  let readsChanging = false;
  const reads = new Set<string>();
  let readsPointer = false;
  let readsDark: Token | undefined;
  let usesLod = false;
  // A generator's declared reveal is applied by the compiler; reading c.reveal too would apply it twice.
  const revealed = def.kind === "generator" && def.reveal !== undefined && def.reveal !== "none";
  const callStack: string[] = [];
  const readsTexture = def.kind === "gather" || def.kind === "history";

  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k];
    const prev = tokens[k - 1];
    const next = tokens[k + 1];
    if (t.text === "(") callStack.push(prev?.kind === "id" ? prev.text : "");
    else if (t.text === ")") callStack.pop();
    if (t.kind !== "id") continue;
    const member = prev?.text === ".";
    if (member) {
      if (CHANGING.has(t.text)) {
        readsChanging = true;
        reads.add(t.text);
      }
      if (t.text === "pointer") readsPointer = true;
      if (t.text === "reveal" && revealed)
        throw fail(def, t, `the runtime applies reveal "${def.reveal}" to this layer, so reading c.reveal applies it twice: remove it, or declare reveal: "none" to place the intro by hand`);
      if (t.text === "dark") readsDark ??= t;
      continue;
    }
    if (t.text.includes("__") || t.text.startsWith("_")) throw fail(def, t, `"${t.text}": names may not start with _ or contain __`);
    if (t.text === "while" || t.text === "do") throw fail(def, t, "use a for loop with a constant bound: for (int i = 0; i < 8; i++)");
    const pm = /^p_([A-Za-z0-9]+)(?:_(count|on|edge))?$/.exec(t.text);
    if (t.text.startsWith("p_") && !g.names.has(t.text)) {
      const spec: PropSpec | undefined = pm ? def.props[pm[1]] : undefined;
      if (!pm || !spec) throw fail(def, t, `${t.text}: no prop named "${pm?.[1] ?? t.text.slice(2)}"`);
      if (pm[2] === "count" && spec.type !== "colors" && spec.type !== "ramp") throw fail(def, t, `${t.text}: only colors and ramp props have a count`);
      if (pm[2] === "on" && !("recompile" in spec && spec.recompile)) throw fail(def, t, `${t.text}: only a prop with recompile: { crosses } has _on`);
      if (pm[2] === "edge" && spec.type !== "shape") throw fail(def, t, `${t.text}: only shape props have _edge`);
      if (spec.type === "shape" && next?.text !== "(") throw fail(def, t, `${t.text} is a function: ${t.text}(c)`);
      props.add(pm[1]);
      rename.add(t.text);
      continue;
    }
    if (t.text.startsWith("x_") && !g.names.has(t.text)) {
      const x = t.text.slice(2);
      if (!def.extra[x]) throw fail(def, t, `${t.text}: no extra named "${x}"`);
      extras.add(x);
      rename.add(t.text);
      continue;
    }
    if (t.text.startsWith("t_") && !g.names.has(t.text)) {
      const name = t.text.slice(2);
      if (!preTextures.has(name)) throw fail(def, t, `${t.text}: no preprocess texture named "${name}"`);
      textures.add(name);
      rename.add(t.text);
      continue;
    }
    if (g.names.has(t.text)) continue;
    if (TEXTURE_ALL.has(t.text) && next?.text === "(" && tokens[k + 2]?.text.startsWith("t_") && !g.names.has(tokens[k + 2].text)) {
      if (!PRE_TEXTURE_ALLOWED.has(t.text)) throw fail(def, t, `${t.text}: a preprocess texture is read with texture or texelFetch`);
      continue;
    }
    if (TEXTURE_ALL.has(t.text) && next?.text === "(") {
      if (!readsTexture) throw fail(def, t, `a ${def.kind} reads no texture; only gather (below) and history (below, prev) do`);
      if (!TEXTURE_ALLOWED.has(t.text)) throw fail(def, t, `${t.text}: use texture, textureLod or texelFetch`);
      const arg = tokens[k + 2];
      if (arg?.kind !== "id" || !samplerParams.has(arg.text) || tokens[k + 3]?.text !== ",")
        throw fail(def, arg ?? t, `${t.text}() reads only the kind's inputs (${def.kind === "history" ? "below, prev" : "below"}) or a sampler2D parameter`);
      if (t.text === "textureLod") {
        usesLod = true;
        // With one level per read, a fractional LOD rounds: the picture jumps as the value crosses a half.
        if (def.input?.mipmaps === "nearest") {
          const close = matching(tokens, k + 1);
          const args: Token[][] = [[]];
          let depth = 0;
          for (let q = k + 2; q < close; q++) {
            const x = tokens[q];
            if (x.text === "(" || x.text === "[") depth++;
            else if (x.text === ")" || x.text === "]") depth--;
            if (x.text === "," && depth === 0) args.push([]);
            else args[args.length - 1].push(x);
          }
          const lod = args[2] ? literalValue(args[2]) : undefined;
          if (lod === undefined || !Number.isInteger(lod))
            warnings.push({ effect: def.name, line: t.line, column: t.col, message: `textureLod's level is not a whole number, and input.mipmaps "nearest" reads one level: a fractional level rounds. Read whole levels and weigh them, or declare "linear"` });
        }
      }
      continue;
    }
    if (t.text === "fract" && next?.text === "(") {
      const close = matching(tokens, k + 1);
      for (let q = k + 2; q < close; q++)
        if (tokens[q].text === "sin" && tokens[q + 1]?.text === "(")
          throw fail(def, t, "fract(sin(…)) hashes differ between GPUs; use hash11/hash21/hash22 from noise.hash");
      continue;
    }
    const chunk = names.get(t.text);
    if (chunk && !uses.has(chunk)) throw fail(def, t, `${t.text} is in ${chunk}; add "${chunk}" to uses`);
    if ((t.text === "vec3" || t.text === "vec4") && next?.text === "(" && !callStack.includes("dot")) {
      const close = matching(tokens, k + 1);
      const args: number[] = [];
      let ok = true;
      let cur: Token[] = [];
      const flush = () => {
        const v = literalValue(cur);
        if (v === undefined) ok = false;
        else args.push(v);
        cur = [];
      };
      for (let q = k + 2; q < close && ok; q++) {
        if (tokens[q].text === ",") flush();
        else cur.push(tokens[q]);
      }
      if (ok) flush();
      if (ok && args.length && args.some((v) => v !== 0 && v !== 1))
        warnings.push({ effect: def.name, line: t.line, column: t.col, message: `color literal ${src.slice(t.start, tokens[close].end)}: colors come from token props (black, white and transparent are fine)` });
    }
  }

  // `themes` says the light theme draws a different picture; the picture is this code's c.dark branch.
  if (readsDark && !def.themes?.light)
    throw fail(def, readsDark, `reads c.dark, so the light theme draws differently: declare themes: { light: "ink" } (light on dark becomes ink on paper) or { light: "own" }`);
  if (def.themes?.light && !readsDark) throw fail(def, null, `themes.light is "${def.themes.light}", but the GLSL never reads c.dark: draw the light theme's picture, or remove themes`);

  const loops = readLoops(def, tokens.filter((t) => !t.pp));
  return { def, src, tokens, directives, rename, consts: g.consts, props, extras, readsChanging, reads, readsPointer, usesLod, hasPrefilter: prefilters.length > 0, textures, hasEdge: edges.length > 0, loops, warnings };
}

function readBound(toks: Token[]): Bound | undefined {
  const v = literalValue(toks);
  if (v !== undefined) return { value: v };
  if (toks.length === 1 && toks[0].kind === "id") return { name: toks[0].text, tok: toks[0] };
  return undefined;
}

function readLoops(def: EffectDefinition, toks: Token[]): LoopInfo[] {
  const loops: (LoopInfo & { body: [number, number]; at: number })[] = [];
  const shape = "a loop needs a constant bound: for (int i = 0; i < 8; i++)";
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.text !== "for" || toks[k + 1]?.text !== "(") continue;
    const close = matching(toks, k + 1);
    const parts: Token[][] = [[]];
    let d = 0;
    for (let q = k + 2; q < close; q++) {
      const x = toks[q];
      if (x.text === "(") d++;
      else if (x.text === ")") d--;
      if (x.text === ";" && d === 0) parts.push([]);
      else parts[parts.length - 1].push(x);
    }
    if (parts.length !== 3) throw fail(def, t, shape);
    const [init, cond, incr] = parts;
    // init: [type] i = start
    const eq = init.findIndex((x) => x.text === "=");
    const v = init[eq - 1];
    const start = eq > 0 ? readBound(init.slice(eq + 1)) : undefined;
    if (!v || v.kind !== "id" || !start) throw fail(def, t, shape);
    // cond: i op bound, or bound op i
    const opAt = cond.findIndex((x) => ["<", "<=", ">", ">=", "!="].includes(x.text));
    if (opAt < 0) throw fail(def, t, shape);
    let op = cond[opAt].text as LoopInfo["op"];
    let boundToks: Token[];
    if (opAt === 1 && cond[0].text === v.text) boundToks = cond.slice(2);
    else if (opAt === cond.length - 2 && cond[cond.length - 1].text === v.text) {
      boundToks = cond.slice(0, opAt);
      op = ({ "<": ">", "<=": ">=", ">": "<", ">=": "<=", "!=": "!=" } as const)[op];
    } else throw fail(def, t, shape);
    const bound = readBound(boundToks);
    if (!bound) throw fail(def, cond[opAt + 1] ?? t, `the loop bound must be a number or a constant, not an expression`);
    // incr: i++ / ++i / i-- / --i / i += n / i -= n
    let step: number | undefined;
    const it = incr.map((x) => x.text).join(" ");
    if (it === `${v.text} ++` || it === `++ ${v.text}`) step = 1;
    else if (it === `${v.text} --` || it === `-- ${v.text}`) step = -1;
    else if (incr[0]?.text === v.text && (incr[1]?.text === "+=" || incr[1]?.text === "-=")) {
      const n = literalValue(incr.slice(2));
      if (n !== undefined) step = incr[1].text === "+=" ? n : -n;
    }
    if (!step) throw fail(def, t, shape);
    let bodyStart = close + 1;
    let bodyEnd: number;
    if (toks[bodyStart]?.text === "{") bodyEnd = matching(toks, bodyStart);
    else {
      let q = bodyStart;
      let dd = 0;
      for (; q < toks.length; q++) {
        if (toks[q].text === "(" || toks[q].text === "{") dd++;
        else if (toks[q].text === ")" || toks[q].text === "}") dd--;
        else if (toks[q].text === ";" && dd === 0) break;
      }
      bodyEnd = q;
    }
    loops.push({ tok: t, start, op, bound, step, parents: [], body: [bodyStart, bodyEnd], at: k });
  }
  for (const l of loops) l.parents = loops.flatMap((o, idx) => (o !== l && l.at > o.body[0] && l.at <= o.body[1] ? [idx] : []));
  return loops.map(({ body: _b, at: _a, ...l }) => l);
}

/** Steps of one loop, or a message when it never ends or is not constant. */
export function loopSteps(l: LoopInfo, resolve: (b: Bound) => number | undefined): number | string {
  const s = resolve(l.start);
  const b = resolve(l.bound);
  if (s === undefined || b === undefined) {
    const name = "name" in l.bound && b === undefined ? l.bound.name : "name" in l.start ? l.start.name : "";
    return `the loop bound ${name} is not a constant; use a fixed bound (≤ 8 for counts set by props) and break when i reaches the count`;
  }
  const d = l.step;
  let n: number;
  switch (l.op) {
    case "<":
      n = d > 0 ? Math.ceil((b - s) / d) : Infinity;
      break;
    case "<=":
      n = d > 0 ? Math.floor((b - s) / d) + 1 : Infinity;
      break;
    case ">":
      n = d < 0 ? Math.ceil((s - b) / -d) : Infinity;
      break;
    case ">=":
      n = d < 0 ? Math.floor((s - b) / -d) + 1 : Infinity;
      break;
    default:
      n = (b - s) / d;
      if (!(Number.isInteger(n) && n >= 0)) n = Infinity;
  }
  if (!Number.isFinite(n)) return "this loop never ends: its step goes away from its bound";
  return Math.max(0, n);
}

/** The author's GLSL with every author identifier prefixed, `#include` lines blanked and texture reads wrapped. */
export function renderAuthor(code: AuthorCode, prefix: string, wrapTextures: boolean): string {
  const { src, tokens, directives } = code;
  const blanks = directives.filter((d) => d.name === "include").map((d) => [d.start, d.end] as const);
  let out = "";
  let at = 0;
  let b = 0;
  const flushBlanks = (before: number) => {
    for (; b < blanks.length && blanks[b][1] <= before; b++) {
      if (blanks[b][0] < at) continue;
      out += src.slice(at, blanks[b][0]);
      at = blanks[b][1];
    }
  };
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    flushBlanks(t.start);
    if (b < blanks.length && t.start >= blanks[b][0] && t.end <= blanks[b][1]) continue;
    out += src.slice(at, t.start) + renderToken(code, tokens, i, prefix, wrapTextures);
    at = t.end;
  }
  flushBlanks(Infinity);
  return out + src.slice(at);
}

function renderToken(code: AuthorCode, tokens: Token[], i: number, prefix: string, wrapTextures: boolean): string {
  const t = tokens[i];
  if (t.kind !== "id" || tokens[i - 1]?.text === ".") return t.text;
  if (code.rename.has(t.text)) return prefix + t.text;
  // A preprocess texture holds plain RGBA8: its reads are never decoded.
  if (wrapTextures && TEXTURE_WRAPPED.has(t.text) && tokens[i + 1]?.text === "(" && !tokens[i + 2]?.text.startsWith("t_")) return `pottery_${t.text}`;
  return t.text;
}
