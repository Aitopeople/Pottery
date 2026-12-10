import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { runVerify, SETTLE } from "./verify.js";

// Slow: starts the example's dev server and Chromium, and renders a story under every condition.
// `pnpm test:slow` and CI run it; `pnpm test` does not.
const example = join(resolve(import.meta.dirname, "../../.."), "examples/order-table");

/** Playwright and its Chromium are optional; CI runs without them, so this renders only where they are installed. */
function chromiumInstalled(): boolean {
  try {
    const { chromium } = createRequire(import.meta.url)("playwright") as { chromium: { executablePath(): string } };
    return existsSync(chromium.executablePath());
  } catch {
    return false;
  }
}

describe.runIf(chromiumInstalled())("SETTLE", () => {
  it("waits for time-based animations but not for scroll-timeline ones", { timeout: 60_000 }, async () => {
    const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      // A 300 ms fade, and two reveals on view() timelines below the fold that stay "running" until scrolled.
      await page.setContent(`<style>
        @keyframes reveal { from { opacity: 0 } to { opacity: 1 } } @keyframes fade { from { opacity: 0 } to { opacity: 1 } }
        .r { animation: reveal linear both; animation-timeline: view(); animation-range: entry 0% entry 100%; height: 200px }
        h1 { animation: fade 300ms both }
      </style><h1>Hello</h1><div style="height:1200px"></div><div class="r">a</div><div class="r">b</div>`);
      const start = performance.now();
      await page.evaluate(SETTLE);
      const took = performance.now() - start;
      expect(await page.evaluate(() => getComputedStyle(document.querySelector("h1")!).opacity)).toBe("1");
      // Before the filter this ran out the 1.5 s deadline every time.
      expect(took).toBeLessThan(1_000);
    } finally {
      await browser.close();
    }
  });
});

describe.runIf(chromiumInstalled())("runVerify in a browser", () => {
  it("renders a story under every condition, with a screenshot each, and reports what it found", { timeout: 180_000 }, async () => {
    const id = "src/components/ui/button.stories.tsx::Primary";
    const report = await runVerify({ root: example, targets: [id] });
    expect(report.targets).toEqual([id]);
    expect(report.runs).toHaveLength(report.conditions.length);
    for (const run of report.runs) {
      expect(run.findings.filter((f) => f.kind === "render" || f.kind === "exception"), run.condition).toEqual([]);
      expect(existsSync(join(example, run.screenshot))).toBe(true);
    }
    expect(existsSync(join(example, report.output, "report.json"))).toBe(true);
  });

  it("plays a story's flow in every condition and checks where it leads", { timeout: 180_000 }, async () => {
    // RowActions clicks (taps, under touch) a row's actions button by its name in the page's language,
    // then waits for a menu item: a flow that did not open the menu is reported as a flow error.
    const id = "src/pages/order-table.stories.tsx::RowActions";
    const report = await runVerify({ root: example, targets: [id] });
    expect(report.runs).toHaveLength(report.conditions.length);
    for (const run of report.runs) expect(run.findings.filter((f) => f.severity === "error"), run.condition).toEqual([]);
  });
});
