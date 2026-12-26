/**
 * One std140 uniform block per pass, laid out by the compiler (`PassSpec.block`) and filled here every frame
 * from Ctx, the layers' props (bindings already resolved), and the `cpu` extras. Measured: uploading 64
 * uniforms every frame costs about 3 µs, so the whole block is written each frame instead of diffing.
 */

import type { CtxValues, Oklab, PassSpec, UniformField } from "./peers";

/** std140: every array element takes a 16-byte slot. */
export const ARRAY_STRIDE = 16;
export const BLOCK_BINDING = 0;

const WIDTH: Record<UniformField["type"], number> = { float: 1, int: 1, vec2: 2, vec3: 3, vec4: 4 };

export interface ValueSources {
  ctx: CtxValues;
  /** A layer's prop, resolved: a number, boolean, vec2, a color token, a list of tokens, ramp stops, an enum string. */
  prop(layer: string, prop: string): unknown;
  extra(layer: string, name: string): unknown;
  /** A layer's opacity, or its transform's rotate (degrees) or scale. */
  common(layer: string, field: "opacity" | "rotate" | "scale"): number;
  /** Enum options for a prop, to turn a string value into its index. */
  options(layer: string, prop: string): readonly string[] | undefined;
  /** Token → OKLab (resolved once and cached by the caller). */
  color(token: string): Oklab;
}

/** Turn one value into its components for one element of `type`. */
export function components(value: unknown, type: UniformField["type"], src: Pick<ValueSources, "color">, options?: readonly string[]): number[] {
  const n = WIDTH[type];
  const out = new Array<number>(n).fill(0);
  if (value === undefined || value === null) return out;
  if (typeof value === "boolean") out[0] = value ? 1 : 0;
  else if (typeof value === "number") out[0] = value;
  else if (typeof value === "string") {
    if (options) out[0] = Math.max(0, options.indexOf(value));
    else {
      const c = src.color(value);
      out.splice(0, 4, c.L, c.a, c.b, c.alpha ?? 1);
      out.length = n;
    }
  } else if (Array.isArray(value)) {
    for (let i = 0; i < Math.min(n, value.length); i++) out[i] = Number(value[i]) || 0;
  } else if (typeof value === "object") {
    const v = value as Record<string, unknown>;
    // A ramp stop: its color, with `at` in the fourth slot.
    if (typeof v.color === "string") {
      const c = src.color(v.color);
      out.splice(0, 4, c.L, c.a, c.b, typeof v.at === "number" ? v.at : 0);
      out.length = n;
    } else if ("L" in v) {
      const c = v as unknown as Oklab;
      out.splice(0, 4, c.L, c.a, c.b, c.alpha ?? 1);
      out.length = n;
    }
  }
  return out;
}

/** The elements a field gets from a value: arrays spread over `count`, a single value fills element 0. */
export function elements(value: unknown, field: UniformField): unknown[] {
  if (!field.count) {
    // A scalar fed from a list (the number of colors) gets the list's length.
    if (Array.isArray(value) && WIDTH[field.type] === 1 && value.some((v) => typeof v !== "number")) return [value.length];
    return [value];
  }
  if (!Array.isArray(value)) return [value];
  // A flat number list for a vector array: [x0, y0, x1, y1, …].
  if (value.every((v) => typeof v === "number") && WIDTH[field.type] > 1) {
    const w = WIDTH[field.type];
    const out: number[][] = [];
    for (let i = 0; i < value.length; i += w) out.push(value.slice(i, i + w) as number[]);
    return out;
  }
  return value;
}

/** Write every field of a block into `data` (byteSize long). */
export function fillBlock(data: ArrayBuffer, fields: readonly UniformField[], src: ValueSources): void {
  const f32 = new Float32Array(data);
  const i32 = new Int32Array(data);
  f32.fill(0);
  for (const field of fields) {
    const s = field.source;
    const value =
      s.kind === "ctx"
        ? src.ctx[s.field]
        : s.kind === "prop"
          ? src.prop(s.layer, s.prop)
          : s.kind === "extra"
            ? src.extra(s.layer, s.name)
            : src.common(s.layer, s.field);
    const options = s.kind === "prop" ? src.options(s.layer, s.prop) : undefined;
    const list = elements(value, field);
    const count = field.count ?? 1;
    for (let i = 0; i < Math.min(count, list.length); i++) {
      const comps = components(list[i], field.type, src, options);
      const base = (field.offset + i * ARRAY_STRIDE) / 4;
      if (base + comps.length > f32.length) break;
      if (field.type === "int") i32[base] = Math.round(comps[0]);
      else for (let c = 0; c < comps.length; c++) f32[base + c] = comps[c];
    }
  }
}

/** A pass's uniform buffer: CPU bytes and the GL buffer they upload to. */
export class UniformBlock {
  readonly data: ArrayBuffer;
  private readonly gl: WebGL2RenderingContext;
  readonly spec: PassSpec["block"];
  private buffer: WebGLBuffer | null;

  constructor(gl: WebGL2RenderingContext, spec: PassSpec["block"]) {
    this.gl = gl;
    this.spec = spec;
    // std140 blocks round up to 16 bytes.
    const size = Math.max(16, Math.ceil(spec.byteSize / 16) * 16);
    this.data = new ArrayBuffer(size);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.buffer);
    gl.bufferData(gl.UNIFORM_BUFFER, size, gl.DYNAMIC_DRAW);
  }

  upload(src: ValueSources): void {
    fillBlock(this.data, this.spec.fields, src);
    const gl = this.gl;
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.buffer);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.data);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, BLOCK_BINDING, this.buffer);
  }

  dispose(): void {
    this.gl.deleteBuffer(this.buffer);
    this.buffer = null;
  }
}
