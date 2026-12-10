// Test only: a stand-in for the effects runtime (design-system/components/effects), small enough to read in
// one go. It keeps the contract verify reads: the probe on window.__POTTERY_EFFECTS__, the still
// (window.__POTTERY_STILL__), data-state on the container, reduced motion from the media query or
// <html data-motion="reduce">, the poster on context loss, idle when off screen or paused. Each variant
// breaks one of those on purpose so verify.slow.test.ts can see its check fire.
import { createElement as h, useEffect, useRef } from "react";

export type Variant =
  | "good"
  | "blank"
  | "never-restores"
  | "compile-error"
  | "ignores-reduce"
  | "never-idle"
  | "needs-gpu"
  | "heavy"
  | "paper"
  // A light that follows the pointer, drawn only when it moves: as it should be, declared but never drawn,
  // followed even where pointer input is off, and never asleep again after the first move.
  | "pointer"
  | "pointer-dead"
  | "pointer-ungated"
  | "pointer-restless"
  // A light strong enough to wash out the heading it passes under.
  | "pointer-glare";

/** Variants that draw a frame when something changes and keep no frame loop. */
const drawnOnce = (v: Variant) => v === "paper" || v.startsWith("pointer");
const readsPointer = (v: Variant) => v.startsWith("pointer");
/** What shows while there is no frame: the gradient, one flat color (as a token poster of one color is), or nothing. */
export type Poster = "gradient" | "flat" | "none";

interface Entry {
  id: string;
  state: string;
  tier: string;
  passes: number;
  cost: number;
  renderScale: number;
  pixels: number;
  contexts: number;
  compileMs: number;
  frameMs: number | null;
  idle: boolean;
  pointer: boolean;
  /** A still's frame timed in turn with the baseline pass and with that pass over one pixel. */
  timing: { frame: number[]; baseline: number[]; sync: number[] } | null;
  reason: string | null;
  error: { layer: string; effect: string; line: number | null; column: number | null; message: string } | null;
  lose(): void;
  restore(): void;
}

interface ProbeGlobal {
  canvases: Entry[];
  readonly contexts: number;
  loseContext(id: string): void;
  restoreContext(id: string): void;
}

type Point = [number, number];
type Win = Window & { __POTTERY_EFFECTS__?: ProbeGlobal; __POTTERY_STILL__?: { frame: number; progress: number; pointer?: Point | { path: Point[]; stepMs: number } } };

function probe(): ProbeGlobal {
  const w = window as Win;
  if (!w.__POTTERY_EFFECTS__) {
    const canvases: Entry[] = [];
    w.__POTTERY_EFFECTS__ = {
      canvases,
      get contexts() {
        return canvases.reduce((n, c) => n + c.contexts, 0);
      },
      loseContext: (id) => canvases.find((c) => c.id === id)?.lose(),
      restoreContext: (id) => canvases.find((c) => c.id === id)?.restore(),
    };
  }
  return w.__POTTERY_EFFECTS__;
}

const VERTEX = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

