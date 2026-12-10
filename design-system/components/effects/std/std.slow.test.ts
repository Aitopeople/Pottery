import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CHUNK_IDS } from "./index";
import {
  allChunksFragment,
  benchFragment,
  effectFragment,
  exampleFragment,
  PAGE_RUNNER,
  SWIFTSHADER_ARGS,
  type RenderRequest,
  type RenderResult,
  type RunnerOutput,
} from "./testing";

// Slow: starts Chromium on SwiftShader and renders every standard chunk. `pnpm test:slow` runs it.
type Playwright = typeof import("playwright");
const require = createRequire(import.meta.url);

/** Playwright and its Chromium are optional; CI runs without them, so this renders only where they are installed. */
function chromiumInstalled(): boolean {
  try {
    return existsSync((require("playwright") as Playwright).chromium.executablePath());
  } catch {
    return false;
  }
}

const W = 64;
const H = 64;

describe.runIf(chromiumInstalled())("standard chunks in a browser", { timeout: 60_000 }, () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await (require("playwright") as Playwright).chromium.launch({ args: SWIFTSHADER_ARGS });
    page = await browser.newPage();
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
  });

  async function render(shaders: string[], opts: Partial<RenderRequest> = {}): Promise<number[][]> {
    const req: RenderRequest = { mode: "render", size: [W, H], time: 1.25, seed: 3, shaders, ...opts };
    const out = (await page.evaluate(`(${PAGE_RUNNER})(${JSON.stringify(req)})`)) as RunnerOutput<RenderResult>;
    if ("fatal" in out) throw new Error(out.fatal);
    return out.results.map((r, i) => {
      if ("error" in r) throw new Error(`shader ${i} failed to compile:\n${r.error}`);
      return r.pixels;
    });
  }
  /** RGBA of pixel (x, y), y counted from the bottom. */
  const at = (pixels: number[], x: number, y: number, w = W) => pixels.slice((y * w + x) * 4, (y * w + x) * 4 + 4);
  const generator = (body: string) => effectFragment("generator", body);

  it("compiles all chunks together, so no two declare the same name", async () => {
    await render([allChunksFragment()]);
  }, 60_000);

  it("compiles and renders every chunk's example the same way twice, with finite values", { timeout: 180_000 }, async () => {
    const shaders = CHUNK_IDS.map(exampleFragment);
    const first = await render(shaders);
    const second = await render(shaders);
    CHUNK_IDS.forEach((id, i) => {
      expect(first[i].every(Number.isFinite), `${id} has NaN or Infinity`).toBe(true);
      expect(first[i], `${id} renders differently twice`).toEqual(second[i]);
      // Something was drawn: not one flat color.
      const lum = (j: number) => first[i][j * 4] + first[i][j * 4 + 1] + first[i][j * 4 + 2];
      let lo = Infinity;
      let hi = -Infinity;
      for (let j = 0; j < W * H; j++) {
        lo = Math.min(lo, lum(j));
        hi = Math.max(hi, lum(j));
      }
      expect(hi - lo, `${id} renders a flat image`).toBeGreaterThan(1e-3);
    });
  });

  it("converts sRGB → OKLab → sRGB within 1/255, with Ottosson's reference values", async () => {
    const [round, known] = await render([
      generator(`vec3 s = vec3(c.uv.x, c.uv.y, fract(c.uv.x * 7.0 + c.uv.y * 3.0));
return vec4(abs(color_oklabToSrgb(color_srgbToOklab(s)) - s), 1.0);`),
      generator(`int i = int(c.px.x);
vec3 s = i == 0 ? vec3(1.0, 0.0, 0.0) : i == 1 ? vec3(0.0, 1.0, 0.0) : i == 2 ? vec3(0.0, 0.0, 1.0) : vec3(1.0);
if (i == 4) return vec4(color_linearToSrgb(0.5), color_srgbToLinear(0.5), color_linearToSrgb(0.002), 1.0);
return vec4(color_srgbToOklab(s), 1.0);`),
    ]);
    let worst = 0;
    for (let j = 0; j < W * H; j++) worst = Math.max(worst, round[j * 4], round[j * 4 + 1], round[j * 4 + 2]);
    expect(worst).toBeLessThan(1 / 255);
    const close = (got: number[], want: number[], eps = 1e-4) => want.forEach((v, k) => expect(got[k]).toBeCloseTo(v, -Math.log10(eps)));
    close(at(known, 0, 0), [0.627955, 0.224863, 0.125846]); // red
    close(at(known, 1, 0), [0.86644, -0.233888, 0.179498]); // green
    close(at(known, 2, 0), [0.452014, -0.032457, -0.311528]); // blue
    close(at(known, 3, 0), [1.0, 0.0, 0.0]); // white
    // Exact sRGB curves, not pow 2.2: 0.5 linear is 0.735357 encoded; 0.5 encoded is 0.214041 linear.
    close(at(known, 4, 0), [0.735357, 0.214041, 0.002 * 12.92]);
  });

  it("compiles and renders every chunk's cost benchmark", async () => {
    const out = await render(CHUNK_IDS.map(benchFragment));
    CHUNK_IDS.forEach((id, i) => expect(out[i].every(Number.isFinite), id).toBe(true));
  });

  it("puts the aastep edge where it belongs, one pixel wide", async () => {
    const [px] = await render([generator("return vec4(vec3(sdf_aastep(0.5 + 0.25 / 64.0, c.uv.x)), 1.0);")]);
    expect(at(px, 30, 10)[0]).toBe(0);
    expect(at(px, 31, 10)[0]).toBe(0);
    // Pixel 32's center is 0.75 of the way across the 1/64-wide ramp: smoothstep(0.75) = 0.84375.
    expect(at(px, 32, 10)[0]).toBeCloseTo(0.84375, 4);
    expect(at(px, 33, 10)[0]).toBe(1);
  });

  it("blends the eight modes on known colors like the W3C formulas", async () => {
    const below = [0.2, 0.5, 0.8].map((v) => v * 0.9).concat(0.9);
    const above = [0.9, 0.4, 0.1].map((v) => v * 0.6).concat(0.6);
    const [px] = await render([
      generator(`vec4 below = vec4(${below.join(", ")});
vec4 above = vec4(${above.join(", ")});
return color_blend(below, above, int(c.px.x));`),
    ]);
    for (let mode = 0; mode < 8; mode++) {
      const want = blendReference(below, above, mode);
      const got = at(px, mode, 0);
      want.forEach((v, k) => expect(got[k], `mode ${mode} channel ${k}`).toBeCloseTo(v, 4));
    }
  });

  it("keeps noise in its documented ranges", async () => {
    const [hash, simplex, perlin, fbm] = await render(
      [
        generator("return vec4(noise_hash22(ivec2(c.px) - 40), noise_hash11(int(c.px.x * 64.0 + c.px.y)), 1.0);"),
        generator("return vec4(noise_simplex2(c.px * 0.37 - 11.0), noise_simplex2(c.px * 0.11 + 3.3), 0.0, 1.0);"),
        generator("return vec4(noise_perlin3(vec3(c.px * 0.29, 0.37)), noise_perlin3(vec3(c.px.yx * 0.13, 4.71)), 0.0, 1.0);"),
        generator("return vec4(noise_fbm(c.px * 0.21, 5), noise_value2(c.px * 0.17), 0.0, 1.0);"),
      ],
      { size: [256, 256] },
    );
    const channel = (px: number[], k: number) => px.filter((_, j) => j % 4 === k);
    const min = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity);
    const max = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity);
    const hashes = [0, 1, 2].flatMap((k) => channel(hash, k));
    expect(min(hashes)).toBeGreaterThanOrEqual(0);
    expect(max(hashes)).toBeLessThan(1);
    expect(hashes.reduce((a, b) => a + b, 0) / hashes.length).toBeCloseTo(0.5, 1);
    for (const [name, px, lo, hi, reach] of [
      ["simplex", simplex, -1, 1, 0.7],
      ["perlin", perlin, -1, 1, 0.6],
      ["fbm", fbm, 0, 1, 0.25],
    ] as const) {
      const v = [...channel(px, 0), ...channel(px, 1)];
      expect(min(v), name).toBeGreaterThanOrEqual(lo);
      expect(max(v), name).toBeLessThanOrEqual(hi);
      const mid = (lo + hi) / 2;
      expect(max(v.map((x) => Math.abs(x - mid))), `${name} spans its range`).toBeGreaterThan(reach);
    }
  });

  it("reproduces exact values for Bayer, ramps, HDR encoding and B-spline upsampling", async () => {
    const [bayer, ramp, hdr] = await render([
      generator("return vec4(finish_bayer(c.px, 4), finish_bayer(c.px, 2), finish_bayer(c.px, 8), 1.0);"),
      generator(`vec4 stops[8];
stops[0] = vec4(0.2, 0.0, 0.0, 0.0);
stops[1] = vec4(0.6, 0.1, 0.0, 0.5);
stops[2] = vec4(1.0, 0.0, -0.1, 1.0);
float t = c.px.x / 8.0;
return vec4(color_ramp(t, stops, 3, false).x, color_ramp(t, stops, 3, true).x, color_ramp(t, stops, 2, false).x, 1.0);`),
      generator("vec4 x = vec4(c.px.x * 0.5, 3.0, 0.0, 1.0); return abs(composite_decodeHdr8(composite_encodeHdr8(x)) - x);"),
    ]);
    const m4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) expect(at(bayer, x, y)[0]).toBeCloseTo((m4[y * 4 + x] + 0.5) / 16, 6);
    expect([0, 1, 2, 3].map((i) => at(bayer, i % 2, i >> 1)[1])).toEqual([0.125, 0.625, 0.875, 0.375]);
    // Ramp at t = (x + 0.5) / 8: x = 1 → t 0.1875 (first segment), x = 5 → t 0.6875 (second).
    expect(at(ramp, 1, 0)[0]).toBeCloseTo(0.2 + 0.4 * (0.1875 / 0.5), 5);
    expect(at(ramp, 5, 0)[0]).toBeCloseTo(0.6 + 0.4 * ((0.6875 - 0.5) / 0.5), 5);
    expect(at(ramp, 3, 0)[1]).toBeCloseTo(0.2, 6); // stepped: holds the first stop until 0.5
    expect(at(ramp, 4, 0)[1]).toBeCloseTo(0.6, 6);
    expect(at(ramp, 9, 0)[1]).toBeCloseTo(1.0, 6);
    expect(at(ramp, 9, 0)[2]).toBeCloseTo(0.6, 6); // count 2: the third stop is ignored
    for (let x = 0; x < 64; x++) for (const v of at(hdr, x, 0)) expect(v).toBeLessThan(1e-3 * Math.max(1, x));

    // Smooth minimum against the published quadratic, min(a, b) − h²k with h = max(4k − |a − b|, 0) / 4k
    // (Quilez, "smooth minimum"), on a = x − 32, b = y − 32 in px with k = 6. Across a = b the surface must not
    // crease: its slope along x is ½ on both sides of the diagonal.
    const K = 6;
    const [smin] = await render([generator("return vec4(sdf_smin2(c.px.x - 32.0, c.px.y - 32.0, 6.0), sdf_smin(c.px.x - 32.0, c.px.y - 32.0, 6.0), 1.0);")]);
    const quadratic = (a: number, b: number) => Math.min(a, b) - (Math.max(4 * K - Math.abs(a - b), 0) / (4 * K)) ** 2 * K;
    for (const [x, y] of [[10, 10], [20, 21], [40, 31], [8, 50], [50, 8], [33, 60], [5, 28]]) {
      const [d, mixB, alone] = at(smin, x, y);
      expect(d, `smin at ${x}, ${y}`).toBeCloseTo(quadratic(x + 0.5 - 32, y + 0.5 - 32), 4);
      expect(alone).toBe(d);
      expect(mixB).toBeGreaterThanOrEqual(0);
      expect(mixB).toBeLessThanOrEqual(1);
    }
    expect(at(smin, 20, 20)[0]).toBeCloseTo(-11.5 - K, 4); // a = b: lowered by k
    expect(at(smin, 20, 20)[1]).toBeCloseTo(0.5, 4); // and the colors mix half and half
    expect(at(smin, 5, 60)[1]).toBe(0); // far apart: a's color, and the plain min
    expect(at(smin, 5, 60)[0]).toBeCloseTo(-26.5, 5);
    const slope = (x: number, y: number) => at(smin, x + 1, y)[0] - at(smin, x - 1, y)[0];
    expect(slope(19, 20) / 2).toBeCloseTo(slope(21, 20) / 2, 1);
    expect(Math.abs(slope(19, 20) - slope(21, 20))).toBeLessThan(0.2);

    // A cubic B-spline reproduces a linear ramp exactly: the pattern's red channel is x / 255 per texel.
    const [up] = await render([effectFragment("gather", "return composite_bicubicUp(below, c.uv);")], { size: [512, 8] });
    for (const x of [40, 101, 256, 333, 470]) {
      const u = (x + 0.5) / 512;
      expect(at(up, x, 4, 512)[0]).toBeCloseTo((u * 256 - 0.5) / 255, 3);
    }

    // Against the definition: each pixel is the 4 × 4 texels around it weighted by the uniform cubic B-spline's
    // basis functions. The pattern's blue channel is a disc (1 inside 20 texels of (96, 160), 0 outside), so its
    // edge is where a wrong weight or a misplaced read shows. Bilinear reads carry 8 bits of fraction: 2 decimals.
    const SIZE = 300;
    const [disc] = await render([effectFragment("gather", "return composite_bicubicUp(below, c.uv);")], { size: [SIZE, SIZE] });
    const texel = (x: number, y: number) => ((Math.min(255, Math.max(0, x)) - 96) ** 2 + (Math.min(255, Math.max(0, y)) - 160) ** 2 < 400 ? 1 : 0);
    const basis = (t: number) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6];
    let edge = 0;
    for (let y = 150; y < 225; y += 3)
      for (let x = 80; x < 145; x += 3) {
        const px = ((x + 0.5) / SIZE) * 256 - 0.5;
        const py = ((y + 0.5) / SIZE) * 256 - 0.5;
        const wx = basis(px - Math.floor(px));
        const wy = basis(py - Math.floor(py));
        let want = 0;
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) want += wx[i] * wy[j] * texel(Math.floor(px) - 1 + i, Math.floor(py) - 1 + j);
        if (want > 0.05 && want < 0.95) edge++;
        expect(at(disc, x, y, SIZE)[2], `pixel ${x}, ${y}`).toBeCloseTo(want, 2);
      }
    // The sample crosses the disc's edge often enough to mean something.
    expect(edge).toBeGreaterThan(20);
  });
});

