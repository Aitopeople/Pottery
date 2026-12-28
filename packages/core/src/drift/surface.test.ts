import { generatedCss } from "../tokens/build.js";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resolveConfig, type PotteryConfig } from "../config.js";
import { withLocale } from "../i18n/index.js";
import { tailwindDefaults } from "../tokens/tailwind.js";
import { actionableReport, CheckSession, loadCheckEnvironment, runCheckWith } from "./engine.js";
import { styleContext } from "./style-context.js";
import { formatReport } from "./format.js";
import { DEFAULT_TOKEN_REQUIRED, resolveRules } from "./rules.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const LAUNCH = "src/pages/launch/page.tsx";
const ORDERS = "src/pages/orders/page.tsx";
const marketing = { marketing: ["src/pages/launch/**"] };
const legacy = { surfaces: marketing, drift: { observation: "legacy" as const } };

function project(files: Record<string, string>, installed: Record<string, string[]> = {}) {
  const root = mkdtempSync(join(tmpdir(), "pottery-surface-"));
  dirs.push(root);
  for (const [file, code] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), code);
  }
  const components = Object.fromEntries(Object.entries(installed).map(([name, paths]) => [name, { version: "0.1.0", implementation: "base-ui", files: Object.fromEntries(paths.map((p) => [p, "x"])) }]));
  writeFileSync(join(root, "pottery.lock"), JSON.stringify({ registry: { source: systemDir, version: "0.1.0" }, components }));
  return root;
}
const configOf = (root: string, extra: Partial<PotteryConfig> = {}) => resolveConfig(root, { system: { source: systemDir }, ...extra, drift: { include: ["src/**/*.{ts,tsx,css}"], ...extra.drift } });
const check = async (root: string, extra?: Partial<PotteryConfig>) => runCheckWith(await loadCheckEnvironment(root, configOf(root, extra)));
/** `rule severity` of each finding in a file, in order. */
const found = (report: Awaited<ReturnType<typeof check>>, file: string) => report.findings.filter((f) => f.file === file).map((f) => `${f.rule} ${f.severity}`);

const page = (jsx: string) => `import { Button } from "@/components/ui/button";\nimport { Card } from "@/components/ui/card";\nexport const Page = () => <>${jsx}</>;\n`;

