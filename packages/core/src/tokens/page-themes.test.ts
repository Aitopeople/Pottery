import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resolveConfig } from "../config.js";
import { withLocale } from "../i18n/index.js";
import { installComponents, planInstall } from "../registry/install.js";
import { installRecovery, restoreInstall } from "../registry/recovery.js";
import { HandEditedError } from "./build.js";
import { hasPageThemes, PAGE_THEMES_CSS, planPageThemes, readPageThemes } from "./page-themes.js";
import { applyThemePlan, projectThemePlan, readProjectTokens } from "./project.js";
import { readTokenSource } from "./source.js";

const system = resolve(import.meta.dirname, "../../../../design-system");
const dirs: string[] = [];
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });

const GLOBAL = '@import "tailwindcss";\r\n@import "@ptry/design-system/tokens.css";\r\n/* mine */\r\n';
function fixture(themes: Record<string, unknown> = {}, global: string | null = GLOBAL) {
  const root = mkdtempSync(join(tmpdir(), "pottery-page-theme-"));
  dirs.push(root);
  const config = resolveConfig(root, { system: { source: system } });
  const write = (rel: string, text: string) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  };
  if (global !== null) write(config.styles.global, global);
  for (const [name, theme] of Object.entries(themes)) write(`pottery/themes/${name}.json`, typeof theme === "string" ? theme : JSON.stringify({ version: 1, ...(theme as object) }));
  const read = (rel: string) => readFileSync(join(root, rel), "utf8");
  return { root, config, write, read, plan: (force?: boolean) => planPageThemes(config, readTokenSource(system), { force }) };
}
const cssOf = (plan: ReturnType<typeof planPageThemes>) => plan.files.find((f) => f.display === PAGE_THEMES_CSS)!.after;
const sale = { seeds: { color: { primary: "#7a1f5c" } } };

describe("a page theme", () => {
  it("derives the scale from a seed and writes only what differs, on the element that names it", () => {
    const css = cssOf(fixture({ sale }).plan());
    expect(css).toContain('[data-page-theme="sale"] {');
    for (const name of ["", "-hover", "-pressed", "-fg", "-subtle"]) expect(css).toMatch(new RegExp(`--color-primary${name}: `));
    // Before the page's own rules the sheet holds Tailwind's defaults (below).
    expect(css.slice(css.indexOf("@layer base"))).not.toMatch(/--color-surface:|--spacing-|--radius-|:root|@theme/);
  });

  it("adds one import after the product's and leaves the rest of the stylesheet alone", () => {
    const { config, read, plan } = fixture({ sale });
    applyThemePlan(plan().files);
    expect(read(config.styles.global)).toBe('@import "tailwindcss";\r\n@import "@ptry/design-system/tokens.css";\r\n@import "../../pottery/themes.css";\r\n/* mine */\r\n');
    expect(plan().files).toEqual([]);
  });

  it("empties the sheet when the last theme goes", () => {
    const { root, plan, read } = fixture({ sale });
    applyThemePlan(plan().files);
    rmSync(join(root, "pottery/themes/sale.json"));
    applyThemePlan(plan().files);
    expect(read(PAGE_THEMES_CSS)).not.toContain("data-page-theme");
    expect(fixture().plan().files).toEqual([]);
  });

  it("says what to import by hand when the global stylesheet has no import to follow", () => {
    expect(fixture({ sale }, "body { margin: 0; }").plan().manualImport).toBe('@import "../../pottery/themes.css";');
    expect(fixture({ sale }, null).plan().manualImport).toBe('@import "../../pottery/themes.css";');
  });

  it("puts a component's value on the component and a font where text inherits it", () => {
    const css = cssOf(fixture({ sale: { seeds: { font: { sans: "Georgia, serif" } }, overrides: { "component.button.radius": "{radius.max}" } } }).plan());
    expect(css).toContain('[data-page-theme="sale"] [data-slot="button"] { --button-radius: var(--radius-max); }');
    expect(css).toContain("  --font-sans: Georgia, serif;\n  font-family: var(--font-sans);");
  });

  it("gives titles a font and spacing of their own, and can take the product's away", () => {
    const css = cssOf(fixture({ sale: { overrides: { "font.display": '"Hahmlet Variable", serif', "tracking.display": "-0.03em" } } }).plan());
    expect(css).toContain('  --font-display: "Hahmlet Variable", serif;\n  --tracking-display: -0.03em;');
    expect(css).not.toContain("font-family:");
    const { config } = fixture({ sale: { overrides: { "font.display": "inherit" } } });
    const base = readTokenSource(system);
    expect(cssOf(planPageThemes(config, { ...base, overrides: { "font.display": "Georgia" } }))).toContain("--font-display: initial;");
  });

  it("keeps reduced motion when the page moves things further", () => {
    const css = cssOf(fixture({ sale: { overrides: { "motion.offset-reveal": "64px" } } }).plan());
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \[data-page-theme="sale"\] \{ --motion-offset-reveal: 0/);
    expect(css).toContain('[data-motion="reduce"] [data-page-theme="sale"], [data-page-theme="sale"][data-motion="reduce"]');
  });
});

