import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Plan } from "./peers";

// Slow: bundles the runtime, starts headless Chromium (WebGL2 on SwiftShader, the renderer verify uses) and
// mounts a canvas from a hand-written plan. `pnpm test:slow` runs it; `pnpm test` does not.

const require = createRequire(import.meta.url);

function chromiumInstalled(): boolean {
  try {
    const { chromium } = require("playwright") as typeof import("playwright");
    return existsSync(chromium.executablePath());
  } catch {
    return false;
  }
}

/** Vite comes with Vitest; resolve it from there rather than adding a dependency. */
async function bundleRuntime(): Promise<string> {
  const vitePath = createRequire(require.resolve("vitest/package.json")).resolve("vite");
  const vite = (await import(pathToFileURL(vitePath).href)) as { build(config: object): Promise<unknown> };
  const dir = mkdtempSync(join(tmpdir(), "pottery-fx-"));
  try {
    const entry = join(dir, "entry.ts");
    const mount = join(import.meta.dirname, "mount.ts").replace(/\\/g, "/");
    writeFileSync(entry, `import { mountEffect } from ${JSON.stringify(mount)};\n(window as any).mountEffect = mountEffect;\n`);
    const out = await vite.build({
      configFile: false,
      logLevel: "silent",
      root: import.meta.dirname,
      define: { "process.env.NODE_ENV": '"production"' },
      build: { write: false, minify: false, lib: { entry, formats: ["iife"], name: "fx", fileName: "fx" } },
    });
    const result = (Array.isArray(out) ? out[0] : out) as { output: { code?: string }[] };
    return result.output[0].code!;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const field = (name: string, type: "float" | "vec2", offset: number, f: string) => ({ name, type, offset, source: { kind: "ctx" as const, field: f as "time" } });
const BLOCK = `layout(std140) uniform U { vec2 u_res; float u_time; float u_seed; vec2 u_renderRes; };`;
const FIELDS = [field("u_res", "vec2", 0, "res"), field("u_time", "float", 8, "time"), field("u_seed", "float", 12, "seed"), field("u_renderRes", "vec2", 16, "renderRes")];

/** Two passes: a moving color field at half resolution into a float target, then the screen samples it. */
const PLAN: Plan = {
  key: "slow-test-field",
  tier: "T1",
  cost: 1,
  animated: true,
  warnings: [],
  passes: [
    {
      id: "p0",
      scale: 0.5,
      target: { format: "rgba16f", mipmaps: false },
      inputs: [],
      cacheable: false,
      block: { name: "U", byteSize: 24, fields: FIELDS },
      fragment: `#version 300 es
precision highp float;
${BLOCK}
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / (u_renderRes * 0.5);
  float t = u_time;
  o = vec4(uv.x, uv.y, 0.5 + 0.5 * sin(t * 3.0 + uv.x * 6.0), 1.0);
}`,
    },
    {
      id: "screen",
      scale: 1,
      target: "screen",
      inputs: [{ sampler: "s0", from: "p0" }],
      cacheable: false,
      block: { name: "U", byteSize: 24, fields: FIELDS },
      fragment: `#version 300 es
precision highp float;
${BLOCK}
uniform sampler2D s0;
in vec2 v_uv;
out vec4 o;
void main() {
  o = texture(s0, v_uv);
}`,
    },
  ],
};

const PAGE = (script: string) => `<!doctype html><html><body style="margin:0;background:#fff">
<div id="fx" style="position:relative;width:320px;height:200px"></div>
<div style="height:4000px"></div>
<script>${script.replace(/<\/script/g, "<\\/script")}</script>
</body></html>`;

describe.runIf(chromiumInstalled())("the effects runtime in a browser", () => {
  let browser: Browser;
  let script: string;

  beforeAll(async () => {
    const { chromium } = require("playwright") as typeof import("playwright");
    script = await bundleRuntime();
    browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
  });

  async function open(still?: { frame: number; progress: number }, plan: Plan = PLAN): Promise<Page> {
    // Use verify's reference resolution for stills. At 320×200 the read-back can dwarf the draw.
    const page = await browser.newPage({ viewport: still ? { width: 1280, height: 720 } : { width: 640, height: 480 } });
    page.on("pageerror", (e) => console.error(e));
    await page.setContent(PAGE(script));
    await page.evaluate(
      ({ plan, still }) => {
        const w = window as unknown as { mountEffect: (el: HTMLElement, o: object) => unknown; handle: unknown };
        // verify sets this before the page loads; the runtime reads it when a canvas mounts.
        if (still) window.__POTTERY_STILL__ = still;
        const el = document.getElementById("fx")!;
        if (still) Object.assign(el.style, { width: "100vw", height: "100vh" });
        w.handle = w.mountEffect(el, { id: "fx", nodes: [], planner: () => plan, seed: 1 });
      },
      { plan, still },
    );
    return page;
  }

  const state = (page: Page) => page.evaluate(() => window.__POTTERY_EFFECTS__!.canvases[0]);
  const waitState = (page: Page, s: string) =>
    page.waitForFunction((want) => document.getElementById("fx")?.dataset.state === want, s, { timeout: 30_000 });

  /** The composited pixels of the canvas (a screenshot: the drawing buffer is not preserved), as a hash and a spread. */
  async function pixels(page: Page): Promise<{ hash: string; distinct: number }> {
    const png = await page.locator("#fx").screenshot();
    return page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let h = 2166136261;
      const seen = new Set<number>();
      for (let i = 0; i < d.length; i += 4) {
        const px = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        if (seen.size < 1000) seen.add(px);
        h = Math.imul(h ^ px, 16777619) >>> 0;
      }
      return { hash: h.toString(16), distinct: seen.size };
    }, png.toString("base64"));
  }

  it("draws non-blank pixels from a hand-written plan and reports itself on the probe", { timeout: 60_000 }, async () => {
    const page = await open();
    await waitState(page, "live");
    await page.waitForFunction(() => window.__POTTERY_EFFECTS__!.canvases[0].frameMs !== null);
    const p = await pixels(page);
    expect(p.distinct).toBeGreaterThan(50);
    const probe = await state(page);
    expect(probe).toMatchObject({ id: "fx", state: "live", tier: "T1", passes: 2, cost: 1, contexts: 1, idle: false });
    expect(probe.pixels).toBe(320 * 200);
    expect(await page.evaluate(() => window.__POTTERY_EFFECTS__!.contexts)).toBe(1);
    expect(await page.evaluate(() => document.getElementById("fx")!.dataset.passes)).toBe("2");
    expect(await page.evaluate(() => document.getElementById("fx")!.dataset.effectId)).toBe("fx");
    expect(probe.reason).toBeNull();
    await page.close();
  });

  it("draws a canvas with edges at the screen's pixels and its soft passes at the base", { timeout: 60_000 }, async () => {
    const { chromium } = require("playwright") as typeof import("playwright");
    // A real scale factor: an emulated one leaves `devicePixelContentBoxSize` in CSS pixels.
    const sharp = await chromium.launch({ args: ["--force-device-scale-factor=2", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
    try {
      const draw = async (edges: boolean) => {
        const page = await sharp.newPage({ viewport: null });
        await page.setContent(PAGE(script));
        const plan: Plan = { ...PLAN, key: `edges-${edges}`, passes: PLAN.passes.map((p) => (edges && p.target === "screen" ? { ...p, edges: true as const } : p)) };
        const drawn = await page.evaluate((plan) => {
          const w = window as unknown as { mountEffect: (el: HTMLElement, o: object) => unknown };
          window.__POTTERY_STILL__ = { frame: 1200, progress: 0 };
          const viewports: string[] = [];
          const original = WebGL2RenderingContext.prototype.viewport;
          WebGL2RenderingContext.prototype.viewport = function (x, y, width, height) {
            viewports.push(`${width}×${height}`);
            original.call(this, x, y, width, height);
          };
          w.mountEffect(document.getElementById("fx")!, { id: "fx", nodes: [], planner: () => plan, seed: 1 });
          return new Promise<{ dpr: number; viewports: string[]; scale: number; edges?: boolean }>((done) => {
            const wait = () => {
              const canvas = window.__POTTERY_EFFECTS__?.canvases[0];
              if (canvas?.state === "still") done({ dpr: devicePixelRatio, viewports: viewports.slice(0, 2), scale: canvas.renderScale, edges: canvas.edges });
              else requestAnimationFrame(wait);
            };
            wait();
          });
        }, plan);
        await page.close();
        return drawn;
      };
      // 320×200 CSS px. The field pass is half its base size both times.
      expect(await draw(false)).toEqual({ dpr: 2, viewports: ["240×150", "480×300"], scale: 1, edges: false });
      expect(await draw(true)).toEqual({ dpr: 2, viewports: ["240×150", "640×400"], scale: 1, edges: true });
    } finally {
      await sharp.close();
    }
  });

  it("renders __POTTERY_STILL__ once, the same pixels every time, with no frame loop", { timeout: 60_000 }, async () => {
    const still = { frame: 1200, progress: 0 };
    const a = await open(still);
    await waitState(a, "still");
    const first = await pixels(a);
    await a.waitForTimeout(300);
    const again = await pixels(a);
    expect((await state(a)).idle).toBe(true);
    // Timed after a warm-up draw, for verify's tier check.
    expect((await state(a)).frameMs).not.toBeNull();
    // Ten frames, each with the baseline pass and its one-pixel draw timed beside it; the picture left is the frame's.
    const timing = (await state(a)).timing!;
    expect([timing.frame.length, timing.baseline.length, timing.sync.length]).toEqual([10, 10, 10]);
    // Compare each draw with its own sync. A single scheduling pause can dominate a sum.
    for (const samples of [timing.baseline, timing.frame]) {
      const deltas = samples.map((ms, i) => ms - timing.sync[i]).sort((x, y) => x - y);
      expect((deltas[4] + deltas[5]) / 2).toBeGreaterThan(0);
    }
    await a.close();
    const b = await open(still);
    await waitState(b, "still");
    const other = await pixels(b);
    expect(first.distinct).toBeGreaterThan(50);
    expect(again.hash).toBe(first.hash);
    expect(other.hash).toBe(first.hash);
    // A different frame is a different picture.
    const c = await open({ frame: 2000, progress: 0 });
    await waitState(c, "still");
    expect((await pixels(c)).hash).not.toBe(first.hash);
    await b.close();
    await c.close();
  });

  it("holds user pause through changes, releases forced colors and ignores reduced pointer input", { timeout: 60_000 }, async () => {
    const page = await open(undefined, {
      ...PLAN,
      passes: PLAN.passes.map((pass) => ({
        ...pass, block: { ...pass.block, fields: [...pass.block.fields, field("u_pointer", "vec2", 24, "pointer")], byteSize: 32 },
      })),
    });
    try {
      await waitState(page, "live");
      await page.evaluate(() => (window as unknown as { handle: { setPaused(value: boolean): void } }).handle.setPaused(true));
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.waitForFunction(() => window.__POTTERY_EFFECTS__!.canvases[0].idle);
      const held = (await state(page)).rendered;
      expect(held).toBeTruthy();
      await page.emulateMedia({ forcedColors: "active" });
      await waitState(page, "poster");
      expect(await state(page)).toMatchObject({ reason: "forced-colors", contexts: 0, rendered: null });
      await page.emulateMedia({ forcedColors: "none", reducedMotion: "no-preference" });
      await waitState(page, "paused");
      expect((await state(page)).rendered?.time).toBe(held!.time);
      await page.evaluate(() => (window as unknown as { handle: { setPaused(value: boolean): void } }).handle.setPaused(false));
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.waitForFunction(() => window.__POTTERY_EFFECTS__!.canvases[0].idle);
      const still = (await state(page)).rendered;
      await page.mouse.move(120, 80, { steps: 5 });
      expect((await state(page)).rendered).toEqual(still);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.waitForFunction((n) => window.__POTTERY_EFFECTS__!.canvases[0].rendered!.count > n, still!.count);
    } finally {
      await page.close();
    }
  });

  it("keeps the DOM source on a rejected texture and recovers with a changed source", { timeout: 60_000 }, async () => {
    const page = await open();
    try {
      await waitState(page, "live");
      await page.evaluate(() => {
        const el = document.getElementById("fx")!;
        const w = window as unknown as { handle: { update(nodes: unknown[]): void }; change(key: string): void };
        w.change = (key) => w.handle.update([{
          id: "mask", props: {}, common: { visible: true }, effect: {
            name: "mask", props: {}, tier: "T1", glsl: "", preprocess: {
              textures: ["field"], measure: () => ({ key, element: el }),
              make: async () => {
                if (key === "broken") throw new Error("missing mask");
                return { field: { width: 1, height: 1, data: new Uint8Array(4) } };
              },
            },
          },
        }]);
        w.change("broken");
      });
      await waitState(page, "unavailable");
      await page.waitForFunction(() => window.__POTTERY_EFFECTS__!.canvases[0].idle);
      expect(await state(page)).toMatchObject({ reason: "texture", rendered: null });
      expect(await page.locator("#fx").getAttribute("data-effect-live")).toBeNull();
      await page.evaluate(() => (window as unknown as { change(key: string): void }).change("valid"));
      await waitState(page, "live");
      expect(await page.locator("#fx").getAttribute("data-effect-live")).toBe("");
    } finally {
      await page.close();
    }
  });

  it("shows the poster when the context is lost and redraws when it is restored", { timeout: 60_000 }, async () => {
    const page = await open();
    await waitState(page, "live");
    await page.evaluate(() => window.__POTTERY_EFFECTS__!.loseContext("fx"));
    await waitState(page, "poster");
    expect(await page.evaluate(() => (document.querySelector("#fx canvas") as HTMLCanvasElement).style.opacity)).toBe("0");
    await waitState(page, "live");
    await page.waitForFunction(() => (document.querySelector("#fx canvas") as HTMLCanvasElement).style.opacity === "1");
    expect((await pixels(page)).distinct).toBeGreaterThan(50);
    await page.close();
  });

  it("stays on the poster after three losses in 30 s", { timeout: 60_000 }, async () => {
    const page = await open();
    for (let i = 0; i < 2; i++) {
      await waitState(page, "live");
      await page.evaluate(() => window.__POTTERY_EFFECTS__!.loseContext("fx"));
      await waitState(page, "poster");
    }
    await waitState(page, "live");
    await page.evaluate(() => window.__POTTERY_EFFECTS__!.loseContext("fx"));
    await waitState(page, "unavailable");
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => document.getElementById("fx")!.dataset.state)).toBe("unavailable");
    expect((await state(page)).reason).toBe("context-lost");
    await page.close();
  });

  it("ends on its poster and gives the context back when a program does not compile", { timeout: 60_000 }, async () => {
    const screen = PLAN.passes[1];
    const broken: Plan = { ...PLAN, key: "slow-test-broken", passes: [{ ...screen, inputs: [], fragment: screen.fragment.replace("texture(s0, v_uv)", "undefinedThing") }] };
    const p = await open(undefined, broken);
    await waitState(p, "unavailable");
    expect(await p.evaluate(() => document.querySelector("#fx canvas"))).toBeNull();
    expect(await p.evaluate(() => window.__POTTERY_EFFECTS__!.contexts)).toBe(0);
    expect((await state(p)).reason).toBe("compile");
    await p.close();
  });

  it("stops the frame loop when the canvas is off screen and starts it again when it comes back", { timeout: 60_000 }, async () => {
    const page = await open();
    await waitState(page, "live");
    expect((await state(page)).idle).toBe(false);
    await page.evaluate(() => window.scrollTo(0, 1500));
    await page.waitForFunction(() => window.__POTTERY_EFFECTS__!.canvases[0].idle === true);
    await page.waitForTimeout(300);
    expect((await state(page)).idle).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(() => window.__POTTERY_EFFECTS__!.canvases[0].idle === false);
    await page.close();
  });
});
