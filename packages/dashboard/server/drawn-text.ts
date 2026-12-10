import { contrastRatio, type Image, luminance, type Rect } from "./png.js";

/**
 * Contrast of text a canvas draws (text-mask, neon, liquid metal on a heading), measured from pixels the way
 * WCAG technique G18 measures text over an image: the color two pixels inside a letter against the
 * background next to it. The page keeps the text in the DOM, transparent while the canvas draws it
 * (`data-effect-live`), so the DOM contrast checks see nothing there; this is the check that does.
 *
 * It reads four screenshots of one still, at one device pixel per CSS pixel:
 *   frame    the still as a person sees it
 *   without  the same still with the letters taken out of the canvas (what is under them); may be missing
 *   black    only the DOM copy, painted black
 *   white    only the DOM copy, painted white: black and white differ by exactly the letters' coverage
 */

/** Why a text got its verdict. */
export type DrawnReason =
  /** The low end of its contrast (P5) meets the minimum. */
  | "ok"
  /** Some of the letters' area is below the minimum, some is not: a person has to look. */
  | "below-in-part"
  /** Even its best pixel is below the minimum. */
  | "below-everywhere"
  /**
   * The letters are drawn as a line along their outline (neon): the inside of a letter is not its color, so
   * the inner pixels say nothing. `contrast` is the line's, against the glow or background beside it. Whether
   * that glow is the letter or its background is a person's call: always a case to look at.
   */
  | "outline"
  /** Strokes too thin to have a pixel two pixels inside them: nothing to measure by this method. */
  | "thin-strokes"
  /** No background could be found next to or under the letters. */
  | "no-background";

export interface DrawnTextMeasure {
  selector: string;
  /** `text`, or `graphic` for an SVG or image source (WCAG 1.4.11, 3:1). */
  kind: "text" | "graphic";
  /** Large text (24 px, or 18.66 px bold): 3:1 instead of 4.5:1. */
  large: boolean;
  needs: number;
  /** Over the letters' inner pixels, each against its own nearby background. Cut to two decimals, never rounded up. */
  contrast: { min: number; p5: number; median: number; max: number } | null;
  /** Share of the inner pixels below `needs`, 0–1. */
  below: number | null;
  /** The pair with the lowest contrast: the letter's color, the background's, and the pixel (CSS px in the viewport). */
  worst: { text: string; background: string; x: number; y: number } | null;
  reason: DrawnReason;
}

export interface DrawnTextInput {
  selector: string;
  kind: "text" | "graphic";
  large: boolean;
  needs: number;
  /** The text's box in the screenshots' pixels. */
  rect: Rect;
  frame: Image;
  without: Image | null;
  black: Image;
  white: Image;
}

/** Coverage a pixel needs to count as inside a letter, before one pixel is taken off the edge. */
const INSIDE = 0.95;
/** Fewer inner pixels than this is not a measurement. */
const MIN_INNER = 12;
/** The background is read 2 to 4 px outside the letters. */
const RING = { from: 2, to: 4 };
/** The canvas may draw the letters bolder than the DOM copy (text-mask's `grow`): follow their color this far out. */
const GROW = { steps: 6, tolerance: 10 };
/** Letters are an outline when the pixels along their edge have this many times the contrast of the pixels inside them (medians). */
const OUTLINE_TIMES = 2;
/** Room around the text's box for the ring. */
const PAD = RING.to + GROW.steps + 2;

const cut2 = (n: number) => Math.floor(n * 100) / 100;
const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

/** Grow a set by one pixel in every direction (8 neighbours), `times` times. */
function dilate(set: Uint8Array, w: number, h: number, times: number): Uint8Array {
  let cur = set;
  for (let t = 0; t < times; t++) {
    const next = new Uint8Array(cur);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (cur[y * w + x]) continue;
        search: for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < w && ny < h && cur[ny * w + nx]) {
              next[y * w + x] = 1;
              break search;
            }
          }
        }
      }
    }
    cur = next;
  }
  return cur;
}

