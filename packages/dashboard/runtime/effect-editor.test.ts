// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error plain browser module without types
import { setupEffectEditor } from "./effect-editor.js";

function setup() {
  const host = document.createElement("div");
  host.dataset.slot = "effect-canvas";
  host.dataset.effectId = "a";
  document.body.append(host);
  const post = vi.fn();
  const request = vi.fn((fn: FrameRequestCallback) => { frame = fn; return 7; });
  let frame: FrameRequestCallback;
  const win = { document, MutationObserver,
    __POTTERY_EFFECTS__: { canvases: [{ id: "a", state: "live", renderScale: 1, reason: null as string | null }] },
    requestAnimationFrame: request, cancelAnimationFrame: vi.fn(),
    getComputedStyle: () => Object.assign(["--color-info", "--space-sm", "--color-bad(), url()"], {
      colorScheme: "dark",
      getPropertyValue: (token: string) => token === "--color-info" ? "light-dark(blue, cyan)" : "",
    }),
    CSS: { supports: vi.fn(() => true) },
    setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window),
    __POTTERY_EFFECT_EDITOR__: (_source: object) => () => {},
  };
  const editor = setupEffectEditor(win, post, () => "test");
  const binding = { bind: "scroll", to: [0, 1] };
  const colors = Object.freeze(["--color-graphic-1", "--color-graphic-2"]);
  const stops = Object.freeze([{ color: "--color-graphic-1", at: 0 }, { color: "--color-graphic-2", at: 1 }]);
  const mask = { id: "a", props: { speed: 0.4, progress: binding }, effect: { name: "sample", tier: "T1", glsl: "never serialized", props: {
    mode: { type: "enum", options: ["radial", "directional"], default: "radial" },
    speed: { type: "number", default: 1, step: 0.1, range: [0, 2] },
    count: { type: "int", default: 1, range: [1, 7] },
    center: { type: "vec2", range: [0, 1], default: [0.5, 0.5] },
    palette: { type: "colors", default: colors },
    stops: { type: "ramp", default: stops },
    active: { type: "boolean", default: true },
    progress: { type: "number", default: 0, range: [0, 1] },
    shape: { type: "shape" },
  } } };
  const nodes = [{ id: "s", effect: { name: "study-lake" }, children: [mask] }];
  const apply = vi.fn();
  const attach = () => win.__POTTERY_EFFECT_EDITOR__({ host, nodes, apply });
  const layers = () => post.mock.calls.findLast(([m]) => m.type === "pottery:effect-layers")![0];
  const key = (prop: string, index?: number) => layers().layers[0].fields.find((f: { prop: string; index?: number }) => f.prop === prop && f.index === index).key;
  return { post, host, apply, attach, nodes, key, layers, binding, editor, frame: () => frame(0), request, win, colors, stops };
}

afterEach(() => document.body.replaceChildren());

