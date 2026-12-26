import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Slow: bundles the runtime and the compiler, starts headless Chromium (WebGL2 on SwiftShader, the renderer verify
// uses) and draws a gather that declares `input` (README: Layer kinds): a half-size, prefiltered, mipmapped field
// beside the color below. `pnpm test:slow` runs it; `pnpm test` does not.

const require = createRequire(import.meta.url);
const runtimeDir = join(import.meta.dirname, "..").replace(/\\/g, "/");

function chromiumInstalled(): boolean {
  try {
    return existsSync((require("playwright") as typeof import("playwright")).chromium.executablePath());
  } catch {
    return false;
  }
}

/** Vite comes with Vitest; resolve it from there rather than adding a dependency. */
async function bundleRuntime(): Promise<string> {
  const vitePath = createRequire(require.resolve("vitest/package.json")).resolve("vite");
  const vite = (await import(pathToFileURL(vitePath).href)) as { build(config: object): Promise<unknown> };
  const dir = mkdtempSync(join(tmpdir(), "pottery-gather-"));
  try {
    const entry = join(dir, "entry.ts");
    writeFileSync(
      entry,
      `import { mountEffect } from "${runtimeDir}/runtime/mount.ts";\nimport { defineEffect } from "${runtimeDir}/define.ts";\n` +
        `(window as any).mountEffect = mountEffect;\n(window as any).defineEffect = defineEffect;\n`,
    );
    const out = await vite.build({
      configFile: false,
      logLevel: "silent",
      root: runtimeDir,
      define: { "process.env.NODE_ENV": '"production"' },
      build: { write: false, minify: false, lib: { entry, formats: ["iife"], name: "fx", fileName: "fx" } },
    });
    return ((Array.isArray(out) ? out[0] : out) as { output: { code?: string }[] }).output[0].code!;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const W = 320;
const H = 200;
type Stack = "scene" | "glow" | "glow-linear" | "glow-over-gather" | "soft";

describe.runIf(chromiumInstalled())("a gather with a declared input", { timeout: 120_000 }, () => {
  let browser: Browser;
  let script: string;

  beforeAll(async () => {
    const { chromium } = require("playwright") as typeof import("playwright");
    script = await bundleRuntime();
    browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  }, 120_000);
  afterAll(async () => {
    await browser?.close();
  }, 30_000);

  /** Mount `stack` as a still and read the red channel at CSS px positions from the top left. */
  async function shoot(stack: Stack, at: [number, number][]): Promise<{ red: number[]; hash: string; passes: number; warnings: number }> {
    const page = await browser.newPage({ viewport: { width: 640, height: 480 } });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    try {
      await page.setContent(`<!doctype html><html><body style="margin:0;background:#000"><div id="fx" style="position:relative;width:${W}px;height:${H}px"></div><script>${script.replace(/<\/script/g, "<\\/script")}</script></body></html>`);
      await page.evaluate((stack) => {
        const w = window as unknown as { mountEffect: (el: HTMLElement, o: object) => unknown; defineEffect: (s: object) => object };
        const base = { tier: "T1", description: { en: "x", ko: "x" } };
        const common = { blend: "normal", opacity: 1, visible: true };
        // Black, a small light three times brighter than white at (80, 100), and a wide dim square on the right.
        const scene = w.defineEffect({
          ...base,
          name: "scene",
          kind: "generator",
          glsl: `vec4 effect(Ctx c) {
  float light = step(distance(c.px, vec2(80.0, 100.0)), 6.0) * 3.0;
  float dim = step(200.0, c.px.x) * step(c.px.x, 280.0) * step(60.0, c.px.y) * step(c.px.y, 140.0) * 0.2;
  return vec4(vec3(light + dim), 1.0);
}`,
        });
        // A bloom in miniature: only light above the threshold is stored, and four whole levels of it are added back.
        const glow = (mipmaps: string) =>
          w.defineEffect({
            ...base,
            name: "glow",
            kind: "gather",
            tier: "T2",
            props: { threshold: { type: "number", default: 0.5, range: [0, 4] } },
            input: { scale: 0.5, mipmaps, sharp: "inline" },
            glsl: `vec4 prefilter(Ctx c, vec4 below) {
  return vec4(below.rgb * step(p_threshold, below.r), below.a);
}
vec4 effect(Ctx c, vec4 below, sampler2D field) {
  vec3 light = textureLod(field, c.uv, 2.0).rgb + textureLod(field, c.uv, 3.0).rgb + textureLod(field, c.uv, 4.0).rgb + textureLod(field, c.uv, 5.0).rgb;
  return vec4(below.rgb + 0.25 * light, 1.0);
}`,
          });
        // A gather that changes nothing: it only makes the layers below unfoldable.
        const same = w.defineEffect({ ...base, name: "same", kind: "gather", glsl: "vec4 effect(Ctx c, sampler2D below) { return texelFetch(below, ivec2(c.uv * vec2(textureSize(below, 0))), 0); }" });
        // One texture at 0.35, no color beside it: everything is soft.
        const soft = w.defineEffect({ ...base, name: "soft", kind: "gather", input: { scale: 0.35 }, glsl: "vec4 effect(Ctx c, sampler2D below) { return texture(below, c.uv); }" });
        const node = (id: string, effect: object) => ({ id, effect, props: {}, common });
        const nodes =
          stack === "scene" ? [node("s", scene)]
          : stack === "glow" ? [node("s", scene), node("g", glow("nearest"))]
          : stack === "glow-linear" ? [node("s", scene), node("g", glow("linear"))]
          : stack === "glow-over-gather" ? [node("s", scene), node("x", same), node("g", glow("nearest"))]
          : [node("s", scene), node("g", soft)];
        window.__POTTERY_STILL__ = { frame: 0, progress: 0 };
        w.mountEffect(document.getElementById("fx")!, { id: "fx", nodes, seed: 1 });
      }, stack);
      await page
        .waitForFunction(() => document.getElementById("fx")?.dataset.state === "unavailable" || window.__POTTERY_EFFECTS__?.canvases[0]?.frameMs != null, null, { timeout: 60_000 })
        .catch(() => undefined);
      const probe = await page.evaluate(() => {
        const c = window.__POTTERY_EFFECTS__!.canvases[0];
        return { state: c.state, passes: c.passes, reason: c.reason, error: c.error };
      });
      if (probe.state !== "still") throw new Error(`did not render a still: ${JSON.stringify(probe)}${errors.length ? `\n${errors.join("\n")}` : ""}`);
      const png = await page.locator("#fx").screenshot();
      const read = await page.evaluate(
        async ({ b64, at }) => {
          const img = new Image();
          img.src = `data:image/png;base64,${b64}`;
          await img.decode();
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const g = canvas.getContext("2d")!;
          g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, canvas.width, canvas.height).data;
          let h = 2166136261;
          for (let i = 0; i < d.length; i += 4) h = Math.imul(h ^ ((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]), 16777619) >>> 0;
          return { hash: h.toString(16), red: at.map(([x, y]) => d[(y * canvas.width + x) * 4]) };
        },
        { b64: png.toString("base64"), at },
      );
      return { ...read, passes: probe.passes, warnings: 0 };
    } finally {
      await page.close();
    }
  }

  // The scene is drawn with y up: the light at px (80, 100) is at (80, 100) from the top left of a 200 px canvas.
  const LIGHT: [number, number] = [80, 100];
  const BESIDE: [number, number] = [80 + 14, 100];
  const FAR: [number, number] = [20, 20];
  const DIM: [number, number] = [240, 100];
  const OUTSIDE_DIM: [number, number] = [240, 52];
  const AT = [LIGHT, BESIDE, FAR, DIM, OUTSIDE_DIM];

  it("keeps the image sharp, lets light above the threshold spill, and leaves what is below it alone", async () => {
    const plain = await shoot("scene", AT);
    expect(plain.passes).toBe(1);
    // The dim square is 0.2 in linear light: 124 in sRGB, give or take the output dither.
    expect([plain.red[0], plain.red[1], plain.red[2], plain.red[4]]).toEqual([255, 0, 0, 0]);
    expect(Math.abs(plain.red[3] - 124)).toBeLessThanOrEqual(1);
    const glow = await shoot("glow", AT);
    expect(glow.passes).toBe(2);
    const [light, beside, far, dim, outsideDim] = glow.red;
    expect(light).toBe(255);
    // Light spills past the edge of the small light, and fades with distance.
    expect(beside).toBeGreaterThan(40);
    expect(far).toBeLessThan(beside / 2);
    // The dim square is under the threshold: it is not stored, so nothing spills from it and it keeps its value.
    expect(dim).toBeGreaterThanOrEqual(123);
    expect(dim).toBeLessThan(134);
    expect(outsideDim).toBeLessThan(12);
    // The same input, the same pixels.
    expect((await shoot("glow", [])).hash).toBe(glow.hash);
  });

  it("reads one mip level or blends two, as the input says: the same whole levels give nearly the same picture", async () => {
    const nearest = await shoot("glow", AT);
    const linear = await shoot("glow-linear", AT);
    nearest.red.forEach((v, i) => expect(Math.abs(v - linear.red[i]), `position ${i}`).toBeLessThanOrEqual(3));
  });

  it("draws nearly the same picture over a gather, with the pass the unfoldable layers cost", async () => {
    const folded = await shoot("glow", AT);
    const over = await shoot("glow-over-gather", AT);
    expect(over.passes).toBe(4);
    // The sharp image and what is under the threshold are the same. The glow differs a little: folded in, the
    // field samples the layers at its own pixel centres; over a gather it averages the full-size texture's texels.
    for (const i of [0, 2, 3, 4]) expect(Math.abs(over.red[i] - folded.red[i]), `position ${i}`).toBeLessThanOrEqual(3);
    expect(Math.abs(over.red[1] - folded.red[1])).toBeLessThanOrEqual(16);
    expect(over.red[1]).toBeGreaterThan(40);
  });

  it("gives one small texture to a gather that asks only for a scale", async () => {
    const row: [number, number][] = Array.from({ length: 14 }, (_, k) => [80 + k, 100]);
    const between = (red: number[]) => red.filter((v) => v > 20 && v < 235).length;
    // Drawn directly, the light's edge is a step: no pixel along the row is in between.
    expect(between((await shoot("scene", row)).red)).toBe(0);
    const soft = await shoot("soft", [...row, DIM]);
    expect(soft.passes).toBe(2);
    // Magnified from 0.35 it is a ramp, and the layer has no sharp copy to put back.
    expect(between(soft.red.slice(0, row.length))).toBeGreaterThan(0);
    expect(Math.abs(soft.red.at(-1)! - 124)).toBeLessThanOrEqual(1);
  });
});