/** Dark drifting color fields; `time` in ms, `progress` 0–1. `paper` is a still sheet with grain: nothing in it moves. */
function fragment(variant: Variant): string {
  const body =
    variant === "blank"
      ? "o = vec4(0.0);"
      : variant === "paper"
        ? `vec2 cell = floor(uv * u_res / 6.0);
  uint n = uint(cell.x) * 1597334677u ^ uint(cell.y) * 3812015801u;
  n = (n ^ (n >> 16)) * 2246822519u;
  o = vec4(vec3(0.93, 0.88, 0.78) - 0.12 * float(n >> 24) / 255.0 + 0.0 * (u_time + u_progress), 1.0);`
        : variant === "compile-error"
        ? "o = vec4(undefinedColor(uv), 1.0);"
        : `float t = u_time * 0.001;
  float w = 0.5 + 0.5 * sin(uv.x * 6.2831 + t * 1.3 + u_progress * 6.2831);
  float v = 0.5 + 0.5 * cos(uv.y * 4.0 - t * 0.7);
  vec3 col = mix(mix(vec3(0.04, 0.06, 0.14), vec3(0.16, 0.12, 0.42), uv.y), vec3(0.30, 0.08, 0.36), w * v * 0.8);
  ${variant.startsWith("pointer") && variant !== "pointer-dead" ? `if (u_pointer.x >= 0.0) col += ${variant === "pointer-glare" ? "0.9 * smoothstep(0.6, 0.0" : "0.18 * smoothstep(0.25, 0.0"}, distance(uv, u_pointer));` : ""}
  ${variant === "heavy" ? "float acc = 0.0; for (int i = 0; i < 480; i++) { float f = float(i); acc += sin(uv.x * f + t) * cos(uv.y * f - t); } col += acc * 0.0002;" : ""}
  o = vec4(col, 1.0);`;
  return `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_progress;
uniform vec2 u_pointer;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  ${body}
}`;
}

const BASELINE = `#version 300 es
precision highp float;
uniform vec2 u_res;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  o = vec4(vec3(clamp(uv.y + 0.1 * sin(uv.x * 6.0), 0.0, 1.0)), 1.0);
}`;

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
const pageProgress = () => {
  const s = document.scrollingElement ?? document.documentElement;
  const max = s.scrollHeight - s.clientHeight;
  return max > 0 ? s.scrollTop / max : 0;
};

