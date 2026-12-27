/**
 * WebGL contexts: how many a page holds, what happens when one is lost, and the compiled programs that live
 * in them.
 *
 * - By default keep one context per page with a peak of two. A second context is granted when a second canvas comes
 *   near the viewport; as soon as one of them is far off screen it gives its context back (and shows its
 *   poster), so a page settles back to one. At two, a newcomer takes the context of a canvas far off screen
 *   (else one merely out of view); with both near, it waits on its poster. Measured: the 17th context on a page makes the
 *   oldest one lost, so the runtime never comes near that.
 * - `webglcontextlost`: the canvas prevents the default, stops and shows its poster; `webglcontextrestored`
 *   rebuilds from the layer tree. Three losses in 30 s and it stays on its poster.
 * - A page-wide failure (no WebGL2, no context, out of memory) is remembered; later canvases go straight to
 *   their posters.
 * - Programs are cached by the plan's structure key, four per page, compiled without blocking when
 *   `KHR_parallel_shader_compile` is there.
 */

export const DEFAULT_CONTEXTS = 1;
export const MAX_CONTEXTS = 2;
export const LOSS_LIMIT = 3;
export const LOSS_WINDOW_MS = 30_000;
export const PROGRAMS_PER_PAGE = 4;

export const CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  alpha: true,
  premultipliedAlpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  preserveDrawingBuffer: false,
  powerPreference: "default",
};

// ---------------------------------------------------------------------------------------------------------
// Page-wide failure latch.

let failure: string | null = null;

export function markPageFailure(reason: string): void {
  failure ??= reason;
}

export function pageFailure(): string | null {
  return failure;
}

export function webgl2Available(): boolean {
  return typeof WebGL2RenderingContext !== "undefined";
}

/** Get a WebGL2 context, or null (and latch the page failure). */
export function createContext(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  if (failure) return null;
  if (!webgl2Available()) {
    markPageFailure("no-webgl2");
    return null;
  }
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", CONTEXT_ATTRIBUTES) as WebGL2RenderingContext | null;
  } catch {
    gl = null;
  }
  if (!gl) {
    markPageFailure("no-context");
    return null;
  }
  return gl;
}

