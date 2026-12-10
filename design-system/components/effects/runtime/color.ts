/**
 * The CPU side of the effects color pipeline: token colors in, OKLab out. Shaders mix gradients in OKLab
 * (`color.oklab`, `color.ramp`), so this resolves each token once, where the canvas sits (so the theme and
 * `light-dark()` apply), and again only when the theme changes.
 *
 * Conversion matrices: OKLab from Björn Ottosson, "A perceptual color space for image processing" (2020);
 * Lab, display-p3 and XYZ from the sample code of CSS Color Module Level 4 (W3C).
 */

/** A color in OKLab with straight alpha: L 0–1, a and b about −0.4…0.4, alpha 0–1. */
export interface Oklab {
  L: number;
  a: number;
  b: number;
  alpha: number;
}

/** OKLCh: L 0–1, C ≥ 0, h in radians (any range once unwrapped), alpha 0–1. */
export interface Oklch {
  L: number;
  C: number;
  h: number;
  alpha: number;
}

type Vec3 = [number, number, number];
type Mat3 = [Vec3, Vec3, Vec3];

const TRANSPARENT: Oklab = Object.freeze({ L: 0, a: 0, b: 0, alpha: 0 });

const mul = (m: Mat3, v: Vec3): Vec3 => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

export function srgbToLinear(c: number): number {
  const a = Math.abs(c);
  return Math.sign(c) * (a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4);
}

export function linearToSrgb(c: number): number {
  const a = Math.abs(c);
  return Math.sign(c) * (a <= 0.0031308 ? 12.92 * a : 1.055 * a ** (1 / 2.4) - 0.055);
}

