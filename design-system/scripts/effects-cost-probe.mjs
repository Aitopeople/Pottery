// Measures one call of each standard chunk per pixel (BENCH in std/testing.ts) on SwiftShader at 1280×720,
// the way docs/research/몰입형 인터랙티브 조사 노트/shader_cost_probe.md did: one full-screen triangle and a
// 1×1 readPixels per frame to sync. Writes design-system/components/effects/std/costs.ts; then regenerate
// the reference. Needs Playwright's Chromium. Takes a few minutes; keep the machine otherwise idle.
// Usage: node design-system/scripts/effects-cost-probe.mjs
import { createRequire, register } from "node:module";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Extensionless relative imports → .ts (the std sources are written for bundlers).
register("data:text/javascript," + encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  try { return await next(spec, ctx); }
  catch (e) { if (spec.startsWith(".") && !spec.endsWith(".ts") && !spec.endsWith(".js")) return next(spec + ".ts", ctx); throw e; }
}`));

const root = fileURLToPath(new URL("../..", import.meta.url));
const std = join(root, "design-system/components/effects/std");
const { CHUNK_IDS } = await import(pathToFileURL(join(std, "index.ts")).href);
const T = await import(pathToFileURL(join(std, "testing.ts")).href);
const { chromium } = createRequire(join(root, "package.json"))("playwright");

const browser = await chromium.launch({ args: T.SWIFTSHADER_ARGS });
const page = await browser.newPage();
const run = async (shaders, frames) => {
  const out = await page.evaluate(`(${T.PAGE_RUNNER})(${JSON.stringify({ mode: "time", size: [1280, 720], frames, shaders })})`);
  if (out.fatal) throw new Error(out.fatal);
  return out;
};
const baselineSrc = T.effectFragment("generator", T.BASELINE_BODY);
const ROUNDS = 7, FRAMES = 10;
const samples = Object.fromEntries(CHUNK_IDS.map((id) => [id, []]));
const base = [];
let renderer;
for (let r = 0; r < ROUNDS; r++) {
  // Interleave the baseline with the chunks so drift affects both.
  const out = await run([baselineSrc, ...CHUNK_IDS.map(T.benchFragment), baselineSrc], FRAMES);
  renderer = out.renderer;
  out.results.forEach((res, i) => { if (res.error) throw new Error(res.error); });
  base.push(out.results[0].ms, out.results.at(-1).ms);
  CHUNK_IDS.forEach((id, i) => samples[id].push(out.results[i + 1].ms));
  console.error(`round ${r + 1} of ${ROUNDS} done`);
}
await browser.close();
const median = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const b = median(base);
const rows = CHUNK_IDS.map((id) => ({ id, ms: +median(samples[id]).toFixed(1), relative: +(median(samples[id]) / b).toFixed(1) }));
console.log(JSON.stringify({ renderer, baselineMs: +b.toFixed(2), rows }, null, 1));
let s = `import type { ChunkId } from "./index";

/** The flat gradient's own time in the same runs: what \`relative\` 1 means. */
export const COST_BASELINE_MS = ${+b.toFixed(1)};

/**
 * Measured cost of one call of each chunk per pixel (\`BENCH\` in testing.ts): mean ms per frame on
 * SwiftShader (Chromium's CPU renderer, the one verify uses) at 1280×720, median of ${ROUNDS} runs of ${FRAMES} frames with a 1×1 readPixels per frame, as in
 * \`docs/research/몰입형 인터랙티브 조사 노트/shader_cost_probe.md\`. \`relative\` divides by a flat gradient with one
 * sin measured in the same runs (${b.toFixed(1)} ms), so 1 means about free: the pass itself costs that much.
 * Written by design-system/scripts/effects-cost-probe.mjs; measure again rather than edit by hand.
 */
export const COSTS: Record<ChunkId, { ms: number; relative: number }> = {
`;
for (const r of rows) s += `  "${r.id}": { ms: ${r.ms}, relative: ${r.relative} },\n`;
s += "};\n";
writeFileSync(join(std, "costs.ts"), s);