describe("legacy surface policy", () => {
  it.each([
    ["a size", '<h1 className="text-[9rem]">Sale</h1>', "arbitrary-value warn"],
    ["a size in style", '<h1 style={{ fontSize: "9rem" }}>Sale</h1>', "hardcoded warn"],
    ["spacing", '<section className="py-[13px]" />', "arbitrary-value warn"],
    ["overlap", '<div className="-mt-[1.3rem]" />', "arbitrary-value warn"],
    ["corners", '<div className="rounded-[2rem_0]" />', "arbitrary-value warn"],
    ["timing", '<div className="duration-[900ms]" />', "arbitrary-value warn"],
    ["a component's look", '<Button className="rounded-full!">Go</Button>', "layout-only-classname warn"],
  ])("leave %s to the page, and keep it checked on an app screen", async (_, jsx, onApp) => {
    const report = await check(project({ [LAUNCH]: page(jsx), [ORDERS]: page(jsx) }), legacy);
    expect(found(report, LAUNCH)).toEqual([]);
    expect(found(report, ORDERS)).toEqual([onApp]);
  });

  // Position and proportion are a page's layout, whatever kind of page it is; the scale still owns fixed space.
  it("let any page place things and space them by proportion, and keep fixed lengths on the scale", async () => {
    const layout = [
      '<section className="grid min-h-svh grid-cols-[2fr_1fr] gap-[4vw] py-[12vh] px-[max(1rem,5vw)]" />',
      '<div className="absolute top-[12%] left-[8vw] -mt-[6cqw] mx-[calc(50%-50vw)]" />',
      '<div style={{ paddingBlock: "12vh", marginInline: "calc(50% - 50vw)", gap: "4%", top: "12%" }} />',
    ].join("");
    const css = ".a { padding: 12vh 5%; margin-top: -6vw; }\n";
    const passes = await check(project({ [ORDERS]: page(layout), "src/pages/orders/a.css": css }));
    expect(passes.findings).toEqual([]);
    const fixed = '<div className="py-[13px]" /><div className="gap-[1.3rem]" /><div className="text-[10vw]" /><div className="rounded-[4vw]" /><div style={{ paddingTop: "13px" }} />';
    const kept = await check(project({ [ORDERS]: page(fixed), "src/pages/orders/a.css": ".a { padding: 12vh 13px; }\n" }));
    expect(found(kept, ORDERS)).toEqual(["arbitrary-value warn", "arbitrary-value warn", "arbitrary-value warn", "arbitrary-value warn", "hardcoded warn"]);
    expect(found(kept, "src/pages/orders/a.css")).toEqual(["hardcoded warn"]);
  });

  it("read each part of a space, in a class, a style and CSS alike", async () => {
    const jsx = '<div className="p-[13px_5%]" /><div className="p-[13px_0%]" /><div style={{ padding: "13px 5vw" }} /><div className="p-[0_5%]" />';
    const report = await check(project({ [ORDERS]: page(jsx), "src/pages/orders/a.css": ".a { padding: 13px 5vw; }\n.b { margin: 0 auto 5vh; }\n" }));
    expect(found(report, ORDERS)).toEqual(["arbitrary-value warn", "arbitrary-value warn", "hardcoded warn"]);
    expect(found(report, "src/pages/orders/a.css")).toEqual(["hardcoded warn"]);
  });

  it("keep a position on the scale for a team that asks for it", async () => {
    const root = project({ [ORDERS]: page('<div className="top-[13px]" /><div className="left-[13px]" /><div className="inset-x-[13px]" />') });
    const env = await loadCheckEnvironment(root, configOf(root));
    expect(found(runCheckWith(env), ORDERS)).toEqual([]);
    env.rules = resolveRules({ css: { tokenRequired: { ...DEFAULT_TOKEN_REQUIRED, top: "spacing.*", "inset-*": "spacing.*" } } });
    expect(runCheckWith(env).findings.map((x) => `${x.rule} ${x.text}`)).toEqual(["arbitrary-value top-[13px]", "arbitrary-value inset-x-[13px]"]);
  });

  it("let a layout part take a look from tokens, and not style what is inside it", async () => {
    const jsx = 'import { Stack } from "@/components/ui/stack";\nexport const Page = () => <Stack className="rounded-lg bg-surface-muted p-lg [&_button]:rounded-none"><button type="button">Go</button></Stack>;\n';
    const report = await check(project({ [ORDERS]: jsx }));
    expect(report.findings.filter((x) => x.rule !== "raw-html").map((x) => `${x.rule} ${x.text}`)).toEqual(["no-reach-in-selectors [&_button]:rounded-none"]);
  });

  it("report a raw color as a warning, inside a longer value too", async () => {
    const jsx = '<div className="bg-[#f4d35e]" /><div style={{ color: "#16130f" }} /><div className="shadow-[0_0_20px_#8b5cf6]" />';
    const report = await check(project({ [LAUNCH]: page(jsx) }), legacy);
    expect(found(report, LAUNCH)).toEqual(["arbitrary-value warn", "hardcoded warn", "arbitrary-value warn"]);
  });

  it("point a page color set in style to a page theme, cast or not, and leave computed ones", async () => {
    const jsx = [
      '<main style={{ "--color-surface": "#f4d35e" } as React.CSSProperties} />',
      '<main style={{ "--color-fg": "light-dark(#111, #eee)" }} />',
      '<main style={{ "--color-surface": brand.color, "--color-primary": "var(--color-fg)", "--hue": "#f00" }} />',
    ].join("");
    const report = await withLocale("en", () => check(project({ [LAUNCH]: page(jsx), [ORDERS]: page(jsx) }), legacy));
    expect(found(report, LAUNCH)).toEqual(["hardcoded warn", "hardcoded warn"]);
    expect(report.findings[0].message).toContain("pottery/themes/<name>.json");
    expect(found(report, ORDERS)).toEqual([]);
  });

  it("still find a raw color in a shadow when the design system requires shadow tokens", async () => {
    const root = project({
      [LAUNCH]: page('<div className="shadow-[0_0_20px_#8b5cf6]" /><div style={{ boxShadow: "0 0 20px #8b5cf6" }} /><div className="shadow-[0_0_20px_var(--color-primary)]" />'),
      "src/pages/launch/glow.css": ".glow { box-shadow: 0 0 20px #8b5cf6; }\n",
    });
    const strict = await loadCheckEnvironment(root, configOf(root, legacy));
    strict.rules = resolveRules({ css: { tokenRequired: { ...DEFAULT_TOKEN_REQUIRED, "box-shadow": "shadow.*" } } });
    const report = runCheckWith(strict);
    expect(found(report, LAUNCH)).toEqual(["arbitrary-value warn", "hardcoded warn"]);
    expect(found(report, "src/pages/launch/glow.css")).toEqual(["hardcoded warn"]);
  });

  it("offer a local styling review without prescribing important", async () => {
    const report = await withLocale("en", () => check(project({ [LAUNCH]: page('<Card className="p-0" /><Card className="mt-md hover:p-0!" />') }), legacy));
    expect(report.findings.map((f) => f.message)).toEqual([expect.stringContaining("p-0 changes Card locally")]);
  });

  it("keep the floor: access, hidden content, unknown names and claims", async () => {
    const jsx = [
      '<button><svg /></button>',
      '<div className="scroll-reveal opacity-0">x</div>',
      '<div className="cursor-none" />',
      '<div className="bg-prmary" />',
      '<p className="font-display">x</p>',
      '<Card className="[&_h3]:p-0!" />',
      "<p>10x faster</p>",
    ].join("");
    const root = project({ [LAUNCH]: page(jsx), [ORDERS]: page(jsx) });
    const report = await check(root, legacy);
    expect(found(report, LAUNCH)).toEqual(found(report, ORDERS));
    expect(found(report, LAUNCH)).toEqual(expect.arrayContaining(["icon-button-label error", "scroll-hidden-base error", "cursor-hidden error", "off-theme-class error", "no-reach-in-selectors warn", "invented-metric warn"]));
  });

  // tokens.css clears Tailwind's own scale; the page themes' sheet brings it back for these pages.
  describe("with a page theme", () => {
    const sheets = {
      "src/styles/global.css": '@import "tailwindcss";\n@import "../../pottery/themes.css";\n',
      "pottery/themes.css": `${tailwindDefaults(new Set()).join("\n")}\n[data-page-theme="sale"] { --color-surface: #f4d35e; }\n`,
    };
    const themed = (files: Record<string, string>, installed?: Record<string, string[]>) => project({ ...sheets, ...files }, installed);
    const jsx = '<h1 className="text-7xl font-black tracking-tight sm:py-24"><i className="bg-amber-400 rounded-3xl leading-6 aspect-video" /></h1>';
    const styles = { styles: { global: "src/styles/global.css" }, ...legacy };

    it("take Tailwind's own scale, and an app screen beside them does not", async () => {
      const report = await withLocale("en", () => check(themed({ [LAUNCH]: page(jsx), [ORDERS]: page(jsx) }), styles));
      expect(found(report, LAUNCH)).toEqual([]);
      const onApp = report.findings.filter((f) => f.file === ORDERS);
      expect(onApp.map((f) => `${f.text} ${f.severity}`)).toEqual([
        "text-7xl error", "font-black error", "tracking-tight warn", "sm:py-24 error", "bg-amber-400 error", "rounded-3xl error", "leading-6 warn", "aspect-video warn",
      ]);
      for (const f of onApp) expect(f.message).toContain("outside the legacy path policy");
    });

    it("read a variable of that scale, and still find a misspelled name", async () => {
      const own = '<p className="text-(--color-amber-400) w-3xl" style={{ color: "var(--color-amber-950)" }} />';
      const report = await check(themed({ [LAUNCH]: page(own), [ORDERS]: page(own), "src/pages/orders/a.css": ".a { color: var(--color-amber-400); }\n" }), styles);
      expect(found(report, LAUNCH)).toEqual([]);
      expect(found(report, ORDERS)).toEqual(["unknown-token error"]);
      expect(found(report, "src/pages/orders/a.css")).toEqual(["unknown-token error"]);
      const wrong = '<p className="text-12xl bg-ambr-400 fill-(--color-ambr-400)" />';
      expect(found(await check(themed({ [LAUNCH]: page(wrong) }), styles), LAUNCH)).toEqual(["off-theme-class error", "off-theme-class error", "unknown-token error"]);
    });

    it("leave the product's own names to both, also in a page themes sheet the team wrote", async () => {
      const mine = '<p className="bg-brand text-poster" />';
      const root = themed({ [LAUNCH]: page(mine), [ORDERS]: page(mine), "src/styles/global.css": `${sheets["src/styles/global.css"]}@theme { --color-brand: #123456; }\n`, "pottery/themes.css": "@theme { --text-poster: 4rem; }\n" });
      expect((await check(root, styles)).findings).toEqual([]);
    });

    it("lose it when the product clears it after the import", async () => {
      const root = themed({ [LAUNCH]: page('<p className="bg-amber-400 text-7xl" />'), "src/styles/global.css": `${sheets["src/styles/global.css"]}@theme { --color-*: initial; }\n` });
      expect((await check(root, styles)).findings.map((f) => f.text)).toEqual(["bg-amber-400"]);
    });
  });

  it("check a stylesheet of the page the same way", async () => {
    const css = ".hero { padding: 13px; font-size: 9rem; color: #16130f; }\n";
    const report = await check(project({ "src/pages/launch/hero.css": css, "src/pages/orders/hero.css": css }), legacy);
    expect(found(report, "src/pages/launch/hero.css")).toEqual(["hardcoded warn"]);
    expect(found(report, "src/pages/orders/hero.css")).toEqual(["hardcoded warn", "hardcoded warn", "hardcoded warn"]);
  });

  it("yield to a level the product set itself", async () => {
    const jsx = '<div className="p-[13px]" /><Button className="rounded-full!">Go</Button>';
    const reason = "One look everywhere";
    const rules = { "arbitrary-value": { severity: "error", reason }, "layout-only-classname": { severity: "error", reason } } as const;
    expect(found(await check(project({ [LAUNCH]: page(jsx) }), { surfaces: marketing, drift: { rules } }), LAUNCH)).toEqual(["arbitrary-value error", "layout-only-classname error"]);
  });

});