function mount(box: HTMLDivElement, canvas: HTMLCanvasElement, pause: HTMLButtonElement | null, id: string, variant: Variant, tier: string) {
  const still = (window as Win).__POTTERY_STILL__;
  const set = (state: string) => {
    entry.state = state;
    box.dataset.state = state;
  };
  let gl: WebGL2RenderingContext | null = null;
  let program: WebGLProgram | null = null;
  let baseline: WebGLProgram | null = null;
  let lose: WEBGL_lose_context | null = null;
  let raf = 0;
  let visible = true;
  let paused = false;
  const times: number[] = [];
  const entry: Entry = {
    id, state: "poster", tier, passes: 1, cost: tier === "T2" ? 3 : 1, renderScale: 1, pixels: 0, contexts: 0, compileMs: 0, frameMs: null, idle: true, pointer: readsPointer(variant), timing: null, reason: null, error: null,
    lose: () => lose?.loseContext(),
    restore: () => lose?.restoreContext(),
  };
  probe().canvases.push(entry);

  const build = (): boolean => {
    const r = box.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(r.width));
    canvas.height = Math.max(1, Math.round(r.height));
    entry.pixels = canvas.width * canvas.height;
    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) {
      if (variant === "needs-gpu") throw new Error("WebGL2 is required");
      entry.reason = "no-webgl2";
      set("unavailable");
      return false;
    }
    entry.contexts = 1;
    lose = gl.getExtension("WEBGL_lose_context");
    const start = performance.now();
    const shader = (type: number, source: string) => {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, source);
      gl!.compileShader(s);
      return s;
    };
    const fs = shader(gl.FRAGMENT_SHADER, fragment(variant));
    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(fs) ?? "";
      const line = /ERROR: \d+:(\d+):/.exec(log);
      entry.reason = "compile";
      entry.error = { layer: "base", effect: "fixture", line: line ? Number(line[1]) : null, column: null, message: log.split("\n")[0].replace(/^ERROR: \d+:\d+: /, "") };
      console.error(`[effects] ${id} did not compile: ${entry.error.message}`);
      lose?.loseContext();
      entry.contexts = 0;
      set("unavailable");
      return false;
    }
    program = gl.createProgram()!;
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    // The baseline pass: a flat gradient with one sin.
    baseline = gl.createProgram()!;
    gl.attachShader(baseline, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(baseline, shader(gl.FRAGMENT_SHADER, BASELINE));
    gl.linkProgram(baseline);
    gl.useProgram(program);
    gl.finish();
    entry.compileMs = performance.now() - start;
    return true;
  };

  /** One frame; a 1-pixel read waits for the GPU, so frameMs is the frame's whole cost. */
  // The pointer in the canvas's uv, y up; (-1, -1) when there is none.
  let pointer: Point = [-1, -1];
  const fine = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
  const pointerOn = () => readsPointer(variant) && (variant === "pointer-ungated" || (fine() && !reducedMotion()));
  const draw = (time: number, progress: number) => {
    if (!gl || !program) return;
    const start = performance.now();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(gl.getUniformLocation(program, "u_res"), canvas.width, canvas.height);
    gl.uniform1f(gl.getUniformLocation(program, "u_time"), time % 1_000_000);
    gl.uniform1f(gl.getUniformLocation(program, "u_progress"), progress);
    gl.uniform2f(gl.getUniformLocation(program, "u_pointer"), pointer[0], pointer[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    times.push(performance.now() - start);
    if (times.length > 30) times.shift();
    entry.frameMs = times.reduce((a, b) => a + b, 0) / times.length;
  };

  /** The baseline pass, read back; `onePixel` draws one pixel of it. Returns how long it took. */
  const drawBaseline = (onePixel: boolean): number => {
    if (!gl || !program || !baseline) return 0;
    const start = performance.now();
    gl.useProgram(baseline);
    gl.viewport(0, 0, onePixel ? 1 : canvas.width, onePixel ? 1 : canvas.height);
    gl.uniform2f(gl.getUniformLocation(baseline, "u_res"), canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.useProgram(program);
    return performance.now() - start;
  };
  /** Times a still as the runtime does: ten rounds of sync, baseline, frame; the frame is drawn last. */
  const timeStill = (time: number, progress: number) => {
    drawBaseline(true);
    drawBaseline(false);
    const timing = { frame: [] as number[], baseline: [] as number[], sync: [] as number[] };
    times.length = 0;
    for (let i = 0; i < 10; i++) {
      timing.sync.push(drawBaseline(true));
      timing.baseline.push(drawBaseline(false));
      draw(time, progress);
      timing.frame.push(times[times.length - 1]);
    }
    entry.timing = timing;
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    entry.idle = true;
  };
  // "never-idle" draws on off screen and through the pause toggle; what is drawn once never loops.
  const running = () => !drawnOnce(variant) && (variant === "never-idle" || (visible && !paused)) && entry.state === "live";
  const loop = () => {
    if (raf || !running()) return;
    entry.idle = false;
    const tick = (now: number) => {
      raf = 0;
      if (!running()) return stop();
      draw(now + 800, pageProgress());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (!build()) return;
    if (still) {
      // A still's pointer: where its path ends, unless pointer input is off here.
      const asked = still.pointer;
      const last = Array.isArray(asked) ? asked : asked?.path[asked.path.length - 1];
      pointer = last && pointerOn() ? last : [-1, -1];
      // SwiftShader (and some drivers) finish compiling on the first draw: a frame before the still keeps
      // that out of frameMs.
      draw(still.frame + 800, still.progress);
      timeStill(still.frame + 800, still.progress);
      set("still");
    } else if (reducedMotion() && variant !== "ignores-reduce") {
      draw(1200 + 800, 1);
      set("still");
    } else if (drawnOnce(variant)) {
      // Drawn once: live, with no frame loop.
      draw(800, 0);
      set("live");
    } else {
      set("live");
      loop();
    }
  };

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    // A failed compile gives its context back on purpose and stays unavailable.
    if (entry.state === "unavailable") return;
    stop();
    entry.contexts = 0;
    set("poster");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    if (variant !== "never-restores") begin();
  });
  // A pointer variant draws a frame for each move and is asleep again a moment later ("pointer-restless" never is).
  let rest = 0;
  const onMove = (event: PointerEvent) => {
    if (!pointerOn() || entry.state !== "live") return;
    const r = box.getBoundingClientRect();
    pointer = [(event.clientX - r.left) / r.width, 1 - (event.clientY - r.top) / r.height];
    draw(800, 0);
    entry.idle = false;
    clearTimeout(rest);
    if (variant !== "pointer-restless") rest = window.setTimeout(() => (entry.idle = true), 200);
  };
  if (readsPointer(variant)) window.addEventListener("pointermove", onMove, { passive: true });
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (running()) loop();
    else stop();
  });
  io.observe(box);
  const onPause = () => {
    paused = !paused;
    pause!.setAttribute("aria-pressed", String(paused));
    if (!running()) stop();
    else loop();
  };
  pause?.addEventListener("click", onPause);
  begin();
  return () => {
    stop();
    io.disconnect();
    pause?.removeEventListener("click", onPause);
    window.removeEventListener("pointermove", onMove);
    clearTimeout(rest);
    const list = probe().canvases;
    list.splice(list.indexOf(entry), 1);
  };
}

