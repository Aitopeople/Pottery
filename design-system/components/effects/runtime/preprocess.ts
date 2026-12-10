/**
 * The `preprocess` slot (plan §3.2): page text or a same-origin SVG becomes a mask, then a field texture, once,
 * on the CPU, cached page-wide. Nothing is fetched: text is drawn with the fonts the page has already loaded,
 * an inline `<svg>` is serialised to a blob URL, and an `<img>` is used only when it is same-origin and loaded.
 *
 * A field texture is RGBA8, bottom row first:
 *   R  signed distance to the outline, 0.5 on the edge, ±`range` CSS px at 0 and 1 (negative inside)
 *   G  edge gradient: 0 on the outline rising to 1 at the deepest point inside (a Poisson solve)
 *   B  coverage (the antialiased mask)
 *
 * Distance: the exact Euclidean distance transform of Felzenszwalb and Huttenlocher ("Distance Transforms of
 * Sampled Functions", 2012), run inside and outside, with edge pixels seeded from their coverage so the outline
 * sits between pixels. Edge gradient: ∇²u = −1 inside with u = 0 outside (the "pillow" a soap film makes over
 * the shape), solved coarse to fine with Jacobi sweeps at each level, then normalised; a Poisson edge gradient on a
 * 512² field with 40 sweeps follows the idea of Paper Shaders' liquid-metal preprocessing (Apache-2.0), not its code.
 * Both written for Pottery.
 */

import type { PreprocessSpec, PreprocessTexture } from "../types";

/** The element a layer reads: `data-effect-anchor="<layer id>"`, nearest the canvas first. */
export function findAnchor(container: Element, id: string): Element | null {
  const sel = `[data-effect-anchor="${cssEscape(id)}"]`;
  for (let el: Element | null = container; el; el = el.parentElement) {
    const hit = el.querySelector(sel);
    if (hit) return hit;
  }
  return null;
}

function cssEscape(s: string): string {
  return typeof CSS !== "undefined" && CSS.escape ? CSS.escape(s) : s.replace(/["\\]/g, "\\$&");
}

/** An element's box in the canvas's CSS px, y up (the shaders' `c.px`): [x, y, width, height]. */
export function anchorFrame(container: Element, el: Element): [number, number, number, number] {
  const c = container.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return [r.left - c.left, c.bottom - r.bottom, r.width, r.height];
}

// ---------------------------------------------------------------------------------------------------------
// Fields

const INF = 1e20;

/** 1D squared distance transform of f (length n) into d, using v/z as scratch (Felzenszwalb–Huttenlocher). */
function edt1(f: Float64Array, d: Float64Array, v: Int32Array, z: Float64Array, n: number): void {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dq = q - v[k];
    d[q] = dq * dq + f[v[k]];
  }
}

/** 2D squared distance transform in place over a w×h grid. */
function edt2(grid: Float64Array, w: number, h: number): void {
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    edt1(f, d, v, z, h);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x];
    edt1(f, d, v, z, w);
    for (let x = 0; x < w; x++) grid[y * w + x] = d[x];
  }
}

/**
 * Signed distance in texels from a coverage mask (0–1 per texel): negative inside, 0 on the outline. A texel of
 * partial coverage puts the outline inside it, at `0.5 − coverage` texels from its centre.
 */
export function signedDistance(coverage: Float32Array, w: number, h: number): Float32Array {
  const outer = new Float64Array(w * h);
  const inner = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = coverage[i];
    if (a >= 1) {
      outer[i] = 0;
      inner[i] = INF;
    } else if (a <= 0) {
      outer[i] = INF;
      inner[i] = 0;
    } else {
      const o = Math.max(0, 0.5 - a);
      const n = Math.max(0, a - 0.5);
      outer[i] = o * o;
      inner[i] = n * n;
    }
  }
  edt2(outer, w, h);
  edt2(inner, w, h);
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = Math.sqrt(outer[i]) - Math.sqrt(inner[i]);
  return out;
}

/**
 * Edge gradient: solve ∇²u = −1 where coverage ≥ 0.5, u = 0 elsewhere, coarse to fine (each level starts from the
 * coarser solution, then `sweeps` Jacobi sweeps), and normalise to 0–1. Smooth across the medial axis, unlike
 * a distance, so stripes that follow it bend without creases.
 */
export function edgeGradient(coverage: Float32Array, w: number, h: number, sweeps = 40): Float32Array {
  return drain(edgeGradientSteps(coverage, w, h, sweeps));
}

