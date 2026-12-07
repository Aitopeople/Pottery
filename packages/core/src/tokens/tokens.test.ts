import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildTokens, HandEditedError } from "./build.js";
import { contrastRatio, generateScale } from "./color.js";
import { generateTokens } from "./generate.js";
import { readTokenSource, writeOverrides } from "./source.js";

const templateDir = resolve(import.meta.dirname, "../../../../design-system");

function tempSystem(): string {
  const dir = mkdtempSync(join(tmpdir(), "pottery-tokens-"));
  cpSync(join(templateDir, "tokens"), join(dir, "tokens"), { recursive: true });
  return dir;
}

describe("palette", () => {
  it("meets the grade-difference contrast targets", () => {
    const scale = generateScale("#2f6fed", true);
    expect(contrastRatio(scale["0"], scale["50"])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(scale["30"], scale["80"])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(scale["40"], scale["90"])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(scale["10"], scale["50"])).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(scale["20"], scale["90"])).toBeGreaterThanOrEqual(7);
  });
});

describe("generateTokens", () => {
  it("resolves the default set and passes every declared contrast pair", () => {
    const set = generateTokens(readTokenSource(templateDir));
    const md = set.semantic.find((t) => t.path === "spacing.md")!;
    expect(md.cssVar).toBe("--spacing-md");
    expect(md.light).toBe("16px");
    expect(set.semantic.find((t) => t.path === "color.surface.default")!.cssVar).toBe("--color-surface");
    const failures = set.contrast.filter((c) => !c.pass);
    expect(failures).toEqual([]);
  });

  it("applies overrides to semantic tokens", () => {
    const source = readTokenSource(templateDir);
    const set = generateTokens({ ...source, overrides: { "spacing.md": "20px" } });
    const md = set.semantic.find((t) => t.path === "spacing.md")!;
    expect(md.light).toBe("20px");
    expect(md.overridden).toBe(true);
  });
});

describe("buildTokens", () => {
  it("writes tokens.css with the theme reset, breakpoints and rem values", () => {
    const dir = tempSystem();
    buildTokens(dir);
    const css = readFileSync(join(dir, "dist/tokens.css"), "utf8");
    expect(css).toContain("--*: initial;");
    expect(css).toContain("--spacing-md: 1rem;");
    expect(css).toContain("--breakpoint-lg: 64rem;");
    expect(css).toMatch(/--color-surface: light-dark\(#ffffff, #[0-9a-f]{6}\);/);
    expect(css).not.toMatch(/@theme[^}]*--palette-/);
  });

  it("refuses to overwrite a hand-edited generated file", () => {
    const dir = tempSystem();
    buildTokens(dir);
    const file = join(dir, "dist/tokens.css");
    writeFileSync(file, readFileSync(file, "utf8").replace("--spacing-md: 1rem", "--spacing-md: 2rem"));
    expect(() => buildTokens(dir)).toThrow(HandEditedError);
    expect(() => buildTokens(dir, { force: true })).not.toThrow();
  });

  it("changes one line of overrides.json per edit", () => {
    const dir = tempSystem();
    writeOverrides(dir, { "spacing.lg": "24px" });
    const before = readFileSync(join(dir, "tokens/overrides.json"), "utf8").split("\n");
    writeOverrides(dir, { "spacing.lg": "28px" });
    const after = readFileSync(join(dir, "tokens/overrides.json"), "utf8").split("\n");
    const changed = after.filter((line, i) => line !== before[i]);
    expect(changed).toEqual(['  "spacing.lg": "28px"']);
  });
});
