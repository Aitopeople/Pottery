import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { decodePng } from "../../packages/dashboard/server/png";
import { designSystemModules } from "./modules";

// What a person sees of a layer's alpha, read back from the composited page: coverage fades paint, and light in a dark
// theme arrives as bright as it was computed (effects/README.md, Runtime, Output).
const root = resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
const { chromium } = require("playwright") as typeof import("playwright");
const hasChromium = existsSync(chromium.executablePath());
const browserSuite = describe.runIf(hasChromium);
const EFFECTS = ["shape-circle", "grain", "aurora", "neon", "mesh-gradient", "liquid-metal", "dither", "gradient-map", "trail"];
const W = 320;
const H = 180;

interface TestLayer {
  name: string;
  props?: Record<string, unknown>;
  opacity?: number;
  visible?: boolean;
}

let browser: Browser;
let script = "";

beforeAll(async () => {
  if (!hasChromium) return;
  const vite = await import(pathToFileURL(createRequire(require.resolve("vitest/package.json")).resolve("vite")).href);
  const entry = resolve(root, "test/virtual-effects-output.js").replaceAll("\\", "/");
  const mount = resolve(root, "components/effects/runtime/mount.ts").replaceAll("\\", "/");
  const source = `import { mountEffect } from ${JSON.stringify(mount)};
${EFFECTS.map((n, i) => `import * as m${i} from "@/components/ui/effects/${n}";`).join("\n")}
const effects = [${EFFECTS.map((_, i) => `...Object.values(m${i})`).join(", ")}];
window.draw = (layers) => {
  window.current?.destroy();
  window.current = mountEffect(document.querySelector("main"), { seed: 0, nodes: layers.map((l, i) => ({
    id: "l" + i, props: l.props ?? {}, common: { opacity: l.opacity ?? 1, visible: l.visible ?? true, blend: "normal" },
    effect: effects.find((e) => e?.name === l.name && e?.kind),
  })) });
};`;
  const out = await vite.build({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [
      designSystemModules(root),
      {
        name: "effects-output-entry",
        resolveId: (id: string) => (id.replaceAll("\\", "/") === entry ? `\0${entry}` : undefined),
        load: (id: string) => (id === `\0${entry}` ? source : undefined),
      },
    ],
    define: { "process.env.NODE_ENV": '"production"' },
    build: { write: false, lib: { entry, formats: ["iife"], name: "effectsOutput" } },
  });
  script = (Array.isArray(out) ? out[0] : out).output[0].code;
  browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
}, 120_000);

afterAll(async () => {
  await browser?.close();
});

type Shot = { data: Uint8Array; at: (x: number, y: number) => number[]; mean: number };

async function open(scheme: "light" | "dark", from: Browser = browser): Promise<{ page: Page; draw: (layers: TestLayer[]) => Promise<Shot> }> {
  // Without a viewport the page keeps the browser's own scale factor.
  const page = await from.newPage({ viewport: from === browser ? { width: W, height: H } : null, colorScheme: scheme });
  const tokens = readFileSync(resolve(root, "dist/tokens.css"), "utf8").replaceAll("@theme {", ":root {");
  await page.setContent(`<style>${tokens}:root{color-scheme:${scheme}}body{margin:0;background:var(--color-surface)}main{position:relative;width:${W}px;height:${H}px}</style><main></main>`);
  await page.addScriptTag({ content: script });
  const draw = async (layers: TestLayer[]) => {
    await page.evaluate((l) => (window as unknown as { draw: (l: TestLayer[]) => void }).draw(l), layers);
    await page.waitForFunction(() => window.__POTTERY_EFFECTS__?.canvases[0]?.rendered?.count);
    await page.evaluate(() => window.__POTTERY_EFFECTS__!.preview!({ mode: "still", time: 1800, progress: 0.5 }));
    await page.waitForFunction(() => {
      const c = window.__POTTERY_EFFECTS__?.canvases[0];
      return c?.state === "still" && c.rendered?.time === 1800;
    });
    const { data } = decodePng(await page.screenshot());
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += data[i + 1];
    return { data, at: (x: number, y: number) => [...data.slice((y * W + x) * 4, (y * W + x) * 4 + 3)], mean: sum / (W * H) };
  };
  return { page, draw };
}

