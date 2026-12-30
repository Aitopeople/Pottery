import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { removeTemp, temp } from "../../test/system.js";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildTokens, HandEditedError } from "./build.js";
import { contrastExact, contrastRatio, generateScale } from "./color.js";
import { previewCss, renderTokensCss } from "./css.js";
import { generateTokens } from "./generate.js";
import { readTokenSource, writeOverrides } from "./source.js";

const templateDir = resolve(import.meta.dirname, "../../../../design-system");

afterEach(removeTemp);

function tempSystem(): string {
  const dir = temp("pottery-tokens-");
  cpSync(join(templateDir, "tokens"), join(dir, "tokens"), { recursive: true });
  return dir;
}

describe("palette", () => {
  it("clamps CSS rgb channels before checking or compositing a color", () => {
    expect(contrastExact("rgb(0 0 999)", "#000")).toBe(contrastExact("#00f", "#000"));
    expect(contrastExact("#000", "rgb(0 0 999)")).toBeLessThan(3);
    expect(contrastExact("rgb(300 0 0 / 0.5)", "#fff")).toBe(contrastExact("rgb(255 0 0 / 0.5)", "#fff"));
  });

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
  it.each(["#ffff00", "#000080", "#777777", "#ff0000", "#00ff00", "#0000ff"])(
    "keeps text, status, focus and chart contrast in both modes with brand %s", (primary) => {
      const source = readTokenSource(templateDir);
      source.seeds.color.primary = primary;
      const { contrast } = generateTokens(source);
      expect(contrast.filter(c => !c.pass)).toEqual([]);
      for (const mode of ["light", "dark"]) {
        const selected = contrast.find(c => c.mode === mode && c.background === "color.primary.subtle" && c.foreground === "color.line.interactive");
        expect(selected?.required).toBeGreaterThanOrEqual(3);
        const checks = contrast.filter(c => c.mode === mode && c.background === "color.surface.floating");
        for (const name of ["fg.subtle", "primary.fg", "danger.fg", "warning.fg", "success.fg", "info.fg"]) {
          expect(checks.find(c => c.foreground === "color." + name)?.required).toBeGreaterThanOrEqual(4.5);
        }
        for (const name of ["focus", "line.strong", "line.interactive", "graphic.1", "graphic.2", "graphic.3"]) {
          expect(checks.find(c => c.foreground === "color." + name)?.required).toBeGreaterThanOrEqual(3);
        }
      }
    },
  );

  it("rejects an unknown contrast background instead of dropping both checks", () => {
    const source = readTokenSource(templateDir);
    source.definitions.label = {
      $type: "color", $value: "#fff",
      $extensions: { pottery: { contrast: [{ against: "color.missing", min: 4.5 }] } },
    };
    expect(() => generateTokens(source)).toThrow(/color\.missing/);
  });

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

describe("density", () => {
  const source = readTokenSource(templateDir);
  const value = (density: "regular" | "compact", path: string, overrides = source.overrides) =>
    generateTokens({ ...source, seeds: { ...source.seeds, density }, overrides }).semantic.find((t) => t.path === path)?.light;

  it("tightens component padding one step at compact density", () => {
    for (const [path, regular, compact] of [
      ["component.table-cell.padding", "spacing.md", "spacing.sm"],
      ["component.button.padding-x-md", "spacing.md", "spacing.sm"],
      ["component.dropdown-menu-item.padding-x", "spacing.sm", "spacing.xs"],
    ]) {
      expect(value("regular", path), path).toBe(value("regular", regular));
      expect(value("compact", path), path).toBe(value("compact", compact));
    }
  });

  it("leaves layout spacing alone and lets an override win", () => {
    expect(value("compact", "spacing.md")).toBe(value("regular", "spacing.md"));
    expect(value("compact", "layout.gutter")).toBe(value("regular", "layout.gutter"));
    expect(value("compact", "component.table-cell.padding", { ...source.overrides, "component.table-cell.padding": "20px" })).toBe("20px");
  });
});

describe("interaction and typography roles", () => {
  it("inherits project primitives, with explicit roles taking precedence in compact mode", () => {
    const source = readTokenSource(templateDir);
    source.seeds.density = "compact";
    const css = renderTokensCss(generateTokens({
      ...source,
      overrides: { ...source.overrides, "shadow.md": "0 2px 8px #0004", "shadow.drag": "none", "text.body-md": "18px" },
    }));
    expect(css).toContain("--shadow-menu: 0 2px 8px #0004;");
    expect(css).toContain("--shadow-drag: none;");
    expect(css).toContain("--text-entry: 1.125rem;");
    expect(css).toContain("--spacing-touch: 2.75rem;");
    expect(css).toContain("--spacing-touch-lg: 3rem;");
    expect(css).toContain("--spacing-icon-xl: 1.5rem;");
    expect(css).toContain("--layer-menu: 10;");
  });
});

describe("reduced motion", () => {
  const set = generateTokens(readTokenSource(templateDir));

  it("emits movement tokens' reduced values under the media query and data-motion", () => {
    const css = renderTokensCss(set);
    expect(css).toContain("--motion-scale-enter: 0.95;");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ :root \{[^}]*--motion-scale-enter: 1;[^}]*--motion-slide: 0;/);
    expect(css).toMatch(/\[data-motion="reduce"\] \{[^}]*--motion-offset-enter: 0px;/);
  });

  it("defines the variants that follow the product's attributes", () => {
    const css = renderTokensCss(set);
    for (const name of ["dark", "not-dark", "motion-reduce", "motion-safe"]) expect(css).toContain(`@custom-variant ${name} {`);
  });

  it("keeps the reduced values ahead of the preview's important tokens", () => {
    expect(previewCss(set)).toMatch(/\[data-motion="reduce"\] \{[^}]*--motion-scale-enter: 1 !important;/);
  });

  it("resolves durations and easings to Tailwind's transition namespaces", () => {
    const byPath = new Map(set.semantic.map((t) => [t.path, t]));
    expect(byPath.get("transition-duration.fast")?.cssVar).toBe("--transition-duration-fast");
    expect(byPath.get("ease.out")?.cssVar).toBe("--ease-out");
    expect(byPath.get("default.transition-duration")?.light).toBe(byPath.get("transition-duration.fast")?.light);
  });
});

describe("type scale", () => {
  it("keeps small text at 12px whatever the ratio, without raising a smaller base", () => {
    const { seeds, definitions } = readTokenSource(templateDir);
    const sizes = (type: { base: number; ratio: number }) => {
      const { primitives } = generateTokens({ seeds: { ...seeds, type }, definitions, overrides: {} });
      return ["n2", "n1", "0", "6"].map((step) => primitives.find((p) => p.path === `font-size.${step}`)?.value);
    };
    expect(sizes({ base: 16, ratio: 1.125 })).toEqual(["13px", "14px", "16px", "32px"]);
    expect(sizes({ base: 16, ratio: 1.333 })).toEqual(["12px", "12px", "16px", "90px"]);
    expect(sizes({ base: 10, ratio: 1.25 })).toEqual(["10px", "10px", "10px", "38px"]);
  });
});

it("scales page spacing with type while keeping the reading measure character-based", () => {
  const source = readTokenSource(templateDir);
  const set = generateTokens({ ...source, overrides: { "spacing.md": "20px" } });
  const css = renderTokensCss(set);
  expect(css).toContain("--layout-group: 1.25rem;");
  expect(css).toContain("--layout-measure: 65ch;");
  expect(css).toContain("--layout-section-gap: 3rem;");
});