describe("which files are marketing pages", () => {
  const raw = '<h1 className="text-[9rem]">Sale</h1>';

  it("none without a config, so an existing project's report does not change", async () => {
    const root = project({ [LAUNCH]: page(raw), "src/marketing/landing.tsx": page(raw) });
    const report = await check(root);
    expect(report.summary.warnings).toBe(2);
    expect(report).not.toHaveProperty("marketing");
    expect(formatReport(report, "text")).not.toContain("marketing pages");
  });

  it("never the design system's own components, though a glob covers them", async () => {
    const root = project({ "src/components/ui/button.tsx": page(raw) }, { button: ["src/components/ui/button.tsx"] });
    expect(await check(root, { surfaces: { marketing: ["src/**"] } })).not.toHaveProperty("marketing");
  });

  it("matches route groups and dynamic segments of Next.js", async () => {
    const report = await check(project({ "src/app/(site)/[slug]/page.tsx": page(raw), "src/app/(admin)/page.tsx": page(raw) }), { surfaces: { marketing: ["./src/app/(site)/[slug]/**"] } });
    expect(report.marketing).toEqual(["src/app/(site)/[slug]/page.tsx"]);
  });

  it("lists them in every report people read", async () => {
    const report = await withLocale("en", () => check(project({ [LAUNCH]: page(raw) }), legacy));
    withLocale("en", () => {
      expect(formatReport(report, "text")).toContain("1 file with a marketing path label");
      expect(formatReport(report, "github")).toContain("::notice title=pottery surfaces::1 file with a marketing path label");
    });
    expect(JSON.parse(formatReport(report, "json")).marketing).toEqual([LAUNCH]);
    expect(JSON.parse(formatReport(report, "sarif")).runs[0].properties).toEqual({ marketing: [LAUNCH] });
  });

  it("follows a config change in a long-lived session", async () => {
    const root = project({ [LAUNCH]: page(raw) });
    const session = new CheckSession();
    const run = async (extra?: Partial<PotteryConfig>) => runCheckWith(await session.environment(configOf(root, extra)), undefined, session);
    expect((await run()).summary.warnings).toBe(1);
    expect((await run(legacy)).summary.warnings).toBe(0);
    expect((await run()).summary.warnings).toBe(1);
  });

  it("refuses a file listed as both, a misspelled surface and a value that is not a list", async () => {
    const root = project({ [LAUNCH]: page(raw) });
    await expect(check(root, { surfaces: marketing, drift: { observation: "legacy", appPaths: ["src/pages/**"] } })).rejects.toThrow(/launch\/page\.tsx is under both surfaces\.marketing and drift\.appPaths/);
    await expect(check(root, { surfaces: { marketing: ["./src/pages/launch/**"] }, drift: { observation: "legacy", appPaths: ["./src/pages/**"] } })).rejects.toThrow(/under both/);
    const load = (surfaces: unknown) => () => configOf(root, { surfaces: surfaces as never });
    expect(load({ marketting: ["src/**"] })).toThrow(/no surface named "marketting"/);
    expect(load({ marketing: "src/**" })).toThrow(/surfaces\.marketing/);
    expect(load({ marketing: [" "] })).toThrow(/surfaces\.marketing/);
    expect(load(["src/**"])).toThrow(/must be an object/);
  });
});

