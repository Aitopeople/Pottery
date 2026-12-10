/**
 * Test and measurement support for the standard chunks: wraps a chunk's doc example in a complete
 * fragment shader and runs shaders in a browser page. Used by `std.slow.test.ts` and the cost probe;
 * not part of what `pottery add` installs.
 */
import { chunkOrder, chunksCalledBy, chunkSource, STD, type ChunkId, type ExampleKind } from "./index";

/** `Ctx` as the contract defines it. */
export const CTX_GLSL = `struct Ctx {
  vec2 uv;
  vec2 px;
  vec2 res;
  float aspect;
  float time;
  float seed;
  float reveal;
  float progress;
  vec2 pointer;
  float dark;
};`;

export const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const SIGNATURES: Record<ExampleKind, string> = {
  generator: "vec4 effect(Ctx c)",
  pointwise: "vec4 effect(Ctx c, vec4 below)",
  gather: "vec4 effect(Ctx c, sampler2D below)",
  shape: "float effect(Ctx c)",
};

const CALLS: Record<ExampleKind, string> = {
  generator: "o = effect(c);",
  // A premultiplied gradient to work on.
  pointwise: "o = effect(c, vec4(vec3(c.uv.x, c.uv.y, 0.5) * 0.8, 0.8));",
  gather: "o = effect(c, u_below);",
  shape: "float d = effect(c); o = vec4(vec3(clamp(0.5 - d, 0.0, 1.0)), 1.0);",
};

/** A complete fragment shader: chunks, `Ctx`, `effect` with `body`, and a `main` that calls it. */
export function effectFragment(kind: ExampleKind, body: string, chunks: Iterable<string> = []): string {
  const ids = new Set<string>([...chunks, ...chunksCalledBy(body)]);
  return `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec2 u_res;
uniform float u_time;
uniform float u_seed;
uniform sampler2D u_below;
out vec4 o;

${CTX_GLSL}

${chunkSource(ids)}

${SIGNATURES[kind]} {
${body}
}

void main() {
  Ctx c;
  c.px = gl_FragCoord.xy;
  c.res = u_res;
  c.uv = c.px / u_res;
  c.aspect = u_res.x / u_res.y;
  c.time = u_time;
  c.seed = u_seed;
  c.reveal = 1.0;
  c.progress = 0.0;
  c.pointer = vec2(-1.0);
  c.dark = 1.0;
  ${CALLS[kind]}
}
`;
}

/** The shader for a chunk's doc example. */
export function exampleFragment(id: ChunkId): string {
  const { kind, glsl } = STD[id].doc.example;
  return effectFragment(kind, glsl, [id]);
}

/** Every chunk at once, to catch two chunks declaring the same name. */
export function allChunksFragment(): string {
  return effectFragment("generator", "return vec4(c.uv, 0.0, 1.0);", chunkOrder(Object.keys(STD)));
}

/** A flat gradient with one sin: the unit the costs are relative to (as in `shader_cost_probe.md`). */
export const BASELINE_BODY = "return vec4(vec3(0.5 + 0.5 * sin(c.uv.x * 6.2831853 + c.time)), 1.0);";

export interface RenderRequest {
  mode: "render";
  size: [number, number];
  time: number;
  seed: number;
  shaders: string[];
}
export interface TimeRequest {
  mode: "time";
  size: [number, number];
  frames: number;
  shaders: string[];
}
export type RenderResult = { error: string } | { pixels: number[] };
export type TimeResult = { error: string } | { ms: number; compileMs: number };
/** What the runner returns; `fatal` when the page has no usable WebGL2. */
export type RunnerOutput<R> = { fatal: string } | { renderer: string; results: R[] };

/**
 * Source of a function to evaluate in a page as `(${PAGE_RUNNER})(request)`. "render" draws each shader
 * once into an RGBA32F target and returns its pixels as floats (bottom row first); "time" draws each one
 * `frames` times to the canvas at `size`, syncing every frame with a 1×1 `readPixels` as the cost probe
 * did, and returns the mean ms per frame. `u_below` is a 256² mipmapped RGBA8 pattern in both modes.
 */
export const PAGE_RUNNER = String.raw`async (req) => {
  const [w, h] = req.size;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  document.body.appendChild(canvas);
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false });
  if (!gl) return { fatal: "no webgl2" };
  if (!gl.getExtension("EXT_color_buffer_float")) return { fatal: "no EXT_color_buffer_float" };
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);

  const vs = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vs, ${JSON.stringify(VERTEX_SHADER)});
  gl.compileShader(vs);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const N = 256;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    const spot = ((x - 96) ** 2 + (y - 160) ** 2) < 400 ? 255 : 0;
    data[i] = x; data[i + 1] = y; data[i + 2] = spot; data[i + 3] = 255;
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  function build(src) {
    const t0 = performance.now();
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, src);
    gl.compileShader(fs);
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = (gl.getShaderInfoLog(fs) || "") + (gl.getProgramInfoLog(p) || "");
      return { error: log || "link failed" };
    }
    gl.useProgram(p);
    gl.uniform1i(gl.getUniformLocation(p, "u_below"), 0);
    return { program: p, compileMs: performance.now() - t0 };
  }
  function uniforms(p, time, seed) {
    gl.uniform2f(gl.getUniformLocation(p, "u_res"), w, h);
    gl.uniform1f(gl.getUniformLocation(p, "u_time"), time);
    gl.uniform1f(gl.getUniformLocation(p, "u_seed"), seed);
  }

  const results = [];
  if (req.mode === "render") {
    const target = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, target);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.viewport(0, 0, w, h);
    for (const src of req.shaders) {
      const b = build(src);
      if (b.error) { results.push({ error: b.error }); continue; }
      uniforms(b.program, req.time, req.seed);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const out = new Float32Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, out);
      results.push({ pixels: Array.from(out) });
      gl.deleteProgram(b.program);
    }
  } else {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.viewport(0, 0, w, h);
    const px = new Uint8Array(4);
    for (const src of req.shaders) {
      const b = build(src);
      if (b.error) { results.push({ error: b.error }); continue; }
      const frame = (i) => {
        uniforms(b.program, i * 0.016, 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      };
      for (let i = 0; i < 3; i++) frame(i);
      const t0 = performance.now();
      for (let i = 0; i < req.frames; i++) frame(i + 3);
      results.push({ ms: (performance.now() - t0) / req.frames, compileMs: b.compileMs });
      gl.deleteProgram(b.program);
    }
  }
  canvas.remove();
  return { renderer, results };
}`;

/** Chromium flags for the CPU renderer verify uses, so numbers match `shader_cost_probe.md`. */
export const SWIFTSHADER_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