const LINEAR_TO_LMS: Mat3 = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
];
const LMS_TO_OKLAB: Mat3 = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
];
const OKLAB_TO_LMS: Mat3 = [
  [1, 0.3963377774, 0.2158037573],
  [1, -0.1055613458, -0.0638541728],
  [1, -0.0894841775, -1.291485548],
];
const LMS_TO_LINEAR: Mat3 = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.707614701],
];
const P3_TO_XYZ: Mat3 = [
  [0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
  [0.2289745640697488, 0.6917385218365064, 0.079286914093745],
  [0, 0.04511338185890264, 1.043944368900976],
];
const XYZ_TO_LINEAR: Mat3 = [
  [3.2409699419045226, -1.537383177570094, -0.4986107602930034],
  [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559],
  [0.05563007969699366, -0.20397695888897652, 1.0569715142428786],
];
const D50_TO_D65: Mat3 = [
  [0.955473421488075, -0.02309845494876471, 0.06325924320057072],
  [-0.0283697093338637, 1.0099953980813041, 0.021041441191917323],
  [0.012314014864481998, -0.020507649298898964, 1.330365926242124],
];

/** Linear sRGB (may be outside 0–1) → OKLab. */
export function linearToOklab([r, g, b]: Vec3, alpha = 1): Oklab {
  const [l, m, s] = mul(LINEAR_TO_LMS, [r, g, b]).map(Math.cbrt) as Vec3;
  const [L, a, bb] = mul(LMS_TO_OKLAB, [l, m, s]);
  return { L, a, b: bb, alpha };
}

/** OKLab → linear sRGB (may be outside 0–1 for colors outside the sRGB gamut). */
export function oklabToLinear({ L, a, b }: Oklab): Vec3 {
  const [l, m, s] = mul(OKLAB_TO_LMS, [L, a, b]).map((v) => v * v * v) as Vec3;
  return mul(LMS_TO_LINEAR, [l, m, s]);
}

export function toOklch({ L, a, b, alpha }: Oklab): Oklch {
  return { L, C: Math.hypot(a, b), h: Math.atan2(b, a), alpha };
}

export function fromOklch({ L, C, h, alpha }: Oklch): Oklab {
  return { L, a: C * Math.cos(h), b: C * Math.sin(h), alpha };
}

/** Below this chroma a color has no meaningful hue (CSS Color 4 calls it powerless). */
const ACHROMATIC = 2e-4;

/**
 * Hues made continuous for a gradient: each stop's hue is moved by whole turns so it is within π of the
 * previous one, and the ramp takes the short way round the wheel. A grey stop has no hue of its own; it
 * borrows its neighbour's, so a gradient into grey does not swing through other hues on the way.
 */
export function unwrapHues(stops: readonly Oklch[]): Oklch[] {
  const out = stops.map((s) => ({ ...s }));
  const chromatic = out.map((s) => s.C > ACHROMATIC);
  const first = chromatic.indexOf(true);
  if (first === -1) return out.map((s) => ({ ...s, h: 0 }));
  for (let i = 0; i < first; i++) out[i].h = out[first].h;
  for (let i = first + 1; i < out.length; i++) if (!chromatic[i]) out[i].h = out[i - 1].h;
  for (let i = 1; i < out.length; i++) {
    const prev = out[i - 1].h;
    let h = out[i].h;
    while (h - prev > Math.PI) h -= 2 * Math.PI;
    while (h - prev < -Math.PI) h += 2 * Math.PI;
    out[i].h = h;
  }
  return out;
}

/**
 * Ramp stops packed for `color_ramp` / `color_rampLch`: 8 × vec4 of (color, position), unused stops
 * repeating the last one. `space: "oklch"` unwraps the hues first.
 */
export function packRamp(stops: readonly { color: Oklab; at: number }[], space: "oklab" | "oklch" = "oklab"): Float32Array {
  const out = new Float32Array(32);
  const sorted = [...stops].sort((x, y) => x.at - y.at).slice(0, 8);
  const colors = space === "oklch" ? unwrapHues(sorted.map((s) => toOklch(s.color))).map((c) => [c.L, c.C, c.h]) : sorted.map((s) => [s.color.L, s.color.a, s.color.b]);
  for (let i = 0; i < 8; i++) {
    const k = Math.min(i, sorted.length - 1);
    if (k < 0) break;
    out.set([...colors[k], sorted[k].at], i * 4);
  }
  return out;
}

// ----- Parsing computed color strings -----

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i;

/** A CSS number, percentage or angle; `none` is 0. `pct` is what 100% means; angles return radians. */
function component(token: string, pct: number): number | null {
  if (token === "none") return 0;
  const m = NUMBER.exec(token);
  if (!m) return null;
  const n = Number(m[0]);
  const unit = token.slice(m[0].length).toLowerCase();
  switch (unit) {
    case "":
      return n;
    case "%":
      return (n / 100) * pct;
    case "deg":
      return (n * Math.PI) / 180;
    case "rad":
      return n;
    case "grad":
      return (n * Math.PI) / 200;
    case "turn":
      return n * 2 * Math.PI;
    default:
      return null;
  }
}

function args(body: string): { values: string[]; alpha: string | undefined } {
  const [main, alpha] = body.split("/").map((s) => s.trim());
  return { values: main.split(/[\s,]+/).filter(Boolean), alpha: alpha ?? (main.includes(",") ? main.split(/\s*,\s*/)[3] : undefined) };
}

function hex(text: string): Oklab | null {
  const h = text.slice(1);
  if (!/^[0-9a-f]+$/i.test(h) || ![3, 4, 6, 8].includes(h.length)) return null;
  const full = h.length <= 4 ? [...h].map((c) => c + c).join("") : h;
  const n = [0, 2, 4, 6].map((i) => (i < full.length ? parseInt(full.slice(i, i + 2), 16) / 255 : 1));
  return linearToOklab([srgbToLinear(n[0]), srgbToLinear(n[1]), srgbToLinear(n[2])], n[3]);
}

function labToXyzD50(L: number, a: number, b: number): Vec3 {
  const kappa = 24389 / 27;
  const epsilon = 216 / 24389;
  const f1 = (L + 16) / 116;
  const f0 = a / 500 + f1;
  const f2 = f1 - b / 200;
  const x = f0 ** 3 > epsilon ? f0 ** 3 : (116 * f0 - 16) / kappa;
  const y = L > kappa * epsilon ? f1 ** 3 : L / kappa;
  const z = f2 ** 3 > epsilon ? f2 ** 3 : (116 * f2 - 16) / kappa;
  return [x * 0.9642956764295677, y, z * 0.8251046025104602];
}

/**
 * Parses the color formats browsers serialize computed colors in: hex, `rgb()`/`rgba()`, `oklch()`,
 * `oklab()`, `lab()`, `lch()`, `color(srgb | srgb-linear | display-p3 | xyz | xyz-d65 | xyz-d50 …)` and
 * `transparent`. Returns null for anything else (named colors, `hsl()`, relative colors), which
 * `resolveColor` hands to a canvas instead.
 */
export function parseColor(text: string): Oklab | null {
  const s = text.trim().toLowerCase();
  if (s === "transparent") return { ...TRANSPARENT };
  if (s.startsWith("#")) return hex(s);
  const fn = /^([a-z0-9-]+)\((.*)\)$/.exec(s);
  if (!fn) return null;
  const { values, alpha: alphaText } = args(fn[2]);
  const alpha = alphaText === undefined ? 1 : component(alphaText, 1);
  if (alpha === null) return null;
  const a = Math.min(1, Math.max(0, alpha));
  const nums = (pcts: number[], offset = 0) => {
    const out = pcts.map((p, i) => component(values[i + offset] ?? "", p));
    return out.some((v) => v === null) ? null : (out as number[]);
  };
  switch (fn[1]) {
    case "rgb":
    case "rgba": {
      const v = nums([255, 255, 255]);
      return v && linearToOklab(v.map((c) => srgbToLinear(c / 255)) as Vec3, a);
    }
    case "oklab": {
      const v = nums([1, 0.4, 0.4]);
      return v && { L: v[0], a: v[1], b: v[2], alpha: a };
    }
    case "oklch": {
      const v = nums([1, 0.4, 1]);
      return v && fromOklch({ L: v[0], C: v[1], h: hueRadians(values[2], v[2]), alpha: a });
    }
    case "lab": {
      const v = nums([100, 125, 125]);
      return v && linearToOklab(mul(XYZ_TO_LINEAR, mul(D50_TO_D65, labToXyzD50(v[0], v[1], v[2]))), a);
    }
    case "lch": {
      const v = nums([100, 150, 1]);
      if (!v) return null;
      const h = hueRadians(values[2], v[2]);
      const xyz = labToXyzD50(v[0], v[1] * Math.cos(h), v[1] * Math.sin(h));
      return linearToOklab(mul(XYZ_TO_LINEAR, mul(D50_TO_D65, xyz)), a);
    }
    case "color": {
      const space = values[0];
      const v = nums([1, 1, 1], 1);
      if (!v) return null;
      const c = v as Vec3;
      if (space === "srgb") return linearToOklab(c.map(srgbToLinear) as Vec3, a);
      if (space === "srgb-linear") return linearToOklab(c, a);
      if (space === "display-p3") return linearToOklab(mul(XYZ_TO_LINEAR, mul(P3_TO_XYZ, c.map(srgbToLinear) as Vec3)), a);
      if (space === "xyz" || space === "xyz-d65") return linearToOklab(mul(XYZ_TO_LINEAR, c), a);
      if (space === "xyz-d50") return linearToOklab(mul(XYZ_TO_LINEAR, mul(D50_TO_D65, c)), a);
      return null;
    }
    default:
      return null;
  }
}

/** A hue component: a bare number is degrees in CSS; `component` already turned units into radians. */
function hueRadians(token: string | undefined, value: number): number {
  return token !== undefined && NUMBER.exec(token)?.[0] === token ? (value * Math.PI) / 180 : value;
}

// ----- Resolving tokens where the canvas is -----

let canvasContext: CanvasRenderingContext2D | null | undefined;
const canvasCache = new Map<string, Oklab>();

/**
 * The 1×1 canvas fallback, for formats `parseColor` does not read: the canvas normalizes the string
 * (names and `hsl()` become hex) or, failing that, paints it and reads the pixel back (8-bit).
 */
function parseWithCanvas(text: string, doc: Document): Oklab | null {
  const cached = canvasCache.get(text);
  if (cached) return cached;
  if (canvasContext === undefined) {
    try {
      const canvas = doc.createElement("canvas");
      canvas.width = canvas.height = 1;
      canvasContext = canvas.getContext("2d", { willReadFrequently: true });
    } catch {
      canvasContext = null;
    }
  }
  const ctx = canvasContext;
  if (!ctx) return null;
  ctx.fillStyle = "#000";
  ctx.fillStyle = text;
  let result = typeof ctx.fillStyle === "string" ? parseColor(ctx.fillStyle) : null;
  if (!result) {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    result = a === 0 ? { ...TRANSPARENT } : linearToOklab([srgbToLinear(r / 255), srgbToLinear(g / 255), srgbToLinear(b / 255)], a / 255);
  }
  if (canvasCache.size > 256) canvasCache.clear();
  canvasCache.set(text, result);
  return result;
}

/** The computed `color` of a hidden probe inside `el` styled with `value`, or "" when it cannot be read. */
function computedColor(value: string, el: Element): string {
  const doc = el.ownerDocument;
  const view = doc.defaultView;
  if (!view || !el.isConnected) return "";
  const probe = doc.createElement("span");
  probe.hidden = true;
  probe.style.color = value;
  if (!probe.style.color) return "";
  el.appendChild(probe);
  try {
    return view.getComputedStyle(probe).color;
  } finally {
    probe.remove();
  }
}

/**
 * A design token or CSS color as OKLab, as it applies at `el`: `--color-brand-500`, `var(--x)` or any CSS
 * color. The value is read through the computed `color` of a probe inside `el`, so `var()` chains,
 * `light-dark()`, `color-mix()` and the element's theme all resolve the way the page shows them. Returns
 * transparent when the token does not resolve (an undefined variable, a detached element). A variable that
 * holds something other than a color resolves to the color inherited at `el`, as CSS would.
 *
 * Call it when a canvas mounts and from `watchTheme`, never in the frame loop: it reads styles.
 */
export function resolveColor(token: string, el: Element): Oklab {
  const value = token.trim().startsWith("--") ? `var(${token.trim()})` : token.trim();
  // An undefined variable would leave the probe inheriting its parent's color; report it as missing.
  const name = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value)?.[1];
  const view = el.ownerDocument.defaultView;
  if (name && el.isConnected && view && !view.getComputedStyle(el).getPropertyValue(name).trim()) return { ...TRANSPARENT };
  const computed = computedColor(value, el) || (value.startsWith("var(") ? "" : value);
  if (!computed) return { ...TRANSPARENT };
  return parseColor(computed) ?? parseWithCanvas(computed, el.ownerDocument) ?? { ...TRANSPARENT };
}

