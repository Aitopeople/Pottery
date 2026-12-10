import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { defineEffect } from "../../components/effects/define";
import { planTree } from "../../components/effects/runtime/compile";
import { fillBlock } from "../../components/effects/runtime/uniforms";
import { BASELINE_BODY, effectFragment } from "../../components/effects/std/testing";
import type { EffectDefinition, LayerNode, PassSpec } from "../../components/effects/types";
import { BACKDROP, buildSketch, CARD_NAMES, readCard, type Card } from "./cards";

// Slow: bundles the effects runtime, starts headless Chromium (WebGL2 on SwiftShader, the renderer verify uses)
// and mounts every technique card's sketch through the real compiler, uniforms and color pipeline, as a still.
// `pnpm test:slow` runs it; `pnpm test` does not.

const require = createRequire(import.meta.url);
const runtimeDir = join(import.meta.dirname, "../../components/effects");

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
  const dir = mkdtempSync(join(tmpdir(), "pottery-cards-"));
  const entry = join(dir, "entry.ts");
  const mount = join(runtimeDir, "runtime/mount.ts").replace(/\\/g, "/");
  const define = join(runtimeDir, "define.ts").replace(/\\/g, "/");
  writeFileSync(
    entry,
    `import { mountEffect } from ${JSON.stringify(mount)};\nimport { defineEffect } from ${JSON.stringify(define)};\n` +
      `(window as any).mountEffect = mountEffect;\n(window as any).defineEffect = defineEffect;\n`,
  );
  try {
    const out = await vite.build({
      configFile: false,
      logLevel: "silent",
      root: runtimeDir,
      define: { "process.env.NODE_ENV": '"production"' },
      build: { write: false, minify: false, lib: { entry, formats: ["iife"], name: "fx", fileName: "fx" } },
    });
    const result = (Array.isArray(out) ? out[0] : out) as { output: { code?: string }[] };
    return result.output[0].code!;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The tokens the sketches use, as plain colors so the test does not depend on the token build. */
const TOKENS = {
  light: {
    "--color-primary": "oklch(0.55 0.2 265)",
    "--color-info": "oklch(0.62 0.15 220)",
    "--color-warning": "oklch(0.75 0.16 75)",
    "--color-graphic-1": "oklch(0.7 0.17 160)",
    "--color-graphic-2": "oklch(0.6 0.22 330)",
    "--color-surface": "#ffffff",
    "--color-surface-inverse": "oklch(0.2 0.03 265)",
    "--color-fg": "oklch(0.22 0.02 265)",
    "--color-line-strong": "oklch(0.7 0.01 265)",
  },
  dark: {
    "--color-primary": "oklch(0.7 0.17 265)",
    "--color-info": "oklch(0.75 0.13 220)",
    "--color-warning": "oklch(0.82 0.15 80)",
    "--color-graphic-1": "oklch(0.78 0.15 160)",
    "--color-graphic-2": "oklch(0.7 0.2 330)",
    "--color-surface": "oklch(0.18 0.02 265)",
    "--color-surface-inverse": "oklch(0.95 0.01 265)",
    "--color-fg": "oklch(0.95 0.01 265)",
    "--color-line-strong": "oklch(0.45 0.01 265)",
  },
} as const;
type Scheme = keyof typeof TOKENS;

const PAGE = (script: string, scheme: Scheme, [w, h]: [number, number]) => {
  const vars = Object.entries(TOKENS[scheme])
    .map(([k, v]) => `${k}: ${v};`)
    .join(" ");
  const bg = scheme === "dark" ? "#0b0d14" : "#ffffff";
  return `<!doctype html><html><head><style>:root { ${vars} }</style></head>
<body style="margin:0;background:${bg}">
<div id="fx" data-color-scheme="${scheme}" style="position:relative;width:${w}px;height:${h}px"></div>
<script>${script.replace(/<\/script/g, "<\\/script")}</script>
</body></html>`;
};

interface Probe {
  state: string;
  tier: string;
  passes: number;
  frameMs: number | null;
  reason: string | null;
  error: { message: string; line: number } | null;
}

describe.runIf(chromiumInstalled())("technique card sketches in a browser", () => {
  let browser: Browser;
  let script: string;

  beforeAll(async () => {
    const { chromium } = require("playwright") as typeof import("playwright");
    [browser, script] = await Promise.all([
      chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }),
      bundleRuntime(),
    ]);
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
  }, 30_000);

  /**
   * Mounts a card's sketch (over the test backdrop when it is not a generator) as the still at its own frame, and
   * returns the composited pixels as a hash and a count of distinct colors, with the canvas's probe entry.
   */
  async function render(
    sketch: Pick<Card, "spec" | "glsl"> | null,
    scheme: Scheme,
    size: [number, number] = [320, 200],
  ): Promise<{ hash: string; distinct: number; probe: Probe }> {
    const page: Page = await browser.newPage({ viewport: { width: Math.max(640, size[0]), height: Math.max(480, size[1]) } });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    try {
      await page.setContent(PAGE(script, scheme, size));
      await page.evaluate(
        ({ sketch, backdrop }) => {
          const w = window as unknown as { mountEffect: (el: HTMLElement, o: object) => unknown; defineEffect: (s: object) => { kind: string; still?: { frame: number } } };
          const common = { blend: "normal", opacity: 1, visible: true };
          const nodes: object[] = [];
          const def = sketch
            ? (new Function("defineEffect", "SKETCH", `"use strict"; return (${sketch.spec});`)(w.defineEffect, sketch.glsl) as ReturnType<typeof w.defineEffect>)
            : w.defineEffect({
                name: "baseline",
                kind: "generator",
                tier: "T1",
                description: { en: "baseline", ko: "baseline" },
                // The unit of the cost table (std/testing.ts BASELINE_BODY): a flat gradient with one sin.
                glsl: "vec4 effect(Ctx c) { return vec4(vec3(0.5 + 0.5 * sin(c.uv.x * 6.2831853 + c.time)), 1.0); }",
              });
          if (def.kind !== "generator") nodes.push({ id: "below", effect: w.defineEffect(backdrop), props: {}, common });
          nodes.push({ id: "sketch", effect: def, props: {}, common });
          // verify sets this before the page loads; the runtime reads it when a canvas mounts.
          window.__POTTERY_STILL__ = { frame: def.still?.frame ?? 1200, progress: 0 };
          w.mountEffect(document.getElementById("fx")!, { id: "fx", nodes, seed: 3 });
        },
        { sketch: sketch && { spec: sketch.spec, glsl: sketch.glsl }, backdrop: BACKDROP },
      );
      await page
        .waitForFunction(() => ["still", "unavailable"].includes(document.getElementById("fx")?.dataset.state ?? ""), null, { timeout: 60_000 })
        .catch(() => undefined);
      const probe = (await page.evaluate(() => window.__POTTERY_EFFECTS__?.canvases[0])) as Probe | undefined;
      if (!probe || probe.state !== "still")
        throw new Error(`did not render a still: ${JSON.stringify(probe)}${errors.length ? `\n${errors.join("\n")}` : ""}`);
      const png = await page.locator("#fx").screenshot();
      const pixels = await page.evaluate(async (b64) => {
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
          if (seen.size < 2000) seen.add(px);
          h = Math.imul(h ^ px, 16777619) >>> 0;
        }
        return { hash: h.toString(16), distinct: seen.size };
      }, png.toString("base64"));
      return { ...pixels, probe };
    } finally {
      await page.close();
    }
  }

  for (const name of CARD_NAMES) {
    it(`${name}: renders a picture, the same twice, in both themes and both languages`, { timeout: 180_000 }, async () => {
      const en = readCard(name, "en");
      const ko = readCard(name, "ko");
      const first = await render(en, "light");
      const second = await render(en, "light");
      const korean = await render(ko, "light");
      const dark = await render(en, "dark");
      for (const r of [first, dark]) {
        expect(r.probe.error, JSON.stringify(r.probe.error)).toBeNull();
        // Not blank and not one flat color: a real picture has many distinct colors.
        expect(r.distinct, `${name} draws only ${r.distinct} colors`).toBeGreaterThan(24);
      }
      expect(second.hash, `${name} renders differently twice`).toBe(first.hash);
      expect(korean.hash, `${name}: the Korean sketch draws something else`).toBe(first.hash);
    });
  }

  it("measures each sketch against the flat baseline at 1280×720", { timeout: 600_000 }, async () => {
    // Times the compiler's passes directly, as std/costs.ts was measured: each frame draws every pass and reads one
    // pixel back, so the GPU has finished. (The probe's still timing is not used: on SwiftShader it reports well
    // under the baseline's cost for every effect.)
    const page = await browser.newPage();
    try {
      const time = async (layers: LayerNode[]) => {
        const plan = planTree(layers, { coarse: false, floatTargets: true });
        const passes = plan.passes.map((p) => ({ id: p.id, fragment: p.fragment, scale: p.scale, inputs: p.inputs, screen: p.target === "screen", block: Array.from(new Uint8Array(blockBytes(p.block, layers))) }));
        const runs: number[] = [];
        for (let run = 0; run < 5; run++) runs.push(await page.evaluate(TIME_PASSES, { passes, size: FULL_HD_720, frames: 10 }));
        return { ms: runs.sort((a, b) => a - b)[2], passes: plan.passes.length, tier: plan.tier };
      };
      const baseline = defineEffect({
        name: "baseline",
        kind: "generator",
        tier: "T1",
        description: { en: "baseline", ko: "baseline" },
        // The unit of the cost table (std/testing.ts BASELINE_BODY): a flat gradient with one sin.
        glsl: "vec4 effect(Ctx c) { return vec4(vec3(0.5 + 0.5 * sin(c.uv.x * 6.2831853 + c.time)), 1.0); }",
      }) as unknown as EffectDefinition;
      const compiled = await time([node("sketch", baseline)]);
      // The unit of costs.ts: the same flat gradient as a bare shader, without the compiler's output stage.
      const raw: number[] = [];
      for (let run = 0; run < 5; run++)
        raw.push(await page.evaluate(TIME_PASSES, { passes: [{ id: "raw", fragment: effectFragment("generator", BASELINE_BODY), scale: 1, inputs: [], screen: true, block: [] }], size: FULL_HD_720, frames: 10 }));
      const base = { ms: raw.sort((a, b) => a - b)[2] };
      const rows: string[] = [];
      for (const name of CARD_NAMES) {
        const def = buildSketch(readCard(name, "en"), defineEffect as never) as unknown as EffectDefinition;
        const layers = def.kind === "generator" ? [node("sketch", def)] : [node("below", backdrop), node("sketch", def)];
        const r = await time(layers);
        rows.push(`${name.padEnd(16)} ${r.tier} passes ${r.passes}  ${r.ms.toFixed(1)} ms  ${(r.ms / base.ms).toFixed(1)}×`);
        expect(Number.isFinite(r.ms), name).toBe(true);
      }
      console.log(`baseline ${base.ms.toFixed(1)} ms (through the compiler ${compiled.ms.toFixed(1)} ms)\n${rows.join("\n")}`);
    } finally {
      await page.close();
    }
  });
});