/** Call after building GL objects: out of memory is a page-wide failure. */
export function checkOutOfMemory(gl: WebGL2RenderingContext): boolean {
  if (gl.getError() === gl.OUT_OF_MEMORY) {
    markPageFailure("out-of-memory");
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------------------------------------
// Losses.

export class LossTracker {
  private times: number[] = [];
  /** Record a loss at `now`; returns true when the canvas should give up (three in 30 s). */
  record(now: number): boolean {
    this.times = this.times.filter((t) => now - t < LOSS_WINDOW_MS);
    this.times.push(now);
    return this.times.length >= LOSS_LIMIT;
  }
  get count(): number {
    return this.times.length;
  }
}

// ---------------------------------------------------------------------------------------------------------
// Context policy.

export interface ContextClient {
  /** Within 200 px of the viewport. */
  near: boolean;
  /** More than a viewport away. */
  far: boolean;
  /** Take a context: create the canvas's GL and build. */
  grant(): void;
  /** Give the context back: release GL and show the poster. */
  revoke(): void;
}

export class ContextPolicy {
  private readonly live: ContextClient[] = [];
  private readonly waiting: ContextClient[] = [];
  readonly preferred: number;
  readonly max: number;

  constructor(preferred = DEFAULT_CONTEXTS, max = MAX_CONTEXTS) {
    this.preferred = preferred;
    this.max = max;
  }

  get count(): number {
    return this.live.length;
  }

  holds(c: ContextClient): boolean {
    return this.live.includes(c);
  }

  /** A canvas came near and wants a context. */
  request(c: ContextClient): void {
    if (this.live.includes(c) || this.waiting.includes(c)) return;
    this.waiting.push(c);
    this.settle();
  }

  /** A canvas unmounted, or gave up. */
  release(c: ContextClient): void {
    remove(this.waiting, c);
    if (remove(this.live, c)) this.settle();
  }

  /** A canvas's `near` or `far` changed. */
  changed(c: ContextClient): void {
    if (!c.near) remove(this.waiting, c);
    this.settle();
  }

  private settle(): void {
    // Over the preferred count, a far canvas gives its context back.
    for (const c of [...this.live]) {
      if (this.live.length <= this.preferred) break;
      if (c.far) this.evict(c);
    }
    while (this.waiting.length) {
      const next = this.waiting[0];
      if (this.live.length >= this.max) {
        // Take one from a canvas that is far off screen, else from one merely out of view; oldest first.
        const victim = this.live.find((c) => c.far) ?? this.live.find((c) => !c.near);
        if (!victim) return;
        this.evict(victim);
      }
      this.waiting.shift();
      this.live.push(next);
      next.grant();
    }
  }

  private evict(c: ContextClient): void {
    remove(this.live, c);
    c.revoke();
  }
}

function remove<T>(list: T[], item: T): boolean {
  const i = list.indexOf(item);
  if (i < 0) return false;
  list.splice(i, 1);
  return true;
}

// ---------------------------------------------------------------------------------------------------------
// Programs.

/** The runtime's vertex shader: one full-screen triangle from `gl_VertexID`, no attributes. */
export const VERTEX_SHADER = /* glsl */ `#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

const COMPLETION_STATUS_KHR = 0x91b1;

export interface ProgramEntry {
  program: WebGLProgram;
  vertex: WebGLShader;
  fragment: WebGLShader;
  status: "pending" | "ready" | "failed";
  error?: string;
  startedAt: number;
  readyMs?: number;
}

/**
 * Compiled programs, per context, evicted least-recently-used beyond four per page. An entry in use by a
 * canvas is never evicted. Keys are `plan.key` + pass id, so canvases with the same structure on the same
 * context share programs.
 */
export class ProgramCache {
  private readonly byContext = new Map<WebGL2RenderingContext, Map<string, ProgramEntry>>();
  private readonly order: { gl: WebGL2RenderingContext; key: string }[] = [];
  private readonly users = new Map<string, number>();
  private readonly parallel = new WeakMap<WebGL2RenderingContext, boolean>();
  private readonly limit: number;

  constructor(limit = PROGRAMS_PER_PAGE) {
    this.limit = limit;
  }

  /** Whether the context compiles without blocking. */
  isParallel(gl: WebGL2RenderingContext): boolean {
    let p = this.parallel.get(gl);
    if (p === undefined) {
      p = gl.getExtension("KHR_parallel_shader_compile") !== null;
      this.parallel.set(gl, p);
    }
    return p;
  }

  /** Get or start compiling a program. Without the extension it is checked at once (blocking). */
  acquire(gl: WebGL2RenderingContext, key: string, fragmentSource: string, now: number): ProgramEntry {
    let map = this.byContext.get(gl);
    if (!map) this.byContext.set(gl, (map = new Map()));
    let entry = map.get(key);
    if (!entry) {
      entry = compile(gl, fragmentSource, now);
      map.set(key, entry);
      if (!this.isParallel(gl)) poll(gl, entry, false, now);
    }
    this.touch(gl, key);
    const uk = userKey(gl, key);
    this.users.set(uk, (this.users.get(uk) ?? 0) + 1);
    this.evict();
    return entry;
  }

  /** Check a pending program; returns its status. */
  poll(gl: WebGL2RenderingContext, entry: ProgramEntry, now: number): ProgramEntry["status"] {
    return poll(gl, entry, this.isParallel(gl), now);
  }

  release(gl: WebGL2RenderingContext, key: string): void {
    const uk = userKey(gl, key);
    const n = (this.users.get(uk) ?? 1) - 1;
    if (n <= 0) this.users.delete(uk);
    else this.users.set(uk, n);
    this.evict();
  }

  /** A context was lost or released: its programs are gone. */
  forget(gl: WebGL2RenderingContext): void {
    this.byContext.delete(gl);
    for (let i = this.order.length - 1; i >= 0; i--) if (this.order[i].gl === gl) this.order.splice(i, 1);
    for (const k of [...this.users.keys()]) if (k.startsWith(`${contextId(gl)}|`)) this.users.delete(k);
  }

  get size(): number {
    return this.order.length;
  }

  private touch(gl: WebGL2RenderingContext, key: string): void {
    const i = this.order.findIndex((o) => o.gl === gl && o.key === key);
    if (i >= 0) this.order.splice(i, 1);
    this.order.push({ gl, key });
  }

  private evict(): void {
    for (let i = 0; i < this.order.length && this.order.length > this.limit; ) {
      const { gl, key } = this.order[i];
      if (this.users.has(userKey(gl, key))) {
        i++;
        continue;
      }
      this.order.splice(i, 1);
      const map = this.byContext.get(gl);
      const entry = map?.get(key);
      map?.delete(key);
      if (entry && !gl.isContextLost()) {
        gl.deleteProgram(entry.program);
        gl.deleteShader(entry.vertex);
        gl.deleteShader(entry.fragment);
      }
    }
  }
}

const ids = new WeakMap<WebGL2RenderingContext, number>();
let nextId = 1;
function contextId(gl: WebGL2RenderingContext): number {
  let id = ids.get(gl);
  if (!id) ids.set(gl, (id = nextId++));
  return id;
}
const userKey = (gl: WebGL2RenderingContext, key: string) => `${contextId(gl)}|${key}`;

function compile(gl: WebGL2RenderingContext, fragmentSource: string, now: number): ProgramEntry {
  const vertex = gl.createShader(gl.VERTEX_SHADER)!;
  gl.shaderSource(vertex, VERTEX_SHADER);
  gl.compileShader(vertex);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER)!;
  gl.shaderSource(fragment, fragmentSource);
  gl.compileShader(fragment);
  const program = gl.createProgram()!;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  // Nothing is queried here: with KHR_parallel_shader_compile that is what keeps it from blocking.
  return { program, vertex, fragment, status: "pending", startedAt: now };
}

function poll(gl: WebGL2RenderingContext, e: ProgramEntry, parallel: boolean, now: number): ProgramEntry["status"] {
  if (e.status !== "pending") return e.status;
  if (parallel && !gl.getProgramParameter(e.program, COMPLETION_STATUS_KHR)) return "pending";
  if (gl.getProgramParameter(e.program, gl.LINK_STATUS)) {
    e.status = "ready";
  } else {
    e.status = "failed";
    e.error = gl.getShaderInfoLog(e.fragment) || gl.getShaderInfoLog(e.vertex) || gl.getProgramInfoLog(e.program) || "link failed";
  }
  e.readyMs = now - e.startedAt;
  return e.status;
}