/** Runs a stepped computation to the end at once. */
function drain<T>(steps: Generator<void, T>): T {
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}

/** Runs a stepped computation, yielding to the event loop whenever a slice has taken more than `sliceMs`. */
async function slices<T>(steps: Generator<void, T>, sliceMs = 8): Promise<T> {
  let start = performance.now();
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
    if (performance.now() - start > sliceMs) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      start = performance.now();
    }
  }
}

/** `edgeGradient` in steps: it yields after every few sweeps, so a caller can spread it over several tasks. */
function* edgeGradientSteps(coverage: Float32Array, w: number, h: number, sweeps: number): Generator<void, Float32Array> {
  // The pyramid: inside masks at each level, finest first.
  const levels: { w: number; h: number; inside: Uint8Array }[] = [];
  let lw = w;
  let lh = h;
  let inside = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) inside[i] = coverage[i] >= 0.5 ? 1 : 0;
  levels.push({ w, h, inside });
  while (lw > 16 && lh > 16) {
    const nw = Math.ceil(lw / 2);
    const nh = Math.ceil(lh / 2);
    const next = new Uint8Array(nw * nh);
    for (let y = 0; y < nh; y++)
      for (let x = 0; x < nw; x++) {
        // A coarse cell is inside when most of its fine cells are.
        let n = 0;
        for (let dy = 0; dy < 2; dy++)
          for (let dx = 0; dx < 2; dx++) {
            const fx = Math.min(lw - 1, 2 * x + dx);
            const fy = Math.min(lh - 1, 2 * y + dy);
            n += inside[fy * lw + fx];
          }
        next[y * nw + x] = n >= 2 ? 1 : 0;
      }
    levels.push({ w: nw, h: nh, inside: next });
    lw = nw;
    lh = nh;
    inside = next;
  }

  let u: Float32Array | null = null;
  let uw = 0;
  let uh = 0;
  for (let li = levels.length - 1; li >= 0; li--) {
    const L = levels[li];
    // The grid spacing at this level, in finest texels: the source term scales with its square.
    const hs = 2 ** li;
    const rhs = hs * hs;
    let cur = new Float32Array(L.w * L.h);
    if (u) {
      for (let y = 0; y < L.h; y++)
        for (let x = 0; x < L.w; x++) cur[y * L.w + x] = u[Math.min(uh - 1, y >> 1) * uw + Math.min(uw - 1, x >> 1)];
    }
    let nxt = new Float32Array(L.w * L.h);
    const n = li === levels.length - 1 ? sweeps * 4 : sweeps;
    for (let s = 0; s < n; s++) {
      for (let y = 0; y < L.h; y++)
        for (let x = 0; x < L.w; x++) {
          const i = y * L.w + x;
          if (!L.inside[i]) {
            nxt[i] = 0;
            continue;
          }
          const l = x > 0 ? cur[i - 1] : 0;
          const r = x < L.w - 1 ? cur[i + 1] : 0;
          const d = y > 0 ? cur[i - L.w] : 0;
          const t = y < L.h - 1 ? cur[i + L.w] : 0;
          nxt[i] = (l + r + d + t + rhs) * 0.25;
        }
      [cur, nxt] = [nxt, cur];
      if (s % 4 === 3) yield;
    }
    u = cur;
    uw = L.w;
    uh = L.h;
  }
  const out = u!;
  let max = 0;
  for (let i = 0; i < out.length; i++) max = Math.max(max, out[i]);
  // sqrt turns the parabolic pillow into a rounder bevel near the edge.
  if (max > 0) for (let i = 0; i < out.length; i++) out[i] = Math.sqrt(out[i] / max);
  return out;
}

/**
 * The field texture: R distance (±range CSS px, 0.5 on the edge), G edge gradient, B coverage. `coverage` is top
 * row first (as Canvas2D gives it); the texture is bottom row first. `texel` is CSS px per texel.
 */
export function fieldTexture(coverage: Float32Array, w: number, h: number, texel: number, range: number, sweeps = 40): PreprocessTexture {
  return packField(coverage, signedDistance(coverage, w, h), edgeGradient(coverage, w, h, sweeps), w, h, texel, range);
}

/**
 * `fieldTexture` without one long task: the edge gradient (about 100 ms for a 512² or 1024 × 300 field on a laptop
 * CPU) runs in slices of about 8 ms with the event loop in between, so input and frames keep going while it runs.
 */
