import { describe, expect, it, vi } from "vitest";
import { configureEffectRuntime, page } from "./mount";
import { ContextPolicy, LOSS_WINDOW_MS, LossTracker, ProgramCache, type ContextClient } from "./context";

function client(name: string, near = true, far = false) {
  const log: string[] = [];
  const c: ContextClient & { log: string[]; name: string } = {
    name,
    near,
    far,
    log,
    grant: () => log.push("grant"),
    revoke: () => log.push("revoke"),
  };
  return c;
}

describe("ContextPolicy", () => {
  it("allows an explicit runtime budget and validates it before changing defaults", () => {
    expect(() => configureEffectRuntime({ contexts: 0 })).toThrow();
    expect(() => configureEffectRuntime({ preferredContexts: 3, contexts: 2 })).toThrow();
    expect(() => configureEffectRuntime({ pixelsFine: Infinity })).toThrow();
    configureEffectRuntime({ contexts: 3, preferredContexts: 2, pixelsFine: 500000 });
    try {
      for (let i = 0; i < 4; i++) page.policy.request(client(String(i)));
      expect(page.policy.count).toBe(3);
      expect(page.policy.preferred).toBe(2);
    } finally {
      configureEffectRuntime({});
    }
    expect(page.policy.max).toBe(2);
  });
  it("grants the first canvas, and a second while both are near", () => {
    const p = new ContextPolicy();
    const a = client("a");
    const b = client("b");
    p.request(a);
    p.request(b);
    expect(a.log).toEqual(["grant"]);
    expect(b.log).toEqual(["grant"]);
    expect(p.count).toBe(2);
  });

  it("settles back to one context when a canvas is far off screen", () => {
    const p = new ContextPolicy();
    const a = client("a");
    const b = client("b");
    p.request(a);
    p.request(b);
    Object.assign(a, { near: false, far: true });
    p.changed(a);
    expect(a.log).toEqual(["grant", "revoke"]);
    expect(p.count).toBe(1);
    expect(p.holds(b)).toBe(true);
  });

  it("never holds more than two: a third takes the context of the canvas far off screen", () => {
    const p = new ContextPolicy();
    const a = client("a");
    const b = client("b");
    const c = client("c");
    p.request(a);
    p.request(b);
    // a scrolls out of view but is not yet far: it keeps its context until someone needs it.
    a.near = false;
    p.changed(a);
    expect(p.count).toBe(2);
    p.request(c);
    expect(a.log).toEqual(["grant", "revoke"]);
    expect(c.log).toEqual(["grant"]);
    expect(p.count).toBe(2);
  });

  it("makes a newcomer wait on its poster while two near canvases hold contexts, and grants it when one leaves", () => {
    const p = new ContextPolicy();
    const a = client("a");
    const b = client("b");
    const c = client("c");
    p.request(a);
    p.request(b);
    p.request(c);
    expect(c.log).toEqual([]);
    p.release(a);
    expect(c.log).toEqual(["grant"]);
    expect(p.count).toBe(2);
  });

  it("drops a waiting canvas that moved away", () => {
    const p = new ContextPolicy();
    const [a, b, c] = [client("a"), client("b"), client("c")];
    p.request(a);
    p.request(b);
    p.request(c);
    c.near = false;
    p.changed(c);
    p.release(a);
    expect(c.log).toEqual([]);
  });
});

describe("LossTracker", () => {
  it("gives up on the third loss within 30 s, not on three spread out", () => {
    const t = new LossTracker();
    expect(t.record(0)).toBe(false);
    expect(t.record(LOSS_WINDOW_MS + 1)).toBe(false);
    expect(t.record(2 * LOSS_WINDOW_MS + 2)).toBe(false);
    expect(t.record(2 * LOSS_WINDOW_MS + 100)).toBe(false);
    expect(t.record(2 * LOSS_WINDOW_MS + 200)).toBe(true);
  });
});

/** Just enough of WebGL2 for the program cache. */
function fakeGL(opts: { parallel?: boolean; link?: boolean } = {}) {
  let done = false;
  const gl = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    LINK_STATUS: 3,
    createShader: vi.fn(() => ({})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    createProgram: vi.fn(() => ({})),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    deleteProgram: vi.fn(),
    deleteShader: vi.fn(),
    isContextLost: () => false,
    getExtension: (name: string) => (name === "KHR_parallel_shader_compile" && opts.parallel ? {} : null),
    getProgramParameter: vi.fn((_p: unknown, pname: number) => (pname === 0x91b1 ? done : (opts.link ?? true))),
    getShaderInfoLog: () => "ERROR: 0:12: 'foo' : undeclared identifier",
    getProgramInfoLog: () => "",
  };
  return { gl: gl as unknown as WebGL2RenderingContext, raw: gl, finish: () => (done = true) };
}

describe("ProgramCache", () => {
  it("with KHR_parallel_shader_compile, starts compiling without querying and reports ready when the driver is done", () => {
    const { gl, raw, finish } = fakeGL({ parallel: true });
    const cache = new ProgramCache();
    const e = cache.acquire(gl, "k#p0", "src", 0);
    expect(e.status).toBe("pending");
    expect(raw.getProgramParameter).not.toHaveBeenCalled();
    expect(cache.poll(gl, e, 5)).toBe("pending");
    finish();
    expect(cache.poll(gl, e, 9)).toBe("ready");
    expect(e.readyMs).toBe(9);
  });

  it("without it, checks at once (the canvas compiles before it is seen)", () => {
    const { gl } = fakeGL();
    const e = new ProgramCache().acquire(gl, "k#p0", "src", 0);
    expect(e.status).toBe("ready");
  });

  it("reports a failed link with the shader log", () => {
    const { gl } = fakeGL({ link: false });
    const e = new ProgramCache().acquire(gl, "k#p0", "src", 0);
    expect(e.status).toBe("failed");
    expect(e.error).toContain("undeclared identifier");
  });

  it("shares a program between canvases with the same structure on one context", () => {
    const { gl, raw } = fakeGL();
    const cache = new ProgramCache();
    const a = cache.acquire(gl, "k#p0", "src", 0);
    const b = cache.acquire(gl, "k#p0", "src", 0);
    expect(a).toBe(b);
    expect(raw.createProgram).toHaveBeenCalledTimes(1);
  });

  it("keeps four per page, evicting the least recently used that no canvas uses", () => {
    const { gl, raw } = fakeGL();
    const cache = new ProgramCache();
    for (const k of ["a", "b", "c", "d", "e"]) {
      cache.acquire(gl, k, "src", 0);
      cache.release(gl, k);
    }
    expect(cache.size).toBe(4);
    expect(raw.deleteProgram).toHaveBeenCalledTimes(1);
    // One in use is never evicted.
    cache.acquire(gl, "f", "src", 0);
    for (const k of ["g", "h", "i", "j"]) {
      cache.acquire(gl, k, "src", 0);
      cache.release(gl, k);
    }
    expect(cache.acquire(gl, "f", "src", 0).status).toBe("ready");
    expect(raw.createProgram).toHaveBeenCalledTimes(10);
  });

  it("forgets every program of a lost context", () => {
    const { gl, raw } = fakeGL();
    const cache = new ProgramCache();
    cache.acquire(gl, "a", "src", 0);
    cache.forget(gl);
    expect(cache.size).toBe(0);
    cache.acquire(gl, "a", "src", 0);
    expect(raw.createProgram).toHaveBeenCalledTimes(2);
  });
});
