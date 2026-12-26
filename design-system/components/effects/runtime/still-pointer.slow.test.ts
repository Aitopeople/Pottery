import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, BrowserContextOptions } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { StillInput } from "./probe";

// Slow: bundles the runtime and the compiler, starts headless Chromium (WebGL2 on SwiftShader, the renderer verify
// uses) and mounts small effects as stills with a pointer, the way verify asks for them (README: Stills and verify).
// `pnpm test:slow` runs it; `pnpm test` does not.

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
  const dir = mkdtempSync(join(tmpdir(), "pottery-still-"));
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

const W = 200;
const H = 100;
type Scene = "dot" | "bound" | "eased" | "trail" | "plain" | "budget";

interface Shot {
  /** Red channel at a CSS px position from the top left. */
  red: number[];
  hash: string;
  probe: { state: string; pointer: boolean; cost: number; layers: { id: string; effect: string; tier: string; budget: string; visible: boolean }[] };
  fine: boolean;
}

describe.runIf(chromiumInstalled())("a still with a pointer", { timeout: 120_000 }, () => {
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

  it("sleeps outside the canvas, wakes on input, then clears on cancel and ignores reduced input", async () => {
    const page = await browser.newPage({ viewport: { width: 480, height: 320 } });
    try {
      await page.setContent('<body style="margin:0"><div id="fx" style="position:relative;width:200px;height:100px"></div>');
      await page.addScriptTag({ content: script });
      await page.evaluate(() => {
        const w = window as unknown as { defineEffect(spec: object): object; mountEffect(el: HTMLElement, options: object): unknown };
        const effect = w.defineEffect({
          name: "pointer-test", kind: "generator", tier: "T1", description: { en: "test", ko: "검사" },
          glsl: "vec4 effect(Ctx c) { return vec4(c.pointer, 0.5, 1.0); }",
        });
        w.mountEffect(document.getElementById("fx")!, {
          nodes: [{ id: "test", effect, props: {}, common: { blend: "normal", opacity: 1, visible: true } }],
        });
      });
      const idle = () => page.waitForFunction(() => {
        const c = window.__POTTERY_EFFECTS__!.canvases[0];
        return c.state === "live" && c.idle;
      }, null, { timeout: 5000 });
      const count = () => page.evaluate(() => window.__POTTERY_EFFECTS__!.canvases[0].rendered!.count);
      await idle();
      const start = await count();
      await page.mouse.move(400, 240);
      await page.mouse.move(300, 240, { steps: 4 });
      expect(await count()).toBe(start);
      await page.mouse.move(90, 50);
      await idle();
      const entered = await count();
      expect(entered).toBeGreaterThan(start);
      await page.evaluate(() => window.dispatchEvent(new PointerEvent("pointercancel", { pointerType: "mouse" })));
      await idle();
      expect(await count()).toBeGreaterThan(entered);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.waitForFunction(() => window.__POTTERY_EFFECTS__!.canvases[0].rendered?.reduced);
      await idle();
      const held = await count();
      await page.mouse.move(10, 10, { steps: 5 });
      expect(await count()).toBe(held);
    } finally {
      await page.close();
    }
  });

  it("hands the compiler's cost warnings to the probe, and draws the effect all the same", async () => {
    const page = await browser.newPage({ viewport: { width: 480, height: 320 } });
    try {
      await page.setContent('<body style="margin:0"><div id="fx" style="position:relative;width:200px;height:100px"></div>');
      await page.addScriptTag({ content: script });
      const probe = (steps: number) => page.evaluate(async (steps) => {
        const w = window as unknown as { defineEffect(spec: object): object; mountEffect(el: HTMLElement, options: object): { destroy(): void } };
        const effect = w.defineEffect({
          name: "long-loop", kind: "generator", tier: "T1", description: { en: "test", ko: "검사" },
          glsl: `vec4 effect(Ctx c) {\n  float s = 0.0;\n  for (int i = 0; i < ${steps}; i++) s += 0.01;\n  return vec4(vec3(s), 1.0);\n}`,
        });
        const handle = w.mountEffect(document.getElementById("fx")!, { nodes: [{ id: "test", effect, props: {}, common: { blend: "normal", opacity: 1, visible: true } }] });
        const canvas = () => window.__POTTERY_EFFECTS__!.canvases[0];
        for (let i = 0; i < 300 && !canvas()?.rendered?.count; i++) await new Promise((r) => requestAnimationFrame(r));
        const { state, warnings } = canvas();
        const read = { state, warnings: [...warnings!] };
        handle.destroy();
        return read;
      }, steps);
      expect(await probe(24)).toEqual({ state: "live", warnings: [] });
      expect(await probe(30)).toEqual({ state: "live", warnings: [{ layer: "test", effect: "long-loop", line: 3, column: 3, message: expect.stringContaining("30 steps; a T1 effect is meant to stay within 24") }] });
    } finally {
      await page.close();
    }
  });

  /** Mount `scene` as the still `request`, read the red channel at `at`, and optionally ask for the same still again. */
  async function shoot(scene: Scene, request: StillInput, at: [number, number][], opts: { reduce?: boolean; context?: BrowserContextOptions; redraw?: boolean } = {}): Promise<Shot> {
    const context = await browser.newContext({ viewport: { width: 640, height: 480 }, ...opts.context });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    try {
      await page.setContent(
        `<!doctype html><html><head><style>:root { --color-fg: #000; }</style></head><body style="margin:0;background:#fff">` +
          `<div ${opts.reduce ? 'data-motion="reduce"' : ""}><div id="fx" style="position:relative;width:${W}px;height:${H}px"></div></div>` +
          `<script>${script.replace(/<\/script/g, "<\\/script")}</script></body></html>`,
      );
      await page.evaluate(
        ({ scene, request }) => {
          const w = window as unknown as { mountEffect: (el: HTMLElement, o: object) => { update(n: object[]): void }; defineEffect: (s: object) => object; handle: unknown; nodes: unknown };
          const base = { tier: "T1", description: { en: "x", ko: "x" } };
          const common = { blend: "normal", opacity: 1, visible: true };
          const disc = "vec4(vec3(step(distance(c.px, AT * c.res), 12.0)), 1.0)";
          const black = w.defineEffect({ ...base, name: "black", kind: "generator", glsl: "vec4 effect(Ctx c) { return vec4(0.0, 0.0, 0.0, 1.0); }" });
          let nodes: object[];
          if (scene === "plain") nodes = [{ id: "a", effect: black, props: {}, common }];
          else if (scene === "dot") {
            // A white disc on the pointer; nothing without one.
            const dot = w.defineEffect({ ...base, name: "dot", kind: "generator", glsl: `vec4 effect(Ctx c) { return c.pointer.x < 0.0 ? vec4(0.0, 0.0, 0.0, 1.0) : ${disc.replace("AT", "c.pointer")}; }` });
            nodes = [{ id: "a", effect: dot, props: {}, common }];
          } else if (scene === "bound") {
            // The disc sits on a vec2 prop, bound to the pointer on both axes.
            const bound = w.defineEffect({ ...base, name: "bound", kind: "generator", props: { at: { type: "vec2", default: [0.9, 0.9], bindable: ["pointer"] } }, glsl: `vec4 effect(Ctx c) { return ${disc.replace("AT", "p_at")}; }` });
            nodes = [{ id: "a", effect: bound, props: { at: { bind: "pointer", axis: "xy", to: [0, 1] } }, common }];
          } else if (scene === "eased") {
            // Like cursor-light: a presence that eases toward 1 while the pointer is there, with a 220 ms time constant.
            const eased = w.defineEffect({
              ...base,
              name: "eased",
              kind: "generator",
              extra: { presence: { type: "float" } },
              cpu: (_: unknown, frame: { pointer: [number, number]; dt: number }, state: { presence?: number }) => {
                const has = frame.pointer[0] !== -1;
                state.presence = (state.presence ?? 0) + ((has ? 1 : 0) - (state.presence ?? 0)) * (1 - Math.exp(-frame.dt / 220));
                return { presence: state.presence };
              },
              glsl: "vec4 effect(Ctx c) { return vec4(vec3(x_presence), 1.0); }",
            });
            nodes = [{ id: "a", effect: eased, props: {}, common }];
          } else if (scene === "trail") {
            // Like trail: each frame paints the stretch the pointer just crossed onto its own previous frame.
            const trail = w.defineEffect({
              ...base,
              name: "trail",
              kind: "history",
              tier: "T2",
              extra: { segment: { type: "vec4" }, on: { type: "float" } },
              cpu: (_: unknown, frame: { pointer: [number, number]; res: [number, number] }, state: { last?: [number, number] | null }) => {
                const now: [number, number] | null = frame.pointer[0] !== -1 ? [frame.pointer[0] * frame.res[0], frame.pointer[1] * frame.res[1]] : null;
                const last = state.last ?? now;
                state.last = now;
                return now && last ? { segment: [last[0], last[1], now[0], now[1]], on: 1 } : { segment: [0, 0, 0, 0], on: 0 };
              },
              glsl: `vec4 effect(Ctx c, sampler2D below, sampler2D prev) {
  vec4 now = texture(below, c.uv);
  vec4 was = texture(prev, c.uv);
  if (was.a <= 0.0) was = now;
  vec2 pa = c.px - x_segment.xy;
  vec2 ba = x_segment.zw - x_segment.xy;
  float d = length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
  float ink = (1.0 - smoothstep(4.0, 9.0, d)) * x_on;
  return mix(was, vec4(1.0), ink);
}`,
            });
            nodes = [{ id: "below", effect: black, props: {}, common }, { id: "a", effect: trail, props: {}, common }];
          } else {
            const field = w.defineEffect({
              ...base,
              name: "field",
              kind: "generator",
              tier: "T2",
              props: { levels: { type: "int", default: 2, range: [1, 2], compileTime: true } },
              budgetWhen: [{ props: { levels: 1 }, as: "T1" }],
              glsl: "vec4 effect(Ctx c) { return vec4(c.uv * float(p_levels) * 0.5, 0.0, 1.0); }",
            });
            nodes = [{ id: "one", effect: field, props: { levels: 1 }, common }, { id: "hidden", effect: black, props: {}, common: { ...common, visible: false } }];
          }
          window.__POTTERY_STILL__ = request;
          w.nodes = nodes;
          w.handle = w.mountEffect(document.getElementById("fx")!, { id: "fx", nodes, seed: 1 });
        },
        { scene, request },
      );
      // "still" is set when the plan is ready; the still has been drawn (and timed) once frameMs is there.
      await page
        .waitForFunction(() => document.getElementById("fx")?.dataset.state === "unavailable" || window.__POTTERY_EFFECTS__?.canvases[0]?.frameMs != null, null, { timeout: 60_000 })
        .catch(() => undefined);
      if (opts.redraw) {
        // The same tree again: the runtime draws the still once more.
        await page.evaluate(async () => {
          const w = window as unknown as { handle: { update(n: unknown): void }; nodes: unknown };
          w.handle.update(w.nodes);
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        });
      }
      const probe = (await page.evaluate(() => {
        const c = window.__POTTERY_EFFECTS__!.canvases[0];
        return { state: c.state, pointer: c.pointer, cost: c.cost, layers: c.layers, reason: c.reason, error: c.error };
      })) as Shot["probe"] & { reason: string | null; error: unknown };
      if (probe.state !== "still") throw new Error(`did not render a still: ${JSON.stringify(probe)}${errors.length ? `\n${errors.join("\n")}` : ""}`);
      const fine = await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches);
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
          return { hash: h.toString(16), red: at.map(([x, y]) => d[(Math.round(y) * canvas.width + Math.round(x)) * 4]) };
        },
        { b64: png.toString("base64"), at },
      );
      return { ...read, probe, fine };
    } finally {
      await context.close();
    }
  }

  const still = (pointer?: StillInput["pointer"]): StillInput => ({ frame: 0, progress: 0, ...(pointer ? { pointer } : {}) });
  /** uv (y up) → CSS px from the top left. */
  const px = (u: number, v: number): [number, number] => [u * W, (1 - v) * H];

  it("puts Ctx.pointer exactly on the position, in uv with y up, and draws the same picture every time", async () => {
    const rest = await shoot("dot", still(), [px(0.25, 0.7), px(0.75, 0.3)]);
    expect(rest.fine).toBe(true);
    expect(rest.red).toEqual([0, 0]);
    const a = await shoot("dot", still([0.25, 0.7]), [px(0.25, 0.7), px(0.25, 0.3), px(0.75, 0.3)]);
    expect(a.red).toEqual([255, 0, 0]);
    expect(a.hash).not.toBe(rest.hash);
    expect((await shoot("dot", still([0.25, 0.7]), [])).hash).toBe(a.hash);
    expect((await shoot("dot", still([0.25, 0.7]), [], { redraw: true })).hash).toBe(a.hash);
  });

  it("ignores the pointer under reduced motion and on a coarse pointer", async () => {
    const rest = await shoot("dot", still(), []);
    expect((await shoot("dot", still([0.25, 0.7]), [], { reduce: true })).hash).toBe(rest.hash);
    const touch = await shoot("dot", still([0.25, 0.7]), [], { context: { hasTouch: true, isMobile: true } });
    expect(touch.fine).toBe(false);
    expect(touch.hash).toBe(rest.hash);
    // A path is ignored the same way.
    expect((await shoot("dot", still({ path: [[0.2, 0.5], [0.8, 0.5]], stepMs: 16 }), [], { reduce: true })).hash).toBe(rest.hash);
  });

  it("gives a pointer binding the position's value, with no smoothing toward it", async () => {
    // Without a pointer a vec2 rests at its default, (0.9, 0.9).
    expect((await shoot("bound", still(), [px(0.9, 0.9), px(0.2, 0.3)])).red).toEqual([255, 0]);
    expect((await shoot("bound", still([0.2, 0.3]), [px(0.9, 0.9), px(0.2, 0.3)])).red).toEqual([0, 255]);
  });

  it("steps cpu state: a position is a second's rest, a path one step per point", async () => {
    const [none] = (await shoot("eased", still(), [[100, 50]])).red;
    const [rested] = (await shoot("eased", still([0.5, 0.5]), [[100, 50]])).red;
    const [arriving] = (await shoot("eased", still({ path: [[0.4, 0.5], [0.5, 0.5]], stepMs: 16 }), [[100, 50]])).red;
    expect(none).toBe(0);
    // 1 − exp(−1000 / 220) of the way there; sRGB-encoded, nearly white.
    expect(rested).toBeGreaterThan(250);
    // Two steps of 16 ms: 14% of the way.
    expect(arriving).toBeGreaterThan(40);
    expect(arriving).toBeLessThan(140);
  });

  it("replays a path through a history layer, from empty buffers each time", async () => {
    const path: [number, number][] = [[0.2, 0.5], [0.35, 0.5], [0.5, 0.5], [0.65, 0.5], [0.8, 0.5]];
    const at = [px(0.25, 0.5), px(0.5, 0.5), px(0.75, 0.5), px(0.5, 0.15), px(0.95, 0.5)];
    const stroke = await shoot("trail", still({ path, stepMs: 16 }), at);
    // The whole stroke is there, not only its last stretch; nothing off it.
    expect(stroke.red).toEqual([255, 255, 255, 0, 0]);
    expect((await shoot("trail", still({ path, stepMs: 16 }), [])).hash).toBe(stroke.hash);
    expect((await shoot("trail", still({ path, stepMs: 16 }), [], { redraw: true })).hash).toBe(stroke.hash);
    // One position leaves one dot.
    expect((await shoot("trail", still([0.8, 0.5]), at)).red).toEqual([0, 0, 0, 0, 0]);
    expect((await shoot("trail", still([0.5, 0.5]), at)).red).toEqual([0, 255, 0, 0, 0]);
  });

  it("says on the probe whether the canvas responds to the pointer, and what each layer counts as", async () => {
    expect((await shoot("plain", still(), [])).probe.pointer).toBe(false);
    expect((await shoot("dot", still(), [])).probe.pointer).toBe(true);
    expect((await shoot("bound", still(), [])).probe.pointer).toBe(true);
    // A cpu step that reads frame.pointer, with or without a pointer in the still.
    expect((await shoot("eased", still(), [])).probe.pointer).toBe(true);
    const budget = (await shoot("budget", still(), [])).probe;
    expect(budget.pointer).toBe(false);
    expect(budget.cost).toBe(1);
    expect(budget.layers).toEqual([
      { id: "one", effect: "field", tier: "T2", budget: "T1", visible: true },
      { id: "hidden", effect: "black", tier: "T1", budget: "T1", visible: false },
    ]);
  });
});