export async function fieldTextureAsync(coverage: Float32Array, w: number, h: number, texel: number, range: number, sweeps = 40): Promise<PreprocessTexture> {
  const dist = signedDistance(coverage, w, h);
  const edge = await slices(edgeGradientSteps(coverage, w, h, sweeps));
  return packField(coverage, dist, edge, w, h, texel, range);
}

function packField(coverage: Float32Array, dist: Float32Array, edge: Float32Array, w: number, h: number, texel: number, range: number): PreprocessTexture {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const row = h - 1 - y;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = (row * w + x) * 4;
      data[o] = byte(0.5 + (dist[i] * texel) / (2 * range));
      data[o + 1] = byte(edge[i]);
      data[o + 2] = byte(coverage[i]);
      data[o + 3] = 255;
    }
  }
  return { width: w, height: h, data };
}

const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);

// ---------------------------------------------------------------------------------------------------------
// Sources

/** Where a source is drawn: its box in the canvas (CSS px, y up) grown by `pad`, and the texture's size. */
export interface FieldLayout {
  /** [x, y, width, height] in the canvas's CSS px, y up: the texture covers exactly this. */
  frame: [number, number, number, number];
  width: number;
  height: number;
  /** CSS px per texel. */
  texel: number;
}

/** The texture covers the element's box grown by `pad` CSS px, with its longest side at most `maxSide` texels. */
export function fieldLayout(box: [number, number, number, number], pad: number, maxSide: number, maxScale = 2): FieldLayout {
  const fw = box[2] + 2 * pad;
  const fh = box[3] + 2 * pad;
  const scale = Math.min(maxScale, maxSide / Math.max(fw, fh, 1));
  const width = Math.max(1, Math.round(fw * scale));
  const height = Math.max(1, Math.round(fh * scale));
  return { frame: [box[0] - pad, box[1] - pad, fw, fh], width, height, texel: fw / width };
}

/** The coverage of a 2D canvas's pixels (alpha), top row first. */
export function coverageOf(ctx: CanvasRenderingContext2D, w: number, h: number): Float32Array {
  const px = ctx.getImageData(0, 0, w, h).data;
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = px[i * 4 + 3] / 255;
  return out;
}

function canvas2d(w: number, h: number): CanvasRenderingContext2D | null {
  if (typeof OffscreenCanvas === "function") {
    const c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
    if (c) return c as unknown as CanvasRenderingContext2D;
  }
  if (typeof document === "undefined") return null;
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d", { willReadFrequently: true });
}

/** A key that changes when the element's text, font or size does. */
export function textKey(el: Element, layout: FieldLayout): string {
  const s = getComputedStyle(el);
  return ["text", el.textContent ?? "", s.font, s.letterSpacing, s.textTransform, layout.frame[2].toFixed(1), layout.frame[3].toFixed(1), layout.width, layout.height].join("|");
}

/**
 * Rasterise an element's text where the page lays it out: each word at its own line box (a Range per word), in
 * the element's computed font, after `document.fonts.ready`. Fonts are whatever the page has loaded; none is
 * fetched. Returns coverage, top row first.
 */
export async function rasterText(container: Element, el: Element, layout: FieldLayout): Promise<Float32Array | null> {
  if (typeof document !== "undefined" && document.fonts?.ready) await document.fonts.ready;
  const ctx = canvas2d(layout.width, layout.height);
  if (!ctx) return null;
  const c = container.getBoundingClientRect();
  const k = 1 / layout.texel;
  // The texture's top-left in client px.
  const left = c.left + layout.frame[0];
  const top = c.bottom - layout.frame[1] - layout.frame[3];
  ctx.setTransform(k, 0, 0, k, -left * k, -top * k);
  ctx.fillStyle = "#000";
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const parent = node.parentElement;
    if (!parent) continue;
    const s = getComputedStyle(parent);
    if (s.visibility === "hidden" || s.display === "none") continue;
    ctx.font = s.font;
    const spacing = s.letterSpacing && s.letterSpacing !== "normal" ? s.letterSpacing : "0px";
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = spacing;
    ctx.textBaseline = "alphabetic";
    const text = node.data;
    const transform = s.textTransform;
    for (const m of text.matchAll(/\S+/g)) {
      range.setStart(node, m.index!);
      range.setEnd(node, m.index! + m[0].length);
      const word = transform === "uppercase" ? m[0].toUpperCase() : transform === "lowercase" ? m[0].toLowerCase() : m[0];
      // A word broken across lines has one rect per line: draw it whole at its first box (rare in headings).
      const r = range.getClientRects()[0];
      if (!r || r.width === 0) continue;
      const metrics = ctx.measureText(word);
      // The Range's box is the font's content area: its top is the font's ascent above the baseline.
      const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
      const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
      const baseline = r.top + (r.height - (ascent + descent)) / 2 + ascent;
      ctx.fillText(word, r.left, baseline);
    }
  }
  range.detach?.();
  return coverageOf(ctx, layout.width, layout.height);
}

