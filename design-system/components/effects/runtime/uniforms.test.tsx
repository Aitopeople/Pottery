import { describe, expect, it } from "vitest";
import type { CtxValues, UniformField } from "./peers";
import { fillBlock, type ValueSources } from "./uniforms";

const ctx: CtxValues = {
  res: [800, 600],
  aspect: 800 / 600,
  time: 12.5,
  seed: 3,
  reveal: 1,
  progress: 0.25,
  pointer: [-1, -1],
  dark: 1,
  pixelRatio: 1.5,
  renderRes: [1200, 900],
};

const tokens: Record<string, [number, number, number]> = {
  "--a": [0.5, 0.1, -0.1],
  "--b": [0.9, 0, 0.05],
};

function sources(props: Record<string, unknown>, extras: Record<string, unknown> = {}): ValueSources {
  return {
    ctx,
    prop: (_layer, prop) => props[prop],
    extra: (_layer, name) => extras[name],
    common: (_layer, field) => (field === "opacity" ? 0.5 : field === "rotate" ? 30 : 1),
    options: (_layer, prop) => (prop === "style" ? ["soft", "hard", "stepped"] : undefined),
    color: (t) => {
      const [L, a, b] = tokens[t];
      return { L, a, b, alpha: 1 };
    },
  };
}

const prop = (p: string): UniformField["source"] => ({ kind: "prop", layer: "0", prop: p });

describe("fillBlock (std140)", () => {
  it("writes Ctx fields, props, extras and common values at their offsets", () => {
    const fields: UniformField[] = [
      { name: "u_res", type: "vec2", offset: 0, source: { kind: "ctx", field: "res" } },
      { name: "u_time", type: "float", offset: 8, source: { kind: "ctx", field: "time" } },
      { name: "l0_p_count", type: "int", offset: 12, source: prop("count") },
      { name: "l0_p_tint", type: "vec4", offset: 16, source: prop("tint") },
      { name: "l0_p_on", type: "int", offset: 32, source: prop("on") },
      { name: "l0_p_style", type: "int", offset: 36, source: prop("style") },
      { name: "l0_p_shift", type: "vec2", offset: 40, source: prop("shift") },
      { name: "l0_opacity", type: "float", offset: 48, source: { kind: "common", layer: "0", field: "opacity" } },
      { name: "l0_x_spin", type: "float", offset: 52, source: { kind: "extra", layer: "0", name: "spin" } },
    ];
    const data = new ArrayBuffer(64);
    fillBlock(data, fields, sources({ count: 5, tint: "--a", on: true, style: "stepped", shift: [0.25, -0.5] }, { spin: 0.75 }));
    const f = new Float32Array(data);
    const i = new Int32Array(data);
    expect([f[0], f[1], f[2]]).toEqual([800, 600, 12.5]);
    expect(i[3]).toBe(5);
    expect([...f.slice(4, 8)].map((n) => +n.toFixed(4))).toEqual([0.5, 0.1, -0.1, 1]);
    expect(i[8]).toBe(1);
    expect(i[9]).toBe(2);
    expect([f[10], f[11]]).toEqual([0.25, -0.5]);
    expect(f[12]).toBe(0.5);
    expect(f[13]).toBe(0.75);
  });

  it("spreads a color list over a vec4 array with a 16-byte stride, and gives its length to the count field", () => {
    const fields: UniformField[] = [
      { name: "l0_p_colors", type: "vec4", count: 8, offset: 0, source: prop("colors") },
      { name: "l0_p_colors_count", type: "int", offset: 128, source: prop("colors") },
    ];
    const data = new ArrayBuffer(144);
    fillBlock(data, fields, sources({ colors: ["--a", "--b"] }));
    const f = new Float32Array(data);
    expect(+f[0].toFixed(4)).toBe(0.5);
    expect(+f[4].toFixed(4)).toBe(0.9);
    expect(f[8]).toBe(0);
    expect(new Int32Array(data)[32]).toBe(2);
  });

  it("packs ramp stops as (L, a, b, at)", () => {
    const fields: UniformField[] = [{ name: "l0_p_ramp", type: "vec4", count: 8, offset: 0, source: prop("ramp") }];
    const data = new ArrayBuffer(128);
    fillBlock(data, fields, sources({ ramp: [{ color: "--a", at: 0 }, { color: "--b", at: 0.6 }] }));
    const f = new Float32Array(data);
    expect(+f[7].toFixed(4)).toBe(0.6);
    expect(+f[4].toFixed(4)).toBe(0.9);
  });

  it("reads a flat number list into a vec2 array", () => {
    const fields: UniformField[] = [{ name: "l0_x_anchors", type: "vec2", count: 8, offset: 0, source: { kind: "extra", layer: "0", name: "anchors" } }];
    const data = new ArrayBuffer(128);
    fillBlock(data, fields, sources({}, { anchors: [0.1, 0.2, 0.3, 0.4] }));
    const f = new Float32Array(data);
    expect([f[0], f[1], f[4], f[5]].map((n) => +n.toFixed(4))).toEqual([0.1, 0.2, 0.3, 0.4]);
  });

  it("writes zeros for a missing value instead of failing", () => {
    const fields: UniformField[] = [{ name: "l0_p_gone", type: "vec4", offset: 0, source: prop("gone") }];
    const data = new ArrayBuffer(16);
    new Float32Array(data).fill(9);
    fillBlock(data, fields, sources({}));
    expect([...new Float32Array(data)]).toEqual([0, 0, 0, 0]);
  });
});