/** The W3C separable blend formulas, and OKLab `color`, on premultiplied RGBA. */
function blendReference(below: number[], above: number[], mode: number): number[] {
  const ab = below[3];
  const as = above[3];
  const cb = below.slice(0, 3).map((v) => v / ab);
  const cs = above.slice(0, 3).map((v) => v / as);
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const B = (b: number, s: number): number => {
    const [b1, s1] = [clamp(b), clamp(s)];
    switch (mode) {
      case 1: return b * s;
      case 2: return b1 + s1 - b1 * s1;
      case 3: return b1 <= 0.5 ? 2 * b1 * s1 : 1 - 2 * (1 - b1) * (1 - s1);
      case 4: {
        const d = b1 <= 0.25 ? ((16 * b1 - 12) * b1 + 4) * b1 : Math.sqrt(b1);
        return s1 <= 0.5 ? b1 - (1 - 2 * s1) * b1 * (1 - b1) : b1 + (2 * s1 - 1) * (d - b1);
      }
      case 5: return b + s;
      case 6: return Math.abs(b - s);
      default: return s;
    }
  };
  let mixed: number[];
  if (mode === 7) {
    const lb = linearToOklab(cb);
    const ls = linearToOklab(cs);
    mixed = oklabToLinear([lb[0], ls[1], ls[2]]).map((v) => Math.max(v, 0));
  } else {
    mixed = cb.map((b, k) => B(b, cs[k]));
  }
  const rgb = [0, 1, 2].map((k) => as * ((1 - ab) * cs[k] + ab * mixed[k]) + (1 - as) * below[k]);
  return [...rgb, as + ab * (1 - as)];
}

function linearToOklab([r, g, b]: number[]): number[] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToLinear([L, a, b]: number[]): number[] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
