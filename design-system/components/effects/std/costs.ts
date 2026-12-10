import type { ChunkId } from "./index";

/** The flat gradient's own time in the same runs: what `relative` 1 means. */
export const COST_BASELINE_MS = 4.7;

/**
 * Measured cost of one call of each chunk per pixel (`BENCH` in testing.ts): mean ms per frame on
 * SwiftShader (Chromium's CPU renderer, the one verify uses) at 1280×720, median of 7 runs of 10 frames with a 1×1 readPixels per frame, as in
 * `docs/research/몰입형 인터랙티브 조사 노트/shader_cost_probe.md`. `relative` divides by a flat gradient with one
 * sin measured in the same runs (4.7 ms), so 1 means about free: the pass itself costs that much.
 * Written by design-system/scripts/effects-cost-probe.mjs; measure again rather than edit by hand.
 */
export const COSTS: Record<ChunkId, { ms: number; relative: number }> = {
  "coord.fit": { ms: 5.7, relative: 1.2 },
  "coord.aspect": { ms: 5.5, relative: 1.2 },
  "coord.rotate2": { ms: 5.5, relative: 1.2 },
  "coord.polar": { ms: 6.1, relative: 1.3 },
  "coord.perspective": { ms: 4.8, relative: 1 },
  "noise.hash": { ms: 5.8, relative: 1.2 },
  "noise.ign": { ms: 3.6, relative: 0.8 },
  "noise.value2": { ms: 11, relative: 2.3 },
  "noise.simplex2": { ms: 13.7, relative: 2.9 },
  "noise.perlin3": { ms: 42.8, relative: 9.2 },
  "noise.fbm": { ms: 49.4, relative: 10.6 },
  "noise.warp1": { ms: 139.8, relative: 29.9 },
  "noise.warp2": { ms: 220.4, relative: 47.2 },
  "noise.voronoi": { ms: 63.6, relative: 13.6 },
  "pattern.idwPoints": { ms: 15.5, relative: 3.3 },
  "pattern.ribbon": { ms: 6.5, relative: 1.4 },
  "pattern.polarRays": { ms: 10.4, relative: 2.2 },
  "pattern.metaball": { ms: 24.4, relative: 5.2 },
  "pattern.triWarp": { ms: 21.6, relative: 4.6 },
  "pattern.hashCells": { ms: 55.7, relative: 11.9 },
  "pattern.curveGlow": { ms: 7.4, relative: 1.6 },
  "sdf.circle": { ms: 4.3, relative: 0.9 },
  "sdf.ring": { ms: 4.3, relative: 0.9 },
  "sdf.arc": { ms: 6.7, relative: 1.4 },
  "sdf.box": { ms: 4.9, relative: 1.1 },
  "sdf.roundedBox": { ms: 5.4, relative: 1.2 },
  "sdf.capsule": { ms: 4.9, relative: 1 },
  "sdf.smin": { ms: 4.9, relative: 1.1 },
  "sdf.aastep": { ms: 6, relative: 1.3 },
  "sdf.capsuleTrail": { ms: 59.4, relative: 12.7 },
  "color.oklab": { ms: 8.9, relative: 1.9 },
  "color.ramp": { ms: 25.6, relative: 5.5 },
  "color.cosinePalette": { ms: 5, relative: 1.1 },
  "color.hueRotate": { ms: 9.4, relative: 2 },
  "color.blend": { ms: 5.7, relative: 1.2 },
  "finish.tonemap": { ms: 5, relative: 1.1 },
  "finish.dither": { ms: 4.9, relative: 1.1 },
  "finish.grain": { ms: 6.6, relative: 1.4 },
  "finish.bayer": { ms: 8.9, relative: 1.9 },
  "finish.halftoneCell": { ms: 5.9, relative: 1.3 },
  "finish.vignette": { ms: 5.5, relative: 1.2 },
  "finish.edgeFade": { ms: 5.2, relative: 1.1 },
  "finish.applyReveal": { ms: 6.9, relative: 1.5 },
  "composite.mipBloom": { ms: 33.3, relative: 7.1 },
  "composite.bicubicUp": { ms: 32.1, relative: 6.9 },
  "composite.encodeHdr8": { ms: 5.3, relative: 1.1 },
};