describe("effect preview editor", () => {
  it("reports a switch to forced colors without waiting for another draw", async () => {
    vi.useFakeTimers();
    try {
      const { attach, editor, post, win, host } = setup();
      const detach = attach();
      await Promise.resolve();
      await vi.advanceTimersByTimeAsync(200);
      post.mockClear();
      const canvas = win.__POTTERY_EFFECTS__.canvases[0];
      canvas.state = "poster";
      canvas.reason = "forced-colors";
      host.dataset.state = "poster";
      await Promise.resolve();
      await vi.advanceTimersByTimeAsync(200);
      expect(post).toHaveBeenCalledWith(expect.objectContaining({
        type: "pottery:effect-stats", summary: [expect.objectContaining({ state: "poster", reason: "forced-colors" })],
      }));
      detach();
      editor.reset();
      await Promise.resolve();
      await Promise.resolve();
      post.mockClear();
      host.dataset.state = "live";
      await vi.advanceTimersByTimeAsync(200);
      expect(post).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("exposes only declared scalar controls and the names of locked inputs", async () => {
    const { attach, layers, apply, editor } = setup();
    attach();
    await Promise.resolve();
    const { layers: list, tokens } = layers();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ name: "sample", canvas: "a", bindings: [{ prop: "progress", source: "scroll" }] });
    expect(list[0].fields.map((f: { prop: string }) => f.prop)).not.toContain("progress");
    expect(JSON.stringify(list)).not.toMatch(/shape|study-lake|never serialized/);
    expect(list[0].swatches).toEqual({ "--color-info": { color: "light-dark(blue, cyan)", scheme: "dark" } });
    expect(tokens).toEqual(["--color-graphic-1", "--color-graphic-2", "--color-info"]);
    expect(apply).not.toHaveBeenCalled();
    editor.reset();
  });

  it("keeps the second host's editing keys when the first canvas is replaced with a fallback", async () => {
    const { attach, layers, editor, win, nodes } = setup();
    attach();
    const inner = document.createElement("canvas");
    inner.dataset.slot = "effect-canvas";
    document.body.firstElementChild!.append(inner);
    const host = document.createElement("div");
    host.dataset.slot = "effect-canvas";
    host.dataset.effectId = "b";
    document.body.append(host);
    win.__POTTERY_EFFECT_EDITOR__({ host, nodes, apply: vi.fn() });
    await Promise.resolve();
    const second = layers().layers[1];
    expect(second).toMatchObject({ canvas: "b", slot: 1 });
    expect(second.key).not.toBe(layers().layers[0].key);
    inner.remove();
    editor.theme();
    await Promise.resolve();
    expect(layers().layers[1].key).toBe(second.key);
    editor.reset();
  });

  it("batches a slider drag, retains unchanged members and restores the authored tree", async () => {
    const { attach, request, key, frame, editor, apply, binding, colors, stops, nodes } = setup();
    attach();
    await Promise.resolve();
    editor.tune({ [key("speed")]: 1.1 });
    editor.tune({ [key("speed")]: 0, [key("active")]: false, [key("center", 1)]: 0,
      [key("palette", 1)]: "--color-info", [key("stops", 0)]: "--color-info", [key("mode")]: "directional" });
    expect(request).toHaveBeenCalledTimes(1);
    frame();
    const result = apply.mock.calls[0][0][0].children[0].props;
    expect(result).toEqual({ speed: 0, active: false, progress: binding, center: [0.5, 0], mode: "directional",
      palette: [colors[0], "--color-info"], stops: [{ color: "--color-info", at: 0 }, stops[1]] });
    expect(result.progress).toBe(binding);
    editor.tune({});
    frame();
    expect(apply.mock.calls[1][0]).toBe(nodes);
    expect(nodes[0].children[0].props.speed).toBe(0.4);
    editor.reset();
  });

  it("rejects invalid, off-step and non-schema inputs without touching a canvas", async () => {
    const { attach, key, frame, editor, apply } = setup();
    attach();
    await Promise.resolve();
    for (const speed of [-1, 2.1, 0.26, Infinity, NaN, "0", { bind: "time" }]) {
      editor.tune({ [key("speed")]: speed, [key("count")]: 1.5, [key("active")]: "false",
        [key("mode")]: "other", [key("palette", 1)]: "--color-unknown", progress: 0, constructor: "bad" });
      frame();
    }
    expect(apply).not.toHaveBeenCalled();
    editor.reset();
  });

  it("reapplies to the same story after replay and cancels queued work on navigation", async () => {
    const { attach, key, frame, editor, win, apply } = setup();
    const dispose = attach();
    await Promise.resolve();
    editor.tune({ [key("speed")]: 0 });
    frame();
    dispose();
    attach();
    await Promise.resolve();
    expect(apply).toHaveBeenCalledTimes(2);
    editor.tune({ [key("speed")]: 1 });
    editor.reset();
    expect(win.cancelAnimationFrame).toHaveBeenCalledWith(7);
    attach();
    await Promise.resolve();
    expect(apply).toHaveBeenCalledTimes(2);
    editor.reset();
  });
});
