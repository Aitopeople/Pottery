import { afterEach, expect, it, vi } from "vitest";
import * as util from "../util.js";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { resolveConfig } from "../config.js";
import { readTokenSource } from "./source.js";
import { HandEditedError } from "./build.js";
import { applyThemePlan, projectThemeHash, projectThemePlan, projectThemeState, readProjectTokens } from "./project.js";

const system = resolve(import.meta.dirname, "../../../../design-system");
const dirs: string[] = [];
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "pottery-theme-"));
  dirs.push(root);
  const config = resolveConfig(root, { system: { source: system } });
  config.raw.system = { package: "@ptry/design-system" };
  const global = join(root, config.styles.global);
  mkdirSync(join(root, "src/styles"), { recursive: true });
  writeFileSync(global, '@import "tailwindcss";\r\n@import "@ptry/design-system/tokens.css";\r\n/* mine */\r\n');
  return { config, global, css: join(root, "pottery/theme.css") };
}

it("round trips project-only seeds and references, preserving the application CSS and package defaults", () => {
  const { config, global, css } = fixture();
  const hash = projectThemeHash(config);
  const base = readTokenSource(system);
  const source = readProjectTokens(system, config);
  source.seeds.density = "compact";
  source.overrides["spacing.md"] = "18px";
  source.overrides["component.table-cell.padding"] = "{spacing.sm}";
  const plan = projectThemePlan(config, source);
  expect(existsSync(css)).toBe(false);
  applyThemePlan(plan.files);
  expect(projectThemeHash(config)).not.toBe(hash);
  expect(readProjectTokens(system, config)).toEqual(source);
  expect(readTokenSource(system)).toEqual(base);
  expect(readFileSync(global, "utf8")).toContain('tokens.css";\r\n@import "../../pottery/theme.css";\r\n/* mine */');
  expect(readFileSync(css, "utf8")).toContain("--spacing-md: 1.125rem;");
  expect(readFileSync(css, "utf8")).toContain("--table-cell-padding: var(--spacing-sm)");
  expect(projectThemePlan(config, source).files).toEqual([]);
  applyThemePlan(projectThemePlan(config, base).files);
  expect(readProjectTokens(system, config)).toEqual(base);
  expect(readFileSync(css, "utf8")).not.toContain("--spacing-md");
});

it.each(['\uFEFF@import "base.css";\r\n', '@import "base.css"'])("preserves the last import in %j", input => {
  const { config, global } = fixture();
  writeFileSync(global, input);
  applyThemePlan(projectThemePlan(config, readTokenSource(system)).files);
  expect(readFileSync(global, "utf8")).toMatch(/^\uFEFF?@import "base.css";\r?\n@import "\.\.\/\.\.\/pottery\/theme.css";\s*$/);
});

it("detects an orphaned import without writing or duplicating an existing url() import", () => {
  const { config, global } = fixture();
  expect(projectThemeState(config)).toBe("absent");
  writeFileSync(global, '@import url("../../pottery/theme.css");\n');
  const before = projectThemeHash(config);
  expect(projectThemeState(config)).toBe("missing-source");
  const plan = projectThemePlan(config, readTokenSource(system));
  expect(plan.files.map(f => f.display)).toEqual(["pottery/theme.json", "pottery/theme.css"]);
  expect(projectThemeHash(config)).toBe(before);
  applyThemePlan(plan.files);
  expect(projectThemeState(config)).toBe("configured");
});

it("refuses to clobber manual changes or write outside the product", () => {
  const { config, css } = fixture();
  const base = readTokenSource(system);
  applyThemePlan(projectThemePlan(config, base).files);
  writeFileSync(css, "/* hand edited */");
  expect(() => projectThemePlan(config, base)).toThrow(HandEditedError);
  config.styles.global = "../global.css";
  expect(() => projectThemePlan(config, base, true)).toThrow();
});

it("rolls back new theme files if the product stylesheet changed after preview", () => {
  const { config, global, css } = fixture();
  const plan = projectThemePlan(config, readTokenSource(system));
  writeFileSync(global, "/* changed while the editor was open */");
  expect(() => applyThemePlan(plan.files)).toThrow(/global\.css/);
  expect(readFileSync(global, "utf8")).toBe("/* changed while the editor was open */");
  expect(existsSync(css)).toBe(false);
  expect(existsSync(join(config.root, "pottery/theme.json"))).toBe(false);
});

it("never replaces a project edit made during a later failed theme write", () => {
  const { config, global, css } = fixture();
  const plan = projectThemePlan(config, readTokenSource(system));
  const theme = join(config.root, "pottery/theme.json");
  const atomic = util.writeFileAtomic;
  const spy = vi.spyOn(util, "writeFileAtomic").mockImplementation((path, text) => {
    if (path === global) {
      writeFileSync(theme, "concurrent edit");
      throw Error("cannot save");
    }
    atomic(path, text);
  });
  try {
    expect(() => applyThemePlan(plan.files)).toThrow(/theme\.json/);
    expect(readFileSync(theme, "utf8")).toBe("concurrent edit");
    expect(existsSync(css)).toBe(false);
  } finally {
    spy.mockRestore();
  }
});