it("keeps design suggestions in the dashboard while honoring project policy and real defects", async () => {
  const root = project({ [ORDERS]: page('<Button className="rounded-full px-[19px]">Save</Button><button><svg /></button>') });
  const full = await check(root);
  expect(full.findings.some(f => f.designReview)).toBe(true);
  const report = actionableReport(full);
  expect(report.findings.map(f => f.rule)).toEqual(["icon-button-label"]);
  expect(report.files.flatMap(f => f.findings)).toEqual(report.findings);
  expect(report.summary).toMatchObject({ errors: 1, warnings: 0 });
  const strict = await check(root, { drift: { rules: { "raw-html": { severity: "warn", reason: "audit controls" } } } });
  expect(actionableReport(strict).findings.some(f => f.rule === "raw-html")).toBe(true);
});

it("uses actual ownership for product components and keeps scoped theme changes reviewable", async () => {
  const css = "src/global.css";
  const local = "src/components/ui/Local.tsx";
  const managed = "src/components/ui/Shared.tsx";
  const tile = page('<div className="p-hero text-sea" />');
  const root = project({
    [local]: tile, [managed]: tile,
    [css]: "@theme { --spacing-hero: 24px; --color-sea: #22c8a2; } .banner { --spacing-md: 14px } :root { --spacing-md: 18px }",
  }, { shared: [managed] });
  const styles = { global: css };
  const report = await check(root, { styles });
  expect(found(report, local)).toEqual([]);
  expect(found(report, managed)).toEqual(["off-theme-class error", "off-theme-class error"]);
  const changes = report.findings.filter(f => f.rule === "fixed-token-override");
  expect(changes.map(f => [f.severity, !!f.designReview])).toEqual([["warn", true], ["error", false]]);
  const strict = await check(root, { styles, drift: { rules: { "fixed-token-override": { severity: "error", reason: "shared palette" } } } });
  expect(found(strict, css)).toEqual(["fixed-token-override error", "fixed-token-override error"]);
});

