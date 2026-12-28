import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { it, expect } from "vitest";

const root = resolve(import.meta.dirname, "../../tests/consumer");
const consumer = createRequire(resolve(root, "package.json"));

// Probe a known default in the built consumer. No style threshold applies to arbitrary product buttons.
it.runIf(existsSync(chromium.executablePath()))("distinguishes missing generated utilities from a deliberately bare control", async () => {
  const vite = await import(pathToFileURL(consumer.resolve("vite")).href);
  const server = await vite.createServer({
    root, server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const { Button } = await server.ssrLoadModule("/src/components/ui/button.tsx");
    const html = [false, true].map(unstyled => renderToStaticMarkup(createElement(Button, { unstyled }, "Print"))).join("");
    const sheet = await server.transformRequest("/src/styles/global.css?direct");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent("<!doctype html>" + html);
      const controls = page.locator("button");
      const inspect = () => controls.evaluateAll(nodes => nodes.map(el => {
        const style = getComputedStyle(el);
        return { present: style.display === "inline-flex" && parseFloat(style.minHeight) > 0, height: style.minHeight };
      }));
      expect((await inspect())[0].present).toBe(false);
      await page.addStyleTag({ content: sheet.code });
      const [standard, bare] = await inspect();
      expect(standard.present).toBe(true);
      expect(bare.present).toBe(false);
      await page.keyboard.press("Tab");
      expect(await controls.first().evaluate(el => el.matches(":focus-visible") && getComputedStyle(el).outlineStyle !== "none")).toBe(true);
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
}, 45_000);
