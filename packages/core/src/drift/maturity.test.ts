import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resolveConfig } from "../config.js";
import { withLocale } from "../i18n/index.js";
import { loadCheckEnvironment, runCheckWith } from "./engine.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** A product with three installed components at different maturities and one page importing all of them. */
async function check(page: string) {
  const root = mkdtempSync(join(tmpdir(), "pottery-maturity-"));
  dirs.push(root);
  mkdirSync(join(root, "src", "components", "ui"), { recursive: true });
  const entry = (maturity: string, name: string) => ({ version: "0.1.0", implementation: "base-ui", maturity, files: { [`src/components/ui/${name}.tsx`]: "x" } });
  writeFileSync(
    join(root, "pottery.lock"),
    JSON.stringify({ registry: { source: systemDir, version: "0.1.0" }, components: { button: entry("beta", "button"), carousel: entry("experimental", "carousel"), old: entry("deprecated", "old") } }),
  );
  for (const n of ["button", "carousel", "old"]) writeFileSync(join(root, "src", "components", "ui", `${n}.tsx`), `export const X = () => <i className="dark:bg-surface-muted" />;\n`);
  writeFileSync(join(root, "src", "page.tsx"), page);
  const config = resolveConfig(root, { system: { source: systemDir }, drift: { include: ["src/**/*.{ts,tsx,css}"] } });
  return runCheckWith(await loadCheckEnvironment(root, config));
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

  it("accepts a pottery-ignore comment with a reason", async () => {
    const report = await check(['// pottery-ignore drift experimental-usage: pilot screen, owner accepts the risk', 'import { Carousel } from "@/components/ui/carousel";', ""].join("\n"));
    expect(report.findings).toHaveLength(1);
    expect(report.findings[0].exception?.valid).toBe(true);
    expect(report.summary.warnings).toBe(0);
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
