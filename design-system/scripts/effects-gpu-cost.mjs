// Measures what the catalog's generators and the looks of pottery-immersive cost on a real GPU, against the
// budgets in design-system/effects/README.md: 3.2 ms for a T1 layer and 6.4 ms for a canvas, at 1280×720 on a
// weak integrated GPU. The caps `pottery verify` uses are the same budgets carried over to SwiftShader, so run
// this on an integrated GPU before changing them, and on SwiftShader (`cpu`) to compare. Takes about a minute;
// keep the machine otherwise idle and plugged in. Writes nothing.
// Usage: node design-system/scripts/effects-gpu-cost.mjs [low|high|cpu] [only this look or effect]
//   low (default): the integrated GPU of a machine with two. high: the other one. cpu: SwiftShader.
import { createRequire, register } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Extensionless relative imports → .ts (the test helpers are written for bundlers).
register("data:text/javascript," + encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  try { return await next(spec, ctx); }
  catch (e) { if (spec.startsWith(".") && !/\\.[jt]s$/.test(spec)) return next(spec + ".ts", ctx); throw e; }
}`));

const T1_MS = 3.2, CANVAS_MS = 6.4;
const [mode = "low", only] = process.argv.slice(2);
const GPU = ["--enable-gpu", "--ignore-gpu-blocklist"];
const ARGS = { low: [...GPU, "--force_low_power_gpu"], high: [...GPU, "--force_high_performance_gpu"], cpu: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] };
if (!ARGS[mode]) throw new Error(`Unknown mode "${mode}": low, high or cpu`);

const system = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(join(system, "../package.json"));
const { designSystemModules } = await import(pathToFileURL(join(system, "test/modules.ts")).href);
const { parseLooks } = await import(pathToFileURL(join(system, "test/immersive-looks.ts")).href);
const vite = await import(pathToFileURL(createRequire(require.resolve("vitest/package.json")).resolve("vite")).href);
const { chromium } = require("playwright");

const items = readdirSync(join(system, "effects"), { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => {
  try { return [JSON.parse(readFileSync(join(system, "effects", d.name, "registry-item.json"), "utf8"))]; } catch { return []; }
});
const tiers = new Map(items.map((i) => [i.name, i.meta.effect.tier]));
const COMMON = ["id", "blend", "opacity", "visible", "mask", "maskMode"];
const node = (name, props = {}, i = 0) => ({ name, id: props.id ?? "l" + i, props: Object.fromEntries(Object.entries(props).filter(([k]) => !COMMON.includes(k))), common: { blend: props.blend ?? "normal", opacity: props.opacity ?? 1, visible: props.visible !== false, mask: props.mask } });
// A shape drawn from the page's own text or SVG needs that element: a circle under the same id stands in for it.
const stack = (layers) => layers.map((l, i) => (["text-mask", "svg-mask"].includes(l.name) ? node("shape-circle", { id: l.props.id, visible: l.props.visible, radius: 0.4 }, i) : node(l.name, l.props, i)));
const circle = { name: "shape-circle", props: { id: "s", visible: false, radius: 0.4 } };
const generators = items.filter((i) => i.meta.effect.kind === "generator").map((i) => i.name);
const needsShape = new Set(["neon", "liquid-metal"]);
const looks = parseLooks(readFileSync(join(system, "../skills/pottery-immersive/references/looks.md"), "utf8").replace(/\r\n/g, "\n"), "Looks", 1);
const cases = [
  ...generators.map((name) => ({ name, budget: tiers.get(name) === "T1" ? T1_MS : CANVAS_MS, layers: stack(needsShape.has(name) ? [circle, { name, props: { shape: "s" } }] : [{ name, props: name === "cursor-light" ? { follow: false, idle: 1 } : {} }]) })),
  ...looks.map((l) => ({ name: l.look, budget: CANVAS_MS, layers: stack(l.layers) })),
].filter((c) => !only || c.name === only);
if (!cases.length) throw new Error(`No look or generator is named "${only}"`);

const used = [...new Set(cases.flatMap((c) => c.layers.map((l) => l.name)))];
const entry = "\0effects-gpu-cost";
const built = await vite.build({
  root: system, configFile: false, logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' },
  plugins: [designSystemModules(system), {
    name: "entry",
    resolveId: (id) => (id.replaceAll("\\", "/").endsWith("effects-gpu-cost.js") ? entry : undefined),
    load: (id) => id !== entry ? undefined : [
      `import { mountEffect } from ${JSON.stringify(join(system, "components/effects/runtime/mount.ts").replaceAll("\\", "/"))};`,
      ...used.map((n, i) => `import * as m${i} from "@/components/ui/effects/${n}";`),
      `const all = [${used.map((_, i) => `...Object.values(m${i})`)}];`,
      `window.show = (layers) => { window.fx?.destroy(); window.fx = mountEffect(document.querySelector("main"), { seed: 0, nodes: layers.map(({ name, ...rest }) => ({ ...rest, effect: all.find((e) => e?.name === name && e.kind) })) }); };`,
    ].join("\n"),
  }],
  build: { write: false, lib: { entry: "effects-gpu-cost.js", formats: ["iife"], name: "f" } },
});
const script = (Array.isArray(built) ? built[0] : built).output[0].code;
const css = readFileSync(join(system, "dist/tokens.css"), "utf8").replaceAll("@theme {", ":root {");

// 1920×1080 on a GPU: 2.25 times the pixels lift short draws above the clock's 0.1 ms.
const [W, H] = mode === "cpu" ? [1280, 720] : [1920, 1080];
const ROUNDS = mode === "cpu" ? 1 : 4;
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const median = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const browser = await chromium.launch({ channel: "chromium", args: ARGS[mode] });
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, colorScheme: "dark" });
  await page.setContent(`<style>${css}:root{color-scheme:dark}body{margin:0;background:var(--color-surface)}main{width:${W}px;height:${H}px;position:relative}</style><main></main>`);
  await page.evaluate(() => { window.__POTTERY_STILL__ = { frame: 1200 }; });
  await page.addScriptTag({ content: script });
  const renderer = await page.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"); const e = g.getExtension("WEBGL_debug_renderer_info"); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); });
  console.log(renderer);
  if (mode !== "cpu" && /swiftshader|basic render/i.test(renderer)) throw new Error("The browser did not get a GPU: these would be CPU times");
  const runs = cases.map(() => ({ ms: [], ratio: [] }));
  // Whole rounds, so a clock that is still speeding up does not favor the last cases.
  for (let round = 0; round < ROUNDS; round++) {
    for (const [i, c] of cases.entries()) {
      await page.evaluate((l) => window.show(l), c.layers);
      await page.waitForFunction(() => window.__POTTERY_EFFECTS__?.canvases[0]?.timing || window.__POTTERY_EFFECTS__?.canvases[0]?.error, undefined, { timeout: 30_000 });
      const r = await page.evaluate(() => { const p = window.__POTTERY_EFFECTS__.canvases[0]; return { timing: p.timing, pixels: p.pixels, error: p.error, warnings: p.warnings }; });
      if (!r.timing) throw new Error(`${c.name}: ${r.error?.message ?? "not timed"}`);
      const { frame, baseline, sync } = r.timing;
      runs[i].ms.push(((mean(frame) - mean(sync)) * 1280 * 720) / r.pixels);
      runs[i].ratio.push(median(frame.map((f, k) => f / baseline[k])));
      runs[i].warnings = r.warnings;
    }
  }
  const rows = cases.map((c, i) => ({ ...c, ms: median(runs[i].ms), ratio: median(runs[i].ratio), warnings: runs[i].warnings })).sort((a, b) => b.ms - a.ms);
  console.log(`${"at 1280×720".padEnd(24)}${"ms".padStart(8)}${mode === "cpu" ? "× baseline".padStart(12) : "budget".padStart(9)}`);
  for (const r of rows) {
    console.log(`${r.name.padEnd(24)}${r.ms.toFixed(2).padStart(8)}${mode === "cpu" ? r.ratio.toFixed(1).padStart(12) : r.budget.toFixed(1).padStart(9) + (r.ms > r.budget ? "  over" : "")}`);
    for (const w of r.warnings) console.log(`  ${w.message}`);
  }
} finally {
  await browser.close();
}