export function Effect({ id, variant = "good", tier = "T1", poster = "gradient" }: { id: string; variant?: Variant; tier?: string; poster?: Poster }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pause = useRef<HTMLButtonElement>(null);
  useEffect(() => mount(box.current!, canvas.current!, pause.current, id, variant, tier), [id, variant, tier]);
  return h(
    "div",
    { ref: box, className: "fx", "data-effect-id": id, "data-state": "poster", "data-tier": tier, "data-passes": 1, style: { position: "absolute", inset: 0 } },
    poster !== "none" && h("div", { className: "fx-poster", style: poster === "flat" ? { background: "#ede0c7" } : undefined }),
    h("canvas", { ref: canvas, "aria-hidden": true }),
    // Nothing to pause in a canvas that draws once.
    !drawnOnce(variant) && h("button", { ref: pause, type: "button", className: "fx-pause", "aria-pressed": false, "aria-label": "Pause animation" }, "❚❚"),
  );
}

export interface SceneProps {
  variant?: Variant;
  /** Canvases side by side in the hero, each with its own context. */
  count?: number;
  textColor?: string;
  /** Loads an image from another origin. */
  beacon?: boolean;
  /** Takes the wheel: a non-passive listener that prevents the default. */
  hijack?: boolean;
  /** The tier the canvas declares. */
  tier?: string;
  poster?: Poster;
  /** No heading over the effect: its area shows the effect, or its poster, and nothing else. */
  bare?: boolean;
}

/** A hero with an effect behind its heading, and a section below it so the page scrolls. */
export function Scene({ variant = "good", count = 1, textColor = "#ffffff", beacon = false, hijack = false, tier, poster, bare = false }: SceneProps) {
  useEffect(() => {
    if (beacon) new Image().src = "http://localhost:59999/pixel.png";
    if (!hijack) return;
    const take = (event: WheelEvent) => event.preventDefault();
    window.addEventListener("wheel", take, { passive: false });
    return () => window.removeEventListener("wheel", take);
  }, [beacon, hijack]);
  return h(
    "main",
    null,
    h(
      "section",
      { style: { position: "relative", height: "100vh", background: "#0a0f24", display: "flex" } },
      ...Array.from({ length: count }, (_, i) => h("div", { key: i, style: { position: "relative", flex: 1 } }, h(Effect, { id: count > 1 ? `hero-${i + 1}` : "hero", variant, tier, poster }))),
      !bare &&
        h(
          "div",
          { style: { position: "absolute", left: 48, top: 96, maxWidth: 560, color: textColor } },
          h("h1", { style: { fontSize: 48, margin: 0 } }, "Light from below"),
          h("p", { style: { fontSize: 18 } }, "Colour drifts behind the heading while the page stays readable."),
        ),
    ),
    h("section", { style: { padding: 48, minHeight: "100vh" } }, h("h2", null, "Pricing"), h("p", null, "Plans for teams of every size.")),
  );
}