/** Whether `el` is in a dark color scheme (`Ctx.dark`): the scheme `light-dark()` resolves to there. */
export function isDark(el: Element): boolean {
  const probed = computedColor("light-dark(#000000, #ffffff)", el);
  if (probed) return (parseColor(probed)?.L ?? 0) > 0.5;
  return el.ownerDocument.defaultView?.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

/** Attributes whose change on `el` or an ancestor can change what tokens resolve to. */
export const THEME_ATTRIBUTES = ["class", "style", "data-theme", "data-color-scheme"];

/**
 * Calls `onChange` (at most once per task) when the theme where `el` sits may have changed: one of
 * `THEME_ATTRIBUTES` changing value on `el` or an ancestor, or the system color scheme changing. Re-resolve
 * the colors then. Ancestors are the ones at the time of the call. Returns a function that stops watching.
 */
export function watchTheme(el: Element, onChange: () => void): () => void {
  const view = el.ownerDocument.defaultView;
  if (!view) return () => {};
  let stopped = false;
  let pending = false;
  const fire = () => {
    if (pending || stopped) return;
    pending = true;
    queueMicrotask(() => {
      pending = false;
      if (!stopped) onChange();
    });
  };
  const observer = new view.MutationObserver((records) => {
    if (records.some((r) => r.oldValue !== (r.target as Element).getAttribute(r.attributeName ?? ""))) fire();
  });
  for (let node: Element | null = el; node; node = node.parentElement) {
    observer.observe(node, { attributes: true, attributeFilter: THEME_ATTRIBUTES, attributeOldValue: true });
  }
  const scheme = view.matchMedia?.("(prefers-color-scheme: dark)");
  scheme?.addEventListener?.("change", fire);
  return () => {
    stopped = true;
    observer.disconnect();
    scheme?.removeEventListener?.("change", fire);
  };
}
