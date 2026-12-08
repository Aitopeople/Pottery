import { createRequire } from "node:module";
import type * as Culori from "culori";

// culori's ESM entry is 150+ source files (~150 ms to load, paid by every CLI command, even --help);
// its CJS entry is one bundled file. Same API, loaded through require.
const { clampChroma, converter, differenceEuclidean, formatHex, formatHex8, parse, wcagContrast, wcagLuminance } = createRequire(import.meta.url)("culori") as typeof Culori;

const toOklch = converter("oklch");

/**
 * Palette grades and the relative luminance each one aims for.
 * Grades follow the USWDS "magic number" idea: a grade difference of 40 aims at 3:1,
 * 50 at 4.5:1 and 70 at 7:1. Targets sit at the middle of each luminance band, so the
 * rule holds for generated values; the real ratio is still checked before Apply.
 */
export const GRADE_LUMINANCE: Record<number, number> = {
  0: 1,
  5: 0.89,
  10: 0.785,
  20: 0.575,
  30: 0.4,
  40: 0.275,
  50: 0.179,
  60: 0.112,
  70: 0.06,
  80: 0.03,
  90: 0.01,
  95: 0.004,
  100: 0,
};

export const GRADES = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95];

/** Lower chroma at the light and dark ends so tints and shades do not look neon. */
function chromaFactor(grade: number): number {
  if (grade <= 5) return 0.25;
  if (grade <= 10) return 0.4;
  if (grade <= 20) return 0.7;
  if (grade >= 95) return 0.35;
  if (grade >= 90) return 0.55;
  return 1;
}

export interface HueChroma {
  hue: number;
  chroma: number;
}

export function seedToHueChroma(seed: string | HueChroma): HueChroma {
  if (typeof seed !== "string") return seed;
  const parsed = parse(seed);
  if (!parsed) throw new Error(`Invalid color seed: ${seed}`);
  const lch = toOklch(parsed);
  return { hue: lch.h ?? 0, chroma: lch.c ?? 0 };
}

/** Find the sRGB color with the given hue/chroma whose WCAG luminance matches the target. */
export function colorAtLuminance(target: number, hc: HueChroma): string {
  if (target >= 1) return "#ffffff";
  if (target <= 0) return "#000000";
  let lo = 0;
  let hi = 1;
  let best = "#000000";
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    const color = clampChroma({ mode: "oklch", l: mid, c: hc.chroma, h: hc.hue }, "oklch");
    const lum = wcagLuminance(color);
    best = formatHex(color);
    if (lum < target) lo = mid;
    else hi = mid;
  }
  return best;
}

export function generateScale(seed: string | HueChroma, withEnds = false): Record<string, string> {
  const hc = seedToHueChroma(seed);
  const scale: Record<string, string> = {};
  if (withEnds) scale["0"] = "#ffffff";
  for (const grade of GRADES) {
    scale[String(grade)] = colorAtLuminance(GRADE_LUMINANCE[grade], {
      hue: hc.hue,
      chroma: hc.chroma * chromaFactor(grade),
    });
  }
  if (withEnds) scale["100"] = "#000000";
  return scale;
}

/** Contrast rounded for display. Pass/fail must use contrastExact: 4.496 shows as 4.5 but fails AA. */
export function contrastRatio(a: string, b: string): number {
  return Math.round(wcagContrast(a, b) * 100) / 100;
}

export function contrastExact(a: string, b: string): number {
  return wcagContrast(a, b);
}

export function isColor(value: string): boolean {
  return parse(value) !== undefined;
}

export function normalizeHex(value: string): string | undefined {
  const parsed = parse(value);
  return parsed ? formatHex(parsed) : undefined;
}

/** One key per color however it is written: hex, with the alpha channel only when it is not opaque. */
export function colorKey(value: string): string | undefined {
  const parsed = parse(value);
  if (!parsed) return undefined;
  return parsed.alpha !== undefined && parsed.alpha < 1 ? formatHex8(parsed) : formatHex(parsed);
}

const oklabDistance = differenceEuclidean("oklab");

/**
 * Euclidean distance in OKLab, where about 0.02 is the smallest difference people notice. Undefined
 * when either value is not a color.
 */
export function colorDistance(a: string, b: string): number | undefined {
  const pa = parse(a);
  const pb = parse(b);
  return pa && pb ? oklabDistance(pa, pb) : undefined;
}
