import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { StoryEntry } from "./preview.js";
import { DEFAULT_MATRIX, loadMatrix, planConditions, runVerify, selectTargets } from "./verify.js";

const repo = resolve(import.meta.dirname, "../../..");
const example = join(repo, "examples/order-table");

describe("planConditions", () => {
  it("runs the baseline, one axis at a time, Korean and reduced motion, and names what it cannot run", async () => {
    const matrix = await loadMatrix(join(repo, "design-system"));
    const { conditions, notChecked } = planConditions(matrix, "pr");
    expect(conditions.map((c) => c.label)).toEqual([
      "baseline",
      "viewport:360 input:touch",
      "viewport:768 input:touch",
      "colorScheme:dark",
      "contrast:high",
      "textScale:2",
      "lang:ko",
      "lang:pseudo",
      "motion:reduce",
    ]);
    expect(conditions[0]).toMatchObject({ viewport: 1280, input: "mouse", colorScheme: "light", lang: "en", motion: "full", engine: "chromium" });
    // One axis changes; the rest stay at the baseline.
    expect(conditions.find((c) => c.label === "lang:ko")).toMatchObject({ viewport: 1280, colorScheme: "light", lang: "ko" });
    // The locked keyboard condition is not dropped silently: it is reported as not checked.
    expect(notChecked).toEqual(["density:compact (density-aware)", "input:keyboard", "network:slow (data-loading)"]);
  });

  it("adds overlaps and the other engines' baselines for the full set", () => {
    const { conditions } = planConditions(DEFAULT_MATRIX, "full");
    const labels = conditions.map((c) => c.label);
    expect(labels).toContain("viewport:360 input:touch textScale:2");
    expect(labels).toContain("colorScheme:dark contrast:high");
    expect(conditions.find((c) => c.label === "engine:webkit")).toMatchObject({ engine: "webkit", viewport: 1280 });
    expect(labels.filter((l) => l.startsWith("engine:"))).toEqual(["engine:webkit", "engine:firefox"]);
  });
});

describe("selectTargets", () => {
  const entry = (file: string, name: string): StoryEntry => ({ id: `${file}::${name}`, file, title: file, name });
  const entries = [
    entry("src/components/ui/button.stories.tsx", "Primary"),
    entry("src/components/ui/button.stories.tsx", "Danger"),
    entry("src/components/ui/table.stories.tsx", "Default"),
    { id: "page:src/pages/orders.tsx::default", file: "src/pages/orders.tsx", title: "Pages/orders", name: "default" },
    entry("src/pages/widgets/chart.stories.tsx", "Default"),
  ];

  it("takes everything when nothing is named", () => {
    expect(selectTargets(entries, {})).toHaveLength(5);
  });

  it("takes an id, a file or a folder", () => {
    const ids = (targets: string[]) => selectTargets(entries, { targets }).map((e) => e.id);
    expect(ids(["src/components/ui/button.stories.tsx::Danger"])).toEqual(["src/components/ui/button.stories.tsx::Danger"]);
    expect(ids(["src/components/ui/button.stories.tsx"])).toHaveLength(2);
    expect(ids(["src/pages/"])).toEqual(["page:src/pages/orders.tsx::default", "src/pages/widgets/chart.stories.tsx::Default"]);
  });

  it("takes targets whose file changed or that sit next to a changed file", () => {
    const ids = (changed: string[]) => selectTargets(entries, { changed }).map((e) => e.id);
    expect(ids(["src/components/ui/table.tsx"])).toEqual(["src/components/ui/button.stories.tsx::Primary", "src/components/ui/button.stories.tsx::Danger", "src/components/ui/table.stories.tsx::Default"]);
    expect(ids(["src/pages/orders.tsx"])).toEqual(["page:src/pages/orders.tsx::default"]);
    expect(ids(["README.md"])).toEqual([]);
  });
});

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