describe("a page theme on top of the product's", () => {
  it("lets a page seed replace a single value the product set on the same scale, and keeps its other values", () => {
    const { config } = fixture({ sale });
    const base = readTokenSource(system);
    const product = { ...base, overrides: { ...base.overrides, "color.primary.hover": "#00ff00", "color.danger.default": "#aa0000", "radius.lg": "20px" } };
    const css = cssOf(planPageThemes(config, product));
    expect(css).toMatch(/--color-primary-hover: (?!#00ff00)/);
    expect(css).not.toMatch(/--color-danger:|--radius-lg:/);
  });

  it("is made again when the product's theme changes", () => {
    const { config, read, write } = fixture({ sale: { overrides: { "radius.lg": "20px" } } });
    config.raw.system = { package: "@ptry/design-system" };
    const source = readProjectTokens(system, config);
    applyThemePlan(projectThemePlan(config, source).files);
    expect(read(PAGE_THEMES_CSS)).toContain("--radius-lg: 1.25rem;");
    expect(read(config.styles.global).match(/@import/g)).toHaveLength(4);
    // The product now has the same corner: the page has nothing left to change.
    applyThemePlan(projectThemePlan(config, { ...source, overrides: { ...source.overrides, "radius.lg": "20px" } }).files);
    expect(read(PAGE_THEMES_CSS)).not.toContain("--radius-lg");
    write("pottery/themes/sale.json", JSON.stringify({ version: 1, overrides: {} }));
    expect(projectThemePlan(config, { ...source, overrides: { ...source.overrides, "radius.lg": "20px" } }).files).toEqual([]);
  });
});

describe("contrast", () => {
  const pale = { overrides: { "color.primary.default": { light: "#ffd6e7", dark: "#ffd6e7" }, "color.on-primary": "#ffffff" } };

  it("fails for text and controls, naming the theme", () => {
    const { contrastFailures } = fixture({ pale }).plan();
    expect(contrastFailures).toContainEqual(expect.objectContaining({ theme: "pale", foreground: "color.on-primary", background: "color.primary.default", pass: false }));
  });

  it("names the step of the same scale that would pass, and that step does", () => {
    const tinted = { ...sale, overrides: { "color.surface.default": { light: "#ffeec2", dark: "#1d1706" } } };
    const { contrastFailures } = fixture({ tinted }).plan();
    expect(contrastFailures).toHaveLength(1);
    const { foreground, mode, suggestion } = contrastFailures[0];
    expect([foreground, mode]).toEqual(["color.primary.default", "light"]);
    expect(suggestion).toMatch(/^\{palette\.primary\.\d+\}$/);
    const dark = "{palette.primary.40}";
    const fixed = { ...tinted, overrides: { ...tinted.overrides, [foreground]: { light: suggestion, dark } } };
    expect(fixture({ fixed }).plan().contrastFailures.filter((c) => c.mode === "light")).toEqual([]);
  });

  it("counts only the scheme the page holds", () => {
    const theme = { overrides: { "color.fg.default": { light: "#111111", dark: "#222222" } } };
    expect(fixture({ theme }).plan().contrastFailures.map((c) => c.mode)).toContain("dark");
    expect(fixture({ theme: { ...theme, scheme: "light" } }).plan().contrastFailures).toEqual([]);
  });

  it("only mentions graphic colors, which a picture may use freely", () => {
    const plan = fixture({ theme: { overrides: { "color.graphic.1": "#fefefe" }, scheme: "light" } }).plan();
    expect(plan.contrastFailures).toEqual([]);
    expect(plan.graphicContrast.length).toBeGreaterThan(0);
  });

  it("does not blame the page for a pair the product already misses", () => {
    const { config } = fixture({ sale: { overrides: { "radius.lg": "20px" } } });
    const base = readTokenSource(system);
    expect(planPageThemes(config, { ...base, overrides: { "color.fg.subtle": "#eeeeee" } }).contrastFailures).toEqual([]);
  });
});

describe("a mistake in the file", () => {
  it.each([
    ["an unknown token", { overrides: { "color.primry.default": "#000000" } }, /no token named color\.primry\.default/],
    ["an unknown seed", { seeds: { color: { brand: "#000000" } } }, /no seed named color\.brand/],
    ["a value of the whole site", { overrides: { "container.md": "800px" } }, /cannot change on one page/],
    ["light-dark() in one string", { overrides: { "color.surface.default": "light-dark(#fff, #000)" } }, /is not a color\. For two schemes/],
    ["CSS that would leave the rule", { overrides: { "radius.lg": "4px; } body { display: none" } }, /is a value, or/],
    ["two values for one step of a scale", { overrides: { "palette.primary.60": { light: "#111111", dark: "#222222" } } }, /is one value for both schemes/],
    ["a reference to nothing", { overrides: { "color.primary.default": "{palette.brand.60}" } }, /no token named palette\.brand\.60/],
    ["a seed of another kind", { seeds: { shape: { radius: "pill" } } }, /shape\.radius cannot be "pill"/],
    ["an unknown field", { colors: {} }, /"colors" is not a field/],
    ["another scheme", { scheme: "dim" }, /scheme is "light" or "dark"/],
  ])("stops at %s and names the file", (_, theme, message) => {
    withLocale("en", () => {
      const run = () => fixture({ sale: theme }).plan();
      expect(run).toThrow(message);
      expect(run).toThrow(/^pottery\/themes\/sale\.json: /);
    });
  });

  it("stops at a name that is not a plain word, a missing version and a sheet edited by hand", () => {
    withLocale("en", () => {
      expect(() => fixture({ "Summer Sale": {} }).plan()).toThrow(/lowercase words/);
      expect(() => fixture({ sale: "{}" }).plan()).toThrow(/"version": 1/);
      const { plan, read, write } = fixture({ sale });
      applyThemePlan(plan().files);
      write(PAGE_THEMES_CSS, read(PAGE_THEMES_CSS) + "\n.x {}");
      expect(() => plan()).toThrow(HandEditedError);
      expect(() => plan()).toThrow(/themes\.css was edited or written by hand/);
      expect(plan(true).files.map((f) => f.display)).toEqual([PAGE_THEMES_CSS]);
    });
  });
});

describe("files that are not the build's", () => {
  it("adds Tailwind's defaults where neither the tokens nor the product's stylesheets name a value", () => {
    const { config, write, plan } = fixture({ sale }, '@import "tailwindcss";\n@import "./own.css";\n@theme { --text-lg: 1.1rem; --color-red-*: initial; }\n');
    write(`${dirname(config.styles.global)}/own.css`, "@theme { --color-amber-400: #fc0; @keyframes bounce { to { top: 0; } } }\n");
    const css = cssOf(plan());
    for (const kept of ["--text-7xl: 4.5rem;", "--spacing: 0.25rem;", "--color-amber-500:", "--breakpoint-sm: 40rem;"]) expect(css).toContain(kept);
    // The product's, the tokens', and what a product's own size or keyframes would be mixed with.
    for (const left of ["--color-amber-400:", "--text-lg", "bounce", "--shadow-md:", "--breakpoint-md:", "--default-"]) expect(css).not.toContain(left);
    // The sheet's own names are not taken for the product's when it is made again.
    applyThemePlan(plan().files);
    expect(plan().files).toEqual([]);
  });

  it("never replaces a pottery/themes.css the team wrote, or one whose first line is gone", () => {
    withLocale("en", () => {
      const mine = fixture();
      mine.write(PAGE_THEMES_CSS, ".mine { color: red; }\n");
      expect(hasPageThemes(mine.root)).toBe(false);
      expect(mine.plan().files).toEqual([]);
      mine.write("pottery/themes/sale.json", JSON.stringify({ version: 1, ...sale }));
      expect(() => mine.plan()).toThrow(HandEditedError);

      const { plan, read, write } = fixture({ sale });
      applyThemePlan(plan().files);
      write(PAGE_THEMES_CSS, read(PAGE_THEMES_CSS).split("\n").slice(1).join("\n") + ".x {}\n");
      expect(() => plan()).toThrow(HandEditedError);
    });
  });

  it("takes a checkout with other line endings as current", () => {
    const { plan, read, write } = fixture({ sale });
    applyThemePlan(plan().files);
    write(PAGE_THEMES_CSS, read(PAGE_THEMES_CSS).replace(/\n/g, "\r\n"));
    expect(plan().files).toEqual([]);
  });

  it("asks for the import when the stylesheet is outside the project", () => {
    const { root } = fixture({ sale });
    const config = resolveConfig(root, { system: { source: system }, styles: { global: "../shared/global.css" } });
    const plan = planPageThemes(config, readTokenSource(system));
    expect(plan.files.map((f) => f.display)).toEqual([PAGE_THEMES_CSS]);
    expect(plan.manualImport).toMatch(/^@import ".+pottery\/themes\.css";$/);
  });

  it("reports a page the product's new theme would make hard to read", () => {
    const { config } = fixture({ sale: { scheme: "light", overrides: { "color.surface.default": "#fff3d6" } } });
    config.raw.system = { package: "@ptry/design-system" };
    const source = readProjectTokens(system, config);
    const deep = { ...source, overrides: { ...source.overrides, "color.primary.default": "#1b3a8a" } };
    expect(projectThemePlan(config, deep).pageContrastFailures.map((c) => c.foreground)).not.toContain("color.primary.default");
    expect(projectThemePlan(config, source).pageContrastFailures).toContainEqual(expect.objectContaining({ theme: "sale", foreground: "color.primary.default" }));
  });
});

describe("installing a component with a project theme", () => {
  function themed(global: string | null = GLOBAL) {
    const f = fixture({}, global);
    const name = "sale-card";
    f.config.components.registry = join(f.root, "registry");
    f.write("registry/index.json", JSON.stringify({ version: "1", items: [{ name, implementations: { "base-ui": "experimental" } }] }));
    f.write("registry/v1/base-ui/sale-card.json", JSON.stringify({
      name, type: "registry:ui", dependencies: [], registryDependencies: [], meta: { pottery: { maturity: "experimental" } },
      files: [
        { target: "sale-card.tsx", type: "registry:ui", content: "export const SaleCard = () => <article />;" },
        { target: "sale-card.json", type: "registry:theme", content: JSON.stringify({ version: 1, ...sale }) },
      ],
    }));
    return f;
  }
  it("previews the sheet and the import without writing them", () => {
    const { root, config } = themed();
    expect(planInstall(config, ["sale-card"]).result.generated).toEqual([PAGE_THEMES_CSS, config.styles.global]);
    expect(existsSync(join(root, "pottery"))).toBe(false);
  }, 20_000);

  it("writes the theme, its sheet and the import, and undoes them together", () => {
    const { root, config, read } = themed();
    const result = installComponents(config, ["sale-card"]);
    expect(result.installed.find((i) => i.name === "sale-card")!.files).toContain("pottery/themes/sale-card.json");
    expect(readPageThemes(root).map((t) => t.name)).toEqual(["sale-card"]);
    expect(read(PAGE_THEMES_CSS)).toContain('[data-page-theme="sale-card"]');
    expect(read(config.styles.global)).toContain('@import "../../pottery/themes.css";');
    expect(installComponents(config, ["sale-card"]).generated).toBeUndefined();

    const recovery = installRecovery(root)!;
    restoreInstall(root, recovery.id);
    expect(existsSync(join(root, PAGE_THEMES_CSS))).toBe(false);
    expect(read(config.styles.global)).toBe(GLOBAL);
  }, 20_000);

  it("keeps a theme the team changed and still installs without a stylesheet to import it", () => {
    const { config, read, write } = themed(null);
    expect(installComponents(config, ["sale-card"]).manualImport).toBe('@import "../../pottery/themes.css";');
    const mine = JSON.stringify({ version: 1, scheme: "light", seeds: { color: { primary: "#0b5d63" } } });
    write("pottery/themes/sale-card.json", mine);
    installComponents(config, ["sale-card"]);
    expect(read("pottery/themes/sale-card.json")).toBe(mine);
  }, 20_000);
});
