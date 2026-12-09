import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { runVerify } from "./verify.js";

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
});
