import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { decodePng } from "../../packages/dashboard/server/png";
import { parseLooks, type LookLayer } from "./immersive-looks";
import { designSystemModules } from "./modules";

// The copyable examples can typecheck and meet the pass budget while showing
// almost nothing. Compare the actual recommended layers, not the richer stories.
const root = resolve(import.meta.dirname, "..");
const examples = readFileSync(resolve(root, "../skills/pottery-immersive/references/looks.md"), "utf8");
const looks = parseLooks(examples.replace(/\r\n/g, "\n"), "Looks", 1);
const require = createRequire(import.meta.url);
const { chromium } = require("playwright") as typeof import("playwright");

async function bundle(layers: LookLayer[]) {
  const path = createRequire(require.resolve("vitest/package.json")).resolve("vite");
  const vite = (await import(pathToFileURL(path).href)) as typeof import("vite");
  const names = [...new Set(layers.map(l => l.name))];
  const entry = resolve(root, "test/virtual-pottery-looks.js").replaceAll("\\", "/");
  const output = await vite.build({
    root, configFile: false, logLevel: "silent",
    plugins: [designSystemModules(root), {
      name: "pottery-look-fixture",
      resolveId: id => id.replaceAll("\\", "/") === entry ? "\0" + entry : undefined,
      load(id) {
        if (id !== "\0" + entry) return;
        const mount = resolve(root, "components/effects/runtime/mount.ts").replace(/\\/g, "/");
        return [
          'import { mountEffect } from ' + JSON.stringify(mount),
          ...names.map((name, i) => 'import * as mod' + i + ' from "@/components/ui/effects/' + name + '"'),
          'const effects = [' + names.map((_, i) => '...Object.values(mod' + i + ')').join(",") + ']',
          'window.renderLook = (layers) => {',
          '  window.current?.destroy()',
          '  const common = { opacity: 1, visible: true, blend: "normal" }',
          '  const nodes = layers.map(({ name, props }, i) => ({',
          '    id: "layer" + i, props, common, effect: effects.find(e => e?.name === name && e?.kind),',
          '  }))',
          '  window.current = mountEffect(document.querySelector("main"), { nodes, seed: 0 })',
          '}',
        ].join("\n");
      },
    }],
    define: { "process.env.NODE_ENV": '"production"' },
    build: { write: false, lib: { entry, formats: ["iife"], name: "fixture" } },
  });
  const result = Array.isArray(output) ? output[0] : output;
  if (!("output" in result) || result.output[0]?.type !== "chunk") throw Error("Missing look fixture");
  return result.output[0].code;
}

describe.runIf(existsSync(chromium.executablePath()))("visible filter examples in the immersive skill", () => {
  const selected = ["Split channels", "Soft edge"].map(title => looks.find(row => row.look === title));
  let browser: Browser;
  let script: string;
  beforeAll(async () => {
    expect(selected.every(row => row && row.layers.length >= 2), "Missing filter example").toBe(true);
    script = await bundle(selected.flatMap(row => row!.layers));
    browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  }, 60_000);
  afterAll(async () => { await browser?.close(); });

  it.each(["light", "dark"] as const)("changes visible pixels at the documented values in %s", { timeout: 60_000 }, async scheme => {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 }, colorScheme: scheme });
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    try {
      const tokens = readFileSync(resolve(root, "dist/tokens.css"), "utf8").replaceAll("@theme {", ":root {");
      await page.setContent('<style>' + tokens + ':root{color-scheme:' + scheme + '}body{margin:0;background:var(--color-surface)}main{width:480px;height:270px;position:relative}</style><main></main>');
      await page.addScriptTag({ content: script });
      const snap = async (layers: LookLayer[]) => {
        await page.evaluate(layers => {
          (window as unknown as { renderLook: (l: LookLayer[]) => void }).renderLook(layers);
        }, layers);
        await page.waitForFunction(() => window.__POTTERY_EFFECTS__?.canvases[0]?.rendered?.count);
        await page.evaluate(() => window.__POTTERY_EFFECTS__!.preview!({ mode: "still", time: 1800, progress: 0.5 }));
        await page.waitForFunction(() => {
          const c = window.__POTTERY_EFFECTS__?.canvases[0];
          return c?.state === "still" && c.rendered?.time === 1800;
        });
        return decodePng(await page.screenshot());
      };
      for (const row of selected) {
        const { layers, look } = row!;
        const raw = await snap(layers.slice(0, -1));
        const filtered = await snap(layers);
        let changed = 0;
        for (let i = 0; i < raw.data.length; i += 4) {
          if (Math.abs(filtered.data[i] - raw.data[i]) >= 8 || Math.abs(filtered.data[i + 1] - raw.data[i + 1]) >= 8 ||
              Math.abs(filtered.data[i + 2] - raw.data[i + 2]) >= 8) changed++;
        }
        // Ignore isolated antialiasing noise. This floor is specific to these
        // demonstrations, not a minimum intensity for product artwork.
        expect(changed / (raw.width * raw.height), look).toBeGreaterThan(0.01);
      }
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  });
});