/** Why an SVG source cannot be used; null when it can. */
export function svgSourceProblem(el: Element, origin = typeof location !== "undefined" ? location.origin : ""): string | null {
  const tag = el.tagName.toLowerCase();
  if (tag === "svg") return null;
  if (tag === "img") {
    const src = (el as HTMLImageElement).currentSrc || (el as HTMLImageElement).src;
    if (!src) return "the <img> has no src";
    let url: URL;
    try {
      url = new URL(src, origin || undefined);
    } catch {
      return `the <img> src "${src}" is not a URL`;
    }
    if (url.protocol !== "data:" && url.protocol !== "blob:" && url.origin !== origin) return `the <img> is from ${url.origin}; only same-origin images are read`;
    return null;
  }
  return `<${tag}> is neither an inline <svg> nor an <img>`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("the SVG did not decode"));
    img.src = src;
  });
}

/**
 * Rasterise an inline `<svg>` (serialised to a blob URL, drawn at the texture's size) or a same-origin `<img>`,
 * fitted into the texture's frame minus its padding. Returns coverage, top row first.
 */
export async function rasterSvg(el: Element, layout: FieldLayout, pad: number): Promise<Float32Array | null> {
  const problem = svgSourceProblem(el);
  if (problem) throw new Error(problem);
  const ctx = canvas2d(layout.width, layout.height);
  if (!ctx) return null;
  let img: HTMLImageElement;
  let url: string | null = null;
  if (el.tagName.toLowerCase() === "svg") {
    const clone = el.cloneNode(true) as SVGSVGElement;
    const box = el.getBoundingClientRect();
    if (!clone.getAttribute("xmlns")) clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(box.width));
    clone.setAttribute("height", String(box.height));
    // currentColor needs a color outside the page's cascade.
    clone.setAttribute("color", "#000");
    url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
    img = await loadImage(url);
  } else {
    const source = el as HTMLImageElement;
    img = source.complete && source.naturalWidth > 0 ? source : await loadImage(source.currentSrc || source.src);
  }
  try {
    const k = 1 / layout.texel;
    ctx.drawImage(img, pad * k, pad * k, layout.width - 2 * pad * k, layout.height - 2 * pad * k);
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
  return coverageOf(ctx, layout.width, layout.height);
}

// ---------------------------------------------------------------------------------------------------------
// The page-wide cache

const CACHE_LIMIT = 8;
const cache = new Map<string, Promise<Record<string, PreprocessTexture>>>();

/** The result for a key: made once and shared by every canvas on the page; the eight most recent are kept. */
export function cached(key: string, make: () => Promise<Record<string, PreprocessTexture>>): Promise<Record<string, PreprocessTexture>> {
  let hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  hit = make();
  cache.set(key, hit);
  // A failure is not cached: the next measure tries again.
  hit.catch(() => cache.get(key) === hit && cache.delete(key));
  while (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  return hit;
}

/** For tests. */
export function clearPreprocessCache(): void {
  cache.clear();
}

// ---------------------------------------------------------------------------------------------------------
// Anchors for shapes

/**
 * The preprocess step of a shape placed by `units: "anchor"`: the box of the element marked
 * `data-effect-anchor="<layer id>"`, as `x_frame` ([x, y, width, height] in canvas px, y up). Zero size when the
 * shape is not anchored or the element is missing: the shape then places itself on the canvas.
 */
export const anchorPreprocess: PreprocessSpec = {
  textures: [],
  measure({ layer, props, container }) {
    if (props.units !== "anchor") return { extra: { frame: [0, 0, 0, 0] } };
    const el = findAnchor(container, layer);
    return { extra: { frame: el ? anchorFrame(container, el) : [0, 0, 0, 0] } };
  },
};