it("leaves text alignment to callers while respecting explicit rules", async () => {
  const root = project({ [ORDERS]: page('<Button className="text-center md:text-end">Save</Button>') });
  const alignment = (report: Awaited<ReturnType<typeof check>>) => report.findings.filter(f => f.rule === "layout-only-classname");
  expect(alignment(await check(root))).toHaveLength(0);
  const strict = await check(root, { drift: { rules: { "layout-only-classname": { severity: "error", reason: "test policy" } } } });
  expect(alignment(strict).map(f => f.severity)).toEqual(["error", "error"]);
});

it("recognizes an exact generated token sheet, never a banner pasted onto edited CSS", async () => {
  const path = "src/styles/tokens.css";
  const root = project({ [path]: "" });
  const env = await loadCheckEnvironment(root, configOf(root));
  const session = new CheckSession();
  const css = generatedCss(env.tokens);
  writeFileSync(join(root, path), css.replaceAll("\n", "\r\n"));
  expect(found(runCheckWith(env, undefined, session), path)).toEqual([]);
  writeFileSync(join(root, path), css + "\n.x { color: var(--color-nonexistent); }");
  expect(found(runCheckWith(env, undefined, session), path)).toContain("unknown-token error");
});

describe("shared observation", () => {
  const files = [LAUNCH, ORDERS, "src/ordinary.tsx"];
  const style = '<h1 className="text-[9rem] py-[13px] rounded-[21px] duration-[900ms] bg-[#f4d35e]">Orbit</h1>';
  const options = { surfaces: marketing, drift: { appPaths: [ORDERS, LAUNCH] } };

  it("collects the same five choices once, even on overlapping paths, without enforcing them", async () => {
    const code = 'import { ScrollScene } from "@/components/ui/recipes/scroll-scene";\n' + page(style + '<ScrollScene />');
    const root = project(Object.fromEntries(files.map(file => [file, code])));
    const report = await check(root, options);
    expect(report.marketing).toEqual([LAUNCH]);
    for (const file of files) expect(found(report, file)).toEqual(Array(5).fill("arbitrary-value warn"));
    expect(actionableReport(report).findings).toEqual([]);
    const strict = await check(root, { ...options, drift: { ...options.drift, rules: {
      "arbitrary-value": { severity: "error", reason: "shared identity" },
      "scene-in-app": { severity: "warn", reason: "check scrolling" },
    } } });
    expect(actionableReport(strict).summary).toMatchObject({ errors: 15, warnings: 2 });
    const team = await loadCheckEnvironment(root, configOf(root, options));
    team.rules = resolveRules({ severity: { "scene-in-app": "warn" } });
    expect(actionableReport(runCheckWith(team)).findings.map(f => f.rule)).toEqual(["scene-in-app", "scene-in-app"]);
    const off = await check(root, { ...options, drift: { ...options.drift, rules: {
      "arbitrary-value": { severity: "off", reason: "independent type" },
    } } });
    expect(off.findings).toEqual([]);
  });

  it("respects installed utilities regardless of route and still detects missing CSS and controls", async () => {
    const jsx = page('<h1 className="text-7xl bg-amber-400 text-12xl" /><button><svg /></button>');
    const report = await check(project({
      [LAUNCH]: jsx, [ORDERS]: jsx,
      "src/styles/global.css": '@import "tailwindcss";\n@import "../../pottery/themes.css";',
      "pottery/themes.css": tailwindDefaults(new Set()).join("\n"),
    }), { ...options, styles: { global: "src/styles/global.css" } });
    for (const file of [LAUNCH, ORDERS]) {
      const errors = report.findings.filter(f => f.file === file && f.severity === "error");
      expect(errors.map(f => f.rule).sort()).toEqual(["icon-button-label", "off-theme-class"]);
      expect(errors.find(f => f.rule === "off-theme-class")?.text).toBe("text-12xl");
    }
    expect(() => configOf(".", { drift: { observation: "unknown" as never } })).toThrow(/observation/);
  });
});