/** The size every cost is measured at. */
const FULL_HD_720: [number, number] = [1280, 720];
const common = { blend: "normal" as const, opacity: 1, visible: true };
const node = (id: string, effect: EffectDefinition): LayerNode => ({ id, effect, props: {}, common });
const backdrop = defineEffect(BACKDROP as never) as unknown as EffectDefinition;

/** A pass's uniform block filled with the layers' defaults, a fixed frame and plausible OKLab token colors. */
function blockBytes(block: PassSpec["block"], layers: LayerNode[]): ArrayBuffer {
  const data = new ArrayBuffer(Math.max(16, Math.ceil(block.byteSize / 16) * 16));
  const byId = new Map(layers.map((l) => [l.id, l.effect]));
  const defaults = (id: string) => Object.fromEntries(Object.entries(byId.get(id)!.props).map(([k, spec]) => [k, (spec as { default: unknown }).default]));
  const frame = { time: 1.2, frame: 72, dt: 1 / 60, seed: 3, progress: 0, reveal: 1, pointer: [-1, -1] as [number, number], res: [1280, 720] as [number, number], dark: 1 };
  const tokens = new Map<string, number>();
  fillBlock(data, block.fields, {
    ctx: { res: [1280, 720], aspect: 1280 / 720, time: 1.2, seed: 3, reveal: 1, progress: 0, pointer: [-1, -1], dark: 1, pixelRatio: 1, renderRes: [1280, 720] },
    prop: (id, prop) => defaults(id)[prop],
    extra: (id, name) => byId.get(id)!.cpu?.(defaults(id) as never, frame, {})?.[name],
    common: (_, field) => (field === "opacity" || field === "scale" ? 1 : 0),
    options: (id, prop) => (byId.get(id)!.props[prop] as { options?: readonly string[] }).options,
    color: (token) => {
      if (!tokens.has(token)) tokens.set(token, tokens.size);
      const h = tokens.get(token)! * 1.7;
      return { L: 0.6, a: 0.12 * Math.cos(h), b: 0.12 * Math.sin(h), alpha: 1 };
    },
  });
  return data;
}