export function measureDrawnText(input: DrawnTextInput): DrawnTextMeasure {
  const { frame, without, black, white, needs } = input;
  const base = { selector: input.selector, kind: input.kind, large: input.large, needs };
  const none = (reason: DrawnReason): DrawnTextMeasure => ({ ...base, contrast: null, below: null, worst: null, reason });

  const x0 = Math.max(0, Math.floor(input.rect.x) - PAD);
  const y0 = Math.max(0, Math.floor(input.rect.y) - PAD);
  const x1 = Math.min(frame.width, Math.ceil(input.rect.x + input.rect.width) + PAD);
  const y1 = Math.min(frame.height, Math.ceil(input.rect.y + input.rect.height) + PAD);
  const w = x1 - x0;
  const h = y1 - y0;
  if (w <= 0 || h <= 0) return none("thin-strokes");
  const at = (image: Image, i: number) => ((y0 + Math.floor(i / w)) * image.width + x0 + (i % w)) * 4;

  // Coverage: the DOM copy painted black and painted white differ by its alpha.
  const core = new Uint8Array(w * h);
  const glyph = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const k = at(black, i);
    const coverage = (Math.abs(black.data[k] - white.data[k]) + Math.abs(black.data[k + 1] - white.data[k + 1]) + Math.abs(black.data[k + 2] - white.data[k + 2])) / 765;
    if (coverage >= INSIDE) core[i] = 1;
    if (coverage >= 0.5) glyph[i] = 1;
  }
  const copy = Uint8Array.from(glyph);
  // Inner pixels: fully covered, and so is every neighbour (G18's "two pixels in").
  const isInner = new Uint8Array(w * h);
  const inner: number[] = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!core[i]) continue;
      let all = true;
      for (let dy = -1; dy <= 1 && all; dy++) for (let dx = -1; dx <= 1; dx++) if (!core[i + dy * w + dx]) all = false;
      if (all) {
        inner.push(i);
        isInner[i] = 1;
      }
    }
  }
  if (inner.length < MIN_INNER) return none("thin-strokes");

  // The letters as drawn: the DOM copy's, and pixels next to them of the same color (a bolder outline).
  let edge: number[] = [];
  for (let i = 0; i < w * h; i++) if (glyph[i]) edge.push(i);
  for (let step = 0; step < GROW.steps && edge.length; step++) {
    const added: number[] = [];
    for (const i of edge) {
      const x = i % w;
      const y = Math.floor(i / w);
      const k = at(frame, i);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx;
          if (glyph[j]) continue;
          const n = at(frame, j);
          if (Math.max(Math.abs(frame.data[k] - frame.data[n]), Math.abs(frame.data[k + 1] - frame.data[n + 1]), Math.abs(frame.data[k + 2] - frame.data[n + 2])) > GROW.tolerance) continue;
          glyph[j] = 1;
          added.push(j);
        }
      }
    }
    edge = added;
  }

  // The ring, and for every pixel the ring pixel nearest to it (breadth first from the ring).
  const near = dilate(glyph, w, h, RING.from - 1);
  const far = dilate(near, w, h, RING.to - RING.from + 1);
  const nearest = new Int32Array(w * h).fill(-1);
  let wave: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (far[i] && !near[i]) {
      nearest[i] = i;
      wave.push(i);
    }
  }
  while (wave.length) {
    const next: number[] = [];
    for (const i of wave) {
      const x = i % w;
      const y = Math.floor(i / w);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx;
          // Only through the letters: a ring pixel across a gap belongs to another stroke's background.
          if (nearest[j] !== -1 || !near[j]) continue;
          nearest[j] = nearest[i];
          next.push(j);
        }
      }
    }
    wave = next;
  }

  const rgb = (image: Image, i: number): [number, number, number] => {
    const k = at(image, i);
    return [image.data[k], image.data[k + 1], image.data[k + 2]];
  };
  const values: number[] = [];
  let worst: { value: number; i: number; background: [number, number, number] } | null = null;
  for (const i of inner) {
    const text = luminance(rgb(frame, i));
    const pairs: [number, number, number][] = [];
    if (nearest[i] !== -1) pairs.push(rgb(frame, nearest[i]));
    if (without) pairs.push(rgb(without, i));
    if (!pairs.length) continue;
    // The lower of the two: a halo next to a letter is its background, and so is what lies under it.
    let value = Infinity;
    let background = pairs[0];
    for (const p of pairs) {
      const c = contrastRatio(text, luminance(p));
      if (c < value) {
        value = c;
        background = p;
      }
    }
    values.push(value);
    if (!worst || value < worst.value) worst = { value, i, background };
  }
  if (!values.length || !worst) return none("no-background");

  const summarize = (list: number[]) => {
    const sorted = [...list].sort((a, b) => a - b);
    const pick = (share: number) => sorted[Math.min(sorted.length - 1, Math.floor(share * (sorted.length - 1)))];
    return { min: sorted[0], p5: pick(0.05), median: pick(0.5), max: sorted[sorted.length - 1] };
  };
  const report = (list: number[], low: { i: number; background: [number, number, number] }, reason: (stats: ReturnType<typeof summarize>) => DrawnReason): DrawnTextMeasure => {
    const stats = summarize(list);
    return {
      ...base,
      contrast: { min: cut2(stats.min), p5: cut2(stats.p5), median: cut2(stats.median), max: cut2(stats.max) },
      below: Math.ceil((list.filter((v) => v < needs).length / list.length) * 1000) / 1000,
      worst: { text: hex(...rgb(frame, low.i)), background: hex(...low.background), x: x0 + (low.i % w), y: y0 + Math.floor(low.i / w) },
      reason: reason(stats),
    };
  };
  const inside = summarize(values);
  if (inside.max < needs) {
    // Nothing inside the letters stands out. A line along their outline may: the edge of the DOM copy, one pixel either way.
    const band = dilate(copy, w, h, 1);
    const line: number[] = [];
    let low: { value: number; i: number; background: [number, number, number] } | null = null;
    for (let i = 0; i < w * h; i++) {
      if (!band[i] || isInner[i] || nearest[i] === -1) continue;
      const background = rgb(frame, nearest[i]);
      const value = contrastRatio(luminance(rgb(frame, i)), luminance(background));
      line.push(value);
      if (!low || value < low.value) low = { value, i, background };
    }
    // Measured on neon: the line's median contrast was 2.6 where the inside's was 1.26. Filled letters never
    // show this: their edge is a blend of their inside and the background.
    if (low && line.length && summarize(line).median >= inside.median * OUTLINE_TIMES) return report(line, low, () => "outline");
  }
  return report(values, worst, (stats) => (stats.max < needs ? "below-everywhere" : stats.p5 < needs ? "below-in-part" : "ok"));
}

/** The verdict over every still of a filmstrip: the worst reason a text got in any of them. */
export type DrawnVerdict = "pass" | "review" | "fail";

export function drawnVerdict(reasons: DrawnReason[]): DrawnVerdict {
  if (reasons.includes("below-everywhere")) return "fail";
  return reasons.some((r) => r !== "ok") ? "review" : "pass";
}