const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: number[], b: number[]) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const circle: TestLayer = { name: "shape-circle", props: { radius: 0.4 } };

browserSuite("a pattern drawn in pixels", () => {
  it("keeps shadows darker than highlights through a gradient map in both themes", { timeout: 90_000 }, async () => {
    for (const scheme of ["light", "dark"] as const) {
      const { page, draw } = await open(scheme);
      // A dark field with a light disc in the middle, and the same map turned over.
      const dark = scheme === "light" ? "--color-surface-inverse" : "--color-surface";
      const field = [{ name: "mesh-gradient", props: { colors: [dark, dark] } }, { name: "shape-circle", props: { radius: 0.2 } }];
      for (const [invert, lighter] of [[false, "disc"], [true, "field"]] as const) {
        const shot = await draw([...field, { name: "gradient-map", props: { invert } }]);
        const [disc, around] = [luminance(shot.at(W / 2, H / 2)), luminance(shot.at(W / 2, 30))];
        expect(disc > around ? "disc" : "field", `${scheme}, invert ${invert}: ${disc} ${around}`).toBe(lighter);
      }
      await page.close();
    }
  });

  it("looks the same size at every scale factor", { timeout: 90_000 }, async () => {
    const flat: TestLayer = { name: "mesh-gradient", props: { colors: ["--color-glow-2", "--color-glow-2"] } };
    const shots = await Promise.all([1, 1.5, 2].map(async (scale) => {
      const scaled = await chromium.launch({ args: [`--force-device-scale-factor=${scale}`, "--window-size=800,600", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
      try {
        const { page, draw } = await open("dark", scaled);
        const shot = async (layers: TestLayer[]) => {
          await draw(layers);
          return decodePng(await page.locator("main").screenshot({ scale: "device" }));
        };
        const dither = await shot([flat, { name: "dither", props: { colors: ["--color-surface", "--color-fg"], pixel: 2 } }]);
        // With an edge in the canvas, grain is drawn at the screen's own pixels: its cells can be compared one by one.
        const grain = await shot([{ name: "shape-circle", props: { radius: 0.4 } }, { name: "grain", props: { amount: 0.3 } }]);
        return { scale, dither, grain };
      } finally {
        await scaled.close();
      }
    }));
    for (const { scale, dither } of shots) {
      expect(dither.width).toBe(W * scale);
      const runs = new Set<number>();
      // One of the two colors: every output also carries an invisible ±1 of its own.
      const light = (x: number, y: number) => dither.data[(y * dither.width + x) * 4] > 127;
      for (let y = 0; y < dither.height; y++) {
        let from = 0;
        for (let x = 1; x < dither.width; x++) {
          if (light(x, y) === light(x - 1, y)) continue;
          if (from > 0) runs.add(x - from);
          from = x;
        }
      }
      // Every run is a whole number of cells of 2 CSS px.
      expect(Math.min(...runs) / scale).toBe(2);
      for (const run of runs) expect((run / scale) % 2).toBe(0);
    }
    // A 1.5 px cell starts on every third CSS px, counted from the bottom left: the same cell on both screens.
    const [one, , two] = shots;
    for (let i = 0; i < 40; i++) {
      const [x, up] = [3 * (2 + 2 * i), 3 * (5 + i)];
      const at = (s: typeof one) => s.grain.data[((H - 1 - up) * s.scale * s.grain.width + x * s.scale) * 4];
      expect(Math.abs(at(one) - at(two))).toBeLessThanOrEqual(2);
    }
  });
});

browserSuite("a dark page", () => {
  it("fades paint by its opacity, keeps grain as quiet as its alpha and shows light in full", { timeout: 90_000 }, async () => {
    const { page, draw } = await open("dark");
    const drawn = await draw([circle]);
    const surface = drawn.at(2, 2);
    const full = drawn.at(W / 2, H / 2);
    const half = (await draw([{ ...circle, opacity: 0.5 }])).at(W / 2, H / 2);
    for (let k = 0; k < 3; k++) expect(Math.abs(half[k] - (full[k] + surface[k]) / 2)).toBeLessThanOrEqual(3);

    // Grain over nothing: a few levels around the surface, not a field of specks.
    const grain = await draw([{ name: "grain" }]);
    expect(Math.max(...grain.data.filter((_, i) => i % 4 === 1))).toBeLessThan(surface[1] + 24);

    // The same light over an opaque field of the surface color, where it adds in linear light, is the reference.
    const field: TestLayer = { name: "mesh-gradient", props: { colors: ["--color-surface", "--color-surface"] } };
    const bare = await draw([{ name: "aurora" }]);
    const over = await draw([field, { name: "aurora" }]);
    expect(bare.mean).toBeGreaterThan(over.mean * 0.95);
    // Its opacity still fades it.
    const faded = await draw([{ name: "aurora", opacity: 0.5 }]);
    expect((faded.mean - surface[1]) / (bare.mean - surface[1])).toBeCloseTo(0.5, 1);

    // Neon's halo, two thirds of a glow outside the tube, is light too.
    const neon = await draw([{ ...circle, visible: false }, { name: "neon", props: { shape: "l0", flicker: 0 } }]);
    expect(Math.max(...neon.at(W / 2, H / 2 - Math.round(0.4 * H) - 8))).toBeGreaterThan(Math.max(...surface) + 30);
    await page.close();
  });
});

browserSuite("a pointer's stroke", () => {
  it("has edges as even as its middle: the stretches it is painted in never add up where they overlap", { timeout: 60_000 }, async () => {
    const { page, draw } = await open("dark");
    const path = Array.from({ length: 7 }, (_, i) => [0.1 + (0.8 * i) / 6, 0.5]);
    await page.evaluate((pointer) => {
      window.__POTTERY_STILL__ = { frame: 1800, pointer } as typeof window.__POTTERY_STILL__;
    }, { path, stepMs: 8 });
    const shot = await draw([
      { name: "mesh-gradient", props: { colors: ["--color-surface", "--color-surface"] } },
      { name: "trail", props: { color: "--color-fg", width: 60, softness: 1, fade: 5000 } },
    ]);
    // Along a line 20 px off the middle the paint only fades toward the older end.
    let peak = 0;
    let ripple = 0;
    for (let x = 60; x <= 260; x++) {
      const v = shot.at(x, H / 2 - 20)[1];
      peak = Math.max(peak, v);
      ripple = Math.max(ripple, peak - v);
    }
    expect(peak).toBeGreaterThan(shot.at(2, 2)[1] + 40);
    expect(ripple).toBeLessThanOrEqual(3);
    await page.close();
  });
});

browserSuite("liquid metal's default bands", () => {
  it.each(["light", "dark"] as const)("read at 4.5:1 on both surfaces in the %s theme", { timeout: 60_000 }, async (scheme) => {
    const { page, draw } = await open(scheme);
    const surfaces = await page.evaluate(() =>
      ["--color-surface", "--color-surface-subtle"].map((name) => {
        const probe = document.body.appendChild(document.createElement("i"));
        probe.style.color = `var(${name})`;
        const ctx = document.createElement("canvas").getContext("2d")!;
        ctx.fillStyle = getComputedStyle(probe).color;
        ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
      }),
    );
    const metal = await draw([{ ...circle, visible: false }, { name: "liquid-metal", props: { shape: "l0" } }]);
    let least = Infinity;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (Math.hypot(x - W / 2, y - H / 2) < 0.4 * H - 4) for (const s of surfaces) least = Math.min(least, contrast(metal.at(x, y), s));
    expect(least).toBeGreaterThanOrEqual(4.5);
    await page.close();
  });
});
