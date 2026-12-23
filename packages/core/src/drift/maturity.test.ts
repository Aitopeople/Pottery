import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resolveConfig, type PotteryConfig } from "../config.js";
import { withLocale } from "../i18n/index.js";
import { loadCheckEnvironment, runCheckWith, writeBaseline } from "./engine.js";
import { formatReport } from "./format.js";
import { loadDriftRules } from "./rules.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** A product with three installed components at different maturities and one page importing all of them. */
async function check(page: string, drift: PotteryConfig["drift"] = {}, root = project(page)) {
  const config = resolveConfig(root, { system: { source: systemDir }, drift: { include: ["src/**/*.{ts,tsx,css}"], ...drift } });
  return runCheckWith(await loadCheckEnvironment(root, config));
}

function project(page: string) {
  const root = mkdtempSync(join(tmpdir(), "pottery-maturity-"));
  dirs.push(root);
  mkdirSync(join(root, "src", "components", "ui"), { recursive: true });
  const entry = (maturity: string, name: string) => ({ version: "0.1.0", implementation: "base-ui", maturity, files: { [`src/components/ui/${name}.tsx`]: "x" } });
  writeFileSync(
    join(root, "pottery.lock"),
    JSON.stringify({ registry: { source: systemDir, version: "0.1.0" }, components: { button: entry("beta", "button"), carousel: entry("experimental", "carousel"), old: entry("deprecated", "old"), kanban: entry("experimental", "kanban"), tour: entry("experimental", "tour") } }),
  );
  for (const n of ["button", "carousel", "old"]) writeFileSync(join(root, "src", "components", "ui", `${n}.tsx`), `export const X = () => <i className="dark:bg-surface-muted" />;\n`);
  writeFileSync(join(root, "src", "page.tsx"), page);
  return root;
}

describe("drift: component maturity", () => {
  it("warns at imports of experimental and deprecated components, not beta ones", async () => {
    const report = await withLocale("en", () =>
      check(['import { Button } from "@/components/ui/button";', 'import { Carousel } from "@/components/ui/carousel";', 'import { Old } from "@/components/ui/old";', ""].join("\n")),
    );
    const found = report.findings.map((f) => [f.rule, f.severity, f.line, f.message.split(":")[0]]);
    expect(found).toEqual([
      ["experimental-usage", "warn", 2, "carousel is experimental"],
      ["deprecated-usage", "warn", 3, "old is deprecated"],
    ]);
  });

  it("says once that several installed items are experimental, and keeps every import for the baseline", async () => {
    const page = ["carousel", "kanban", "tour", "carousel"].map((n, i) => `import { X as X${i} } from "@/components/ui/${n}";`).join("\n") + "\n";
    const root = project(page);
    const report = await withLocale("en", () => check(page, {}, root));
    expect(report.summary.warnings).toBe(1);
    const lines = formatReport(report, "text").split("\n").filter((l) => l.includes("experimental-usage"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("3 installed items are experimental");
    expect(lines[0]).toContain("(carousel, kanban, tour)");
    expect(formatReport(report, "github").split("\n")).toHaveLength(1);
    expect(report.findings).toHaveLength(4);
    writeBaseline(root, await loadDriftRules(systemDir), report.findings);
    expect((await check(page, {}, root)).summary).toMatchObject({ warnings: 0, baseline: 4 });
  });

  it("accepts a pottery-ignore comment with a reason", async () => {
    const report = await check(['// pottery-ignore drift experimental-usage: pilot screen, owner accepts the risk', 'import { Carousel } from "@/components/ui/carousel";', ""].join("\n"));
    expect(report.findings).toHaveLength(1);
    expect(report.findings[0].exception?.valid).toBe(true);
    expect(report.summary.warnings).toBe(0);
  });
});

describe("drift: rule levels a product changes", () => {
  const page = 'export const Page = () => <button className="p-[13px] duration-[250ms]">Go</button>;\n';
  const levels = (report: Awaited<ReturnType<typeof check>>) => report.findings.map((f) => [f.rule, f.severity]);

  it("takes the level from pottery.config.ts and shows it with its reason in every report", async () => {
    expect(levels(await check(page))).toEqual([["raw-html", "warn"], ["arbitrary-value", "error"], ["arbitrary-value", "warn"]]);
    const reason = "The checkout form posts natively";
    const report = await withLocale("en", () => check(page, { rules: { "raw-html": { severity: "off", reason }, "arbitrary-value": { severity: "warn", reason: "Migrating" } } }));
    expect(levels(report)).toEqual([["arbitrary-value", "warn"], ["arbitrary-value", "warn"]]);
    expect(report.summary.errors).toBe(0);
    expect(report.ruleOverrides?.[0]).toEqual({ rule: "raw-html", from: "warn", to: "off", reason });
    for (const format of ["text", "json", "sarif", "github"] as const) expect(formatReport(report, format)).toContain(reason);
    // The design system's own rules are cached and shared: another product still gets them.
    expect((await check(page)).ruleOverrides).toBeUndefined();
    expect(levels(await check(page, { rules: { "arbitrary-value": { severity: "error", reason: "Launched" } } }))).toContainEqual(["arbitrary-value", "error"]);
  });

  it("refuses a level without a reason, a misspelled rule and an unknown level", () => {
    const load = (rules: unknown) => () => resolveConfig(systemDir, { system: { source: systemDir }, drift: { rules: rules as never } });
    expect(load({ "raw-html": { severity: "off" } })).toThrow(/reason is required/);
    expect(load({ "raw-html": { severity: "off", reason: "  " } })).toThrow(/reason is required/);
    expect(load({ "raw-htm": { severity: "off", reason: "x" } })).toThrow(/no rule named "raw-htm"/);
    expect(load({ "raw-html": { severity: "ignore", reason: "x" } })).toThrow(/severity must be/);
    expect(load({ "raw-html": "off" })).toThrow(/severity must be/);
    expect(load([])).toThrow(/must be an object/);
  });
});

describe("drift: usage rules in a product", () => {
  it("resolves components through the config, reads the registry index, and spares installed components", async () => {
    const page = [
      'import { Button } from "@/components/ui/button";',
      'import { Box } from "@/components/ui/box";',
      'export const Page = () => <Box className="bg-surface-muted dark:bg-surface"><Button className="mt-md rounded-full" /></Box>;',
      "",
    ].join("\n");
    const report = await check(page);
    const found = report.findings.map((f) => [f.file, f.rule, f.text]);
    expect(found).toEqual([
      ["src/page.tsx", "no-theme-overrides", "dark:bg-surface"],
      ["src/page.tsx", "layout-only-classname", "rounded-full"],
    ]);
  });
});