describe("observing creative markup", () => {
  it("accepts registered custom properties from installed CSS and still rejects mistakes", async () => {
    const root = project({
      [ORDERS]: page('<div className="max-w-(--container-3xl) max-w-(--container-3x1)" />'),
      "src/styles/global.css": '@import "pottery-example/tokens.css";',
    });
    const report = await check(root, { styles: { global: "src/styles/global.css" }, system: { source: systemDir, package: "pottery-example" } });
    expect(report.findings.filter(f => f.rule === "unknown-token").map(f => f.text)).toEqual(["max-w-(--container-3x1)"]);
  });
  it("reports literal JSX sheets at their original declaration, once per source", async () => {
    const code = [
      "const css = `.cover{color:#488088;}",
      ".title { font-size: 15px }`;",
      "export const Page = () => <><style>{css}</style><style>{css}</style>",
      "<style>{`.art{gap:19px}`}</style></>;",
      "const example = `.not-mounted { gap: 70px }`;",
    ].join("\n");
    const root = project({ [ORDERS]: code });
    const report = await check(root);
    const rows = report.findings.filter(f => f.rule === "hardcoded");
    expect(rows.map(f => [f.line, f.property])).toEqual([[1, "color"], [2, "font-size"], [4, "gap"]]);
    for (const f of rows) {
      expect(code.split("\n")[f.line - 1].slice(f.column - 1)).toMatch(new RegExp("^" + f.property));
      expect(f.designReview).toBe(true);
    }
    const owner = styleContext(ORDERS, code)(rows[0]);
    expect(owner.unique).toBe(true);
    expect(styleContext(ORDERS, code.replace(".cover", ".title"))(rows[0]).owner).not.toBe(owner.owner);
    expect(styleContext(ORDERS, code.replace(".title", ".cover"))(rows[0]).unique).toBe(false);
    expect(rows.every(f => !f.candidates)).toBe(true);
    expect(actionableReport(report).summary.errors).toBe(0);
    const team = await check(root, { drift: { rules: { hardcoded: { severity: "error", reason: "shared product theme" } } } });
    expect(actionableReport(team).summary.errors).toBe(3);
  });
  it("carries team and interaction checks into stylesheets without guessing unresolved variables", async () => {
    const code = 'const page = <style>{".story{animation-timeline:view();opacity:0} body{cursor:none;color:var(--external)}"}</style>';
    const root = project({ [ORDERS]: code });
    const report = await check(root, { drift: { rules: {
      "cursor-hidden": { severity: "error", reason: "Keep pointer access" },
      "scroll-hidden-base": { severity: "error", reason: "Keep copy readable" },
    } } });
    const issues = actionableReport(report).findings;
    expect(issues.map(f => f.rule).sort()).toEqual(["cursor-hidden", "scroll-hidden-base"]);
    for (const f of issues) {
      expect(f.severity).toBe("error");
      expect(code.slice(f.column - 1)).toMatch(/^(opacity|cursor):/);
    }
  });
  it("keeps stylesheet ignores local and counts only active localized amount suggestions", async () => {
    const code = [
      'const amount = <p>{n.toLocaleString("ko")}원</p>; // pottery-ignore drift locale-free-format: approved',
      '', // An ignore also covers the following line.
      'const overdue = <p>{n.toLocaleString("ko")}원</p>; // pottery-ignore drift locale-free-format until=2001-01-01: expired',
      'const art = <><style>{"/* pottery-ignore drift hardcoded: intentional */ .a{gap:13px}"}</style><style>{".b{gap:17px}"}</style></>;',
    ].join("\n");
    const root = project({ [ORDERS]: code });
    const report = await check(root);
    const gaps = report.findings.filter(f => f.rule === "hardcoded");
    expect(gaps[0].exception?.valid).toBe(true);
    expect(gaps[1].exception).toBeUndefined();
    const cli = actionableReport(report);
    expect(cli.summary).toMatchObject({ warnings: 1, exceptions: 2 });
    expect(cli.findings.filter(f => f.rule === "locale-free-format").map(f => f.exception?.valid)).toEqual([true, false]);
  });
  it("does not execute computed sheets or infer CSS from a shadowed binding", async () => {
    const root = project({ [ORDERS]: 'const css = `.a {gap:13px}`; const C = (css) => <><style>{css}</style><style>{`.b{gap:${n}px}`}</style></>;' });
    const report = await check(root);
    expect(report.findings.filter(f => f.rule === "hardcoded")).toHaveLength(0);
    expect(report.review).toHaveLength(2);
  });
});
