import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { defineEffect } from "../define";
import type { CompileEnv, LayerNode, PassSpec } from "../types";
import { locateGlslErrors, planTree } from "./compile";
import { bloom, blur, circle, domainWarp, fakeStd, gradient, grain, L, mesh, ripple, rays, stepped, swirl, trail, vignette, anchors } from "./compile.fixtures";

// Slow: compiles the compiler's output in headless Chromium (SwiftShader WebGL2), so the GLSL is proven valid,
// the std140 offsets match what the GL reports, and #line maps a GL error to the author's line.
// `pnpm test:slow` runs it; `pnpm test` does not.

interface Pw {
  chromium: { executablePath(): string; launch(opts?: object): Promise<Browser> };
}
interface Browser {
  newPage(): Promise<Page>;
  close(): Promise<void>;
}
interface Page {
  setContent(html: string): Promise<void>;
  evaluate<R, A>(fn: (arg: A) => R | Promise<R>, arg: A): Promise<R>;
}

function playwright(): Pw | undefined {
  try {
    const pw = createRequire(import.meta.url)("playwright") as Pw;
    return existsSync(pw.chromium.executablePath()) ? pw : undefined;
  } catch {
    return undefined;
  }
}

interface Compiled {
  id: string;
  ok: boolean;
  log: string;
  offsets: Record<string, number>;
  blockSize: number;
}

/** Runs in the page: compile and link every fragment with a full-screen-triangle vertex shader. */
function compileInPage(passes: { id: string; fragment: string }[]): Compiled[] {
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) throw new Error("no WebGL2");
  const vs = gl.createShader(gl.VERTEX_SHADER)!;
  gl.shaderSource(vs, "#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }");
  gl.compileShader(vs);
  return passes.map(({ id, fragment }) => {
    const fs = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fs, fragment);
    gl.compileShader(fs);
    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) return { id, ok: false, log: gl.getShaderInfoLog(fs) ?? "", offsets: {}, blockSize: 0 };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { id, ok: false, log: gl.getProgramInfoLog(prog) ?? "", offsets: {}, blockSize: 0 };
    const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
    const indices = Array.from({ length: count }, (_, i) => i);
    const offsets: Record<string, number> = {};
    const blockIdx = gl.getActiveUniforms(prog, indices, gl.UNIFORM_BLOCK_INDEX) as number[];
    const offs = gl.getActiveUniforms(prog, indices, gl.UNIFORM_OFFSET) as number[];
    indices.forEach((i) => {
      if (blockIdx[i] < 0) return;
      offsets[gl.getActiveUniform(prog, i)!.name.replace(/\[0\]$/, "")] = offs[i];
    });
    const block = gl.getUniformBlockIndex(prog, "U");
    const blockSize = block === gl.INVALID_INDEX ? 0 : (gl.getActiveUniformBlockParameter(prog, block, gl.UNIFORM_BLOCK_DATA_SIZE) as number);
    return { id, ok: true, log: "", offsets, blockSize };
  });
}

const pw = playwright();

describe.runIf(pw)("the compiler's GLSL in a browser", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await pw!.chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
    page = await browser.newPage();
    await page.setContent("<!doctype html><title>compile</title>");
  }, 60_000);
  afterAll(async () => browser?.close(), 60_000);

  const compile = (passes: PassSpec[]) => page.evaluate(compileInPage, passes.map((p) => ({ id: p.id, fragment: p.fragment })));

  const trees: [string, LayerNode[]][] = [
    ["a flat stack with every blend mode", [L(mesh), ...(["multiply", "screen", "overlay", "soft-light", "add", "difference", "color"] as const).map((blend) => L(rays, {}, { blend, opacity: 0.5 })), L(grain), L(vignette, {}, { opacity: 0.7 })]],
    ["folded warps", [L(gradient), L(grain), L(swirl, {}, { opacity: 0.5 }), L(ripple)]],
    ["a gather, a T2 gather with mipmaps, a history layer", [L(mesh), L(blur), L(bloom, {}, { blend: "add" }), L(trail), L(grain)]],
    ["a T2 field, a transform and masks", [L(circle, {}, { id: "dot", visible: false }), L(domainWarp, {}, { mask: "dot", maskMode: "luma" }), L(rays, {}, { transform: { rotate: 20, scale: 1.2 }, mask: "dot", maskMode: "invert" }), L(swirl), L(mesh, {}, { mask: "dot", blend: "screen" })]],
    ["scoped children, compile-time props, extras and ramps", [L(stepped, { bands: 3, style: "hard", distortion: 0.4 }), L(vignette, {}, {}, [L(anchors), L(grain)]), L(swirl, {}, { opacity: 0.6 }, [L(rays), L(blur, {}, {}, [L(gradient)])])]],
  ];

  for (const floatTargets of [true, false])
    for (const [name, layers] of trees)
      it(`compiles and links ${name}${floatTargets ? "" : " (RGBA8 targets)"}`, { timeout: 60_000 }, async () => {
        const env: CompileEnv = { coarse: !floatTargets, floatTargets };
        const plan = planTree(layers, env, fakeStd);
        const results = await compile(plan.passes);
        for (const r of results) expect(r.log, `${r.id}\n${r.log}`).toBe("");
        // The GL lays the block out exactly as PassSpec.block says.
        plan.passes.forEach((pass, i) => {
          const r = results[i];
          for (const f of pass.block.fields) expect(r.offsets[f.name], `${pass.id} ${f.name}`).toBe(f.offset);
          // byteSize is rounded up to 16 bytes, a size the buffer can always be allocated at; ANGLE reports it unrounded.
          expect(pass.block.byteSize - r.blockSize, pass.id).toBeGreaterThanOrEqual(0);
          expect(pass.block.byteSize - r.blockSize, pass.id).toBeLessThan(16);
        });
      });

  it("maps a GL error in the author's code back to the author's line", { timeout: 60_000 }, async () => {
    // A type error the compiler's own checks do not catch, on line 4 of the second layer's GLSL.
    const broken = defineEffect({
      name: "broken",
      kind: "pointwise",
      tier: "T1",
      description: { en: "x", ko: "x" },
      glsl: "\nvec4 effect(Ctx c, vec4 below) {\n  float k = 0.5;\n  float bad = vec2(k);\n  return below * bad;\n}\n",
    });
    const layers = [L(mesh, {}, { id: "m" }), L(broken, {}, { id: "b" })];
    const [r] = await compile(planTree(layers, { coarse: false, floatTargets: true }, fakeStd).passes);
    expect(r.ok).toBe(false);
    const errors = locateGlslErrors(r.log, layers);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0]).toMatchObject({ layer: "b", effect: "broken", line: 4 });
  });
});