/** Runs in the page: draws the passes `frames` times (after a warm-up) and returns the mean ms per frame. */
const TIME_PASSES = async ({ passes, size, frames }: { passes: { id: string; fragment: string; scale: number; inputs: { sampler: string; from: string }[]; screen: boolean; block: number[] }[]; size: [number, number]; frames: number }) => {
  const [w, h] = size;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false, premultipliedAlpha: true })!;
  gl.getExtension("EXT_color_buffer_float");
  const vs = gl.createShader(gl.VERTEX_SHADER)!;
  gl.shaderSource(vs, "#version 300 es\nout vec2 v_uv;\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v_uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }");
  gl.compileShader(vs);
  gl.bindVertexArray(gl.createVertexArray());
  const built = passes.map((p) => {
    const fs = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fs, p.fragment);
    gl.compileShader(fs);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`${p.id}: ${gl.getShaderInfoLog(fs)} ${gl.getProgramInfoLog(prog)}`);
    const ubo = gl.createBuffer();
    gl.bindBuffer(gl.UNIFORM_BUFFER, ubo);
    gl.bufferData(gl.UNIFORM_BUFFER, Math.max(16, p.block.length), gl.STATIC_DRAW);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, new Uint8Array(p.block));
    const blockIndex = gl.getUniformBlockIndex(prog, "U");
    if (blockIndex !== gl.INVALID_INDEX) gl.uniformBlockBinding(prog, blockIndex, 0);
    // The bare baseline shader (std/testing.ts) takes plain uniforms instead of a block.
    gl.useProgram(prog);
    gl.uniform2f(gl.getUniformLocation(prog, "u_res"), w * p.scale, h * p.scale);
    gl.uniform1f(gl.getUniformLocation(prog, "u_time"), 1.2);
    gl.uniform1f(gl.getUniformLocation(prog, "u_seed"), 3);
    const pw = Math.max(1, Math.round(w * p.scale));
    const ph = Math.max(1, Math.round(h * p.scale));
    let fbo: WebGLFramebuffer | null = null;
    let tex: WebGLTexture | null = null;
    if (!p.screen) {
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, pw, ph);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    }
    return { ...p, prog, ubo, fbo, tex, pw, ph };
  });
  const px = new Uint8Array(4);
  const frame = () => {
    for (const b of built) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbo);
      gl.viewport(0, 0, b.pw, b.ph);
      gl.useProgram(b.prog);
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, b.ubo);
      b.inputs.forEach((input, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, built.find((o) => o.id === input.from)!.tex);
        gl.uniform1i(gl.getUniformLocation(b.prog, input.sampler), unit);
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  };
  for (let i = 0; i < 3; i++) frame();
  const t0 = performance.now();
  for (let i = 0; i < frames; i++) frame();
  return (performance.now() - t0) / frames;
};
