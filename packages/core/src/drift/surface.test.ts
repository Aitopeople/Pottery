import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { resolveConfig, type PotteryConfig } from "../config.js";
import { withLocale } from "../i18n/index.js";
import { withProvenance } from "../registry/provenance.js";
import { CheckSession, loadCheckEnvironment, runCheckWith } from "./engine.js";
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

function project(files: Record<string, string>, installed: Record<string, string[]> = {}) {
  const root = mkdtempSync(join(tmpdir(), "pottery-surface-"));
  dirs.push(root);
  for (const [file, code] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), code);
  }
  const components = Object.fromEntries(Object.entries(installed).map(([name, paths]) => [name, { version: "0.1.0", implementation: "base-ui", kind: "template", files: Object.fromEntries(paths.map((p) => [p, "x"])) }]));
  writeFileSync(join(root, "pottery.lock"), JSON.stringify({ registry: { source: systemDir, version: "0.1.0" }, components }));
  return root;
}
const configOf = (root: string, extra: Partial<PotteryConfig> = {}) => resolveConfig(root, { system: { source: systemDir }, ...extra, drift: { include: ["src/**/*.{ts,tsx,css}"], ...extra.drift } });
const check = async (root: string, extra?: Partial<PotteryConfig>) => runCheckWith(await loadCheckEnvironment(root, configOf(root, extra)));
/** `rule severity` of each finding in a file, in order. */
const found = (report: Awaited<ReturnType<typeof check>>, file: string) => report.findings.filter((f) => f.file === file).map((f) => `${f.rule} ${f.severity}`);

const page = (jsx: string) => `import { Button } from "@/components/ui/button";\nimport { Card } from "@/components/ui/card";\nexport const Page = () => <>${jsx}</>;\n`;

describe("marketing pages", () => {
  it.each([
    ["a size", '<h1 className="text-[9rem]">Sale</h1>', "arbitrary-value error"],
    ["a size in style", '<h1 style={{ fontSize: "9rem" }}>Sale</h1>', "hardcoded error"],
    ["spacing", '<section className="py-[12vh]" />', "arbitrary-value error"],
    ["overlap", '<div className="-mt-[6vw]" />', "arbitrary-value error"],
    ["corners", '<div className="rounded-[2rem_0]" />', "arbitrary-value error"],
    ["timing", '<div className="duration-[900ms]" />', "arbitrary-value warn"],
    ["a component's look", '<Button className="rounded-full!">Go</Button>', "layout-only-classname warn"],
  ])("leave %s to the page, and keep it checked on an app screen", async (_, jsx, onApp) => {
    const report = await check(project({ [LAUNCH]: page(jsx), [ORDERS]: page(jsx) }), { surfaces: marketing });
    expect(found(report, LAUNCH)).toEqual([]);
    expect(found(report, ORDERS)).toEqual([onApp]);
  });

  it("report a raw color as a warning, inside a longer value too", async () => {
    const jsx = '<div className="bg-[#f4d35e]" /><div style={{ color: "#16130f" }} /><div className="shadow-[0_0_20px_#8b5cf6]" />';
    const report = await check(project({ [LAUNCH]: page(jsx) }), { surfaces: marketing });
    expect(found(report, LAUNCH)).toEqual(["arbitrary-value warn", "hardcoded warn", "arbitrary-value warn"]);
  });

  it("point a page color set in style to a page theme, cast or not, and leave computed ones", async () => {
    const jsx = [
      '<main style={{ "--color-surface": "#f4d35e" } as React.CSSProperties} />',
      '<main style={{ "--color-fg": "light-dark(#111, #eee)" }} />',
      '<main style={{ "--color-surface": brand.color, "--color-primary": "var(--color-fg)", "--hue": "#f00" }} />',
    ].join("");
    const report = await withLocale("en", () => check(project({ [LAUNCH]: page(jsx), [ORDERS]: page(jsx) }), { surfaces: marketing }));
    expect(found(report, LAUNCH)).toEqual(["hardcoded warn", "hardcoded warn"]);
    expect(report.findings[0].message).toContain("pottery/themes/<name>.json");
    expect(found(report, ORDERS)).toEqual([]);
  });

  it("still find a raw color in a shadow when the design system requires shadow tokens", async () => {
    const root = project({
      [LAUNCH]: page('<div className="shadow-[0_0_20px_#8b5cf6]" /><div style={{ boxShadow: "0 0 20px #8b5cf6" }} /><div className="shadow-[0_0_20px_var(--color-primary)]" />'),
      "src/pages/launch/glow.css": ".glow { box-shadow: 0 0 20px #8b5cf6; }\n",
    });
    const strict = await loadCheckEnvironment(root, configOf(root, { surfaces: marketing }));
    strict.rules = resolveRules({ css: { tokenRequired: { ...DEFAULT_TOKEN_REQUIRED, "box-shadow": "shadow.*" } } });
    const report = runCheckWith(strict);
    expect(found(report, LAUNCH)).toEqual(["arbitrary-value warn", "hardcoded warn"]);
    expect(found(report, "src/pages/launch/glow.css")).toEqual(["hardcoded warn"]);
  });

  it("say that a look without ! may change nothing", async () => {
    const report = await withLocale("en", () => check(project({ [LAUNCH]: page('<Card className="p-0" /><Card className="mt-md hover:p-0!" />') }), { surfaces: marketing }));
    expect(report.findings.map((f) => f.message)).toEqual([expect.stringContaining("Write p-0! so this page's look applies")]);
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
    const report = await check(root, { surfaces: marketing });
    expect(found(report, LAUNCH)).toEqual(found(report, ORDERS));
    expect(found(report, LAUNCH)).toEqual(expect.arrayContaining(["icon-button-label error", "scroll-hidden-base error", "cursor-hidden error", "off-theme-class error", "no-reach-in-selectors warn", "invented-metric warn"]));
  });

  it("check a stylesheet of the page the same way", async () => {
    const css = ".hero { padding: 12vh; font-size: 9rem; color: #16130f; }\n";
    const report = await check(project({ "src/pages/launch/hero.css": css, "src/pages/orders/hero.css": css }), { surfaces: marketing });
    expect(found(report, "src/pages/launch/hero.css")).toEqual(["hardcoded warn"]);
    expect(found(report, "src/pages/orders/hero.css")).toEqual(["hardcoded error", "hardcoded error", "hardcoded error"]);
  });

  it("yield to a level the product set itself", async () => {
    const jsx = '<div className="p-[13px]" /><Button className="rounded-full!">Go</Button>';
    const reason = "One look everywhere";
    const rules = { "arbitrary-value": { severity: "error", reason }, "layout-only-classname": { severity: "error", reason } } as const;
    expect(found(await check(project({ [LAUNCH]: page(jsx) }), { surfaces: marketing, drift: { rules } }), LAUNCH)).toEqual(["arbitrary-value error", "layout-only-classname error"]);
  });

  it("may hold a scroll scene whatever template the file came from", async () => {
    const scene = 'import { ScrollScene } from "@/components/ui/recipes/scroll-scene";\nexport const Page = () => <ScrollScene id="a" length="200vh" />;\n';
    const file = "src/pages/list-page.tsx";
    const { content } = withProvenance(scene, { name: "list-page", version: "0.7.4", implementation: "base-ui" });
    const root = project({ [file]: content }, { "list-page": [file] });
    expect(found(await check(root), file)).toEqual(["scene-in-app warn"]);
    expect(found(await check(root, { surfaces: { marketing: [file] } }), file)).toEqual([]);
  });
});

describe("which files are marketing pages", () => {
  const raw = '<h1 className="text-[9rem]">Sale</h1>';

  it("none without a config or a marketing template, so an existing project's report does not change", async () => {
    const root = project({ [LAUNCH]: page(raw), "src/marketing/landing.tsx": page(raw) });
    const report = await check(root);
    expect(report.summary.errors).toBe(2);
    expect(report).not.toHaveProperty("marketing");
    expect(formatReport(report, "text")).not.toContain("marketing pages");
  });

  it("those of an installed marketing template, but not an app template's or a shared part's", async () => {
    const from = (name: string) => withProvenance(page(raw), { name, version: "0.7.4", implementation: "base-ui" }).content;
    const files = { "src/pages/landing-event.tsx": from("landing-event"), "src/pages/list-page.tsx": from("list-page"), "src/pages/shared/parts/LandingFrame.tsx": from("landing-event") };
    const report = await check(project(files, { "landing-event": ["src/pages/landing-event.tsx", "src/pages/shared/parts/LandingFrame.tsx"], "list-page": ["src/pages/list-page.tsx"] }));
    expect(report.marketing).toEqual(["src/pages/landing-event.tsx"]);
    expect(report.summary.errors).toBe(2);
    // The config decides over the template.
    const strict = await check(project(files), { drift: { appPaths: ["src/pages/landing-event.tsx"] } });
    expect(strict).not.toHaveProperty("marketing");
  });

  it("never the design system's own components, though a glob covers them", async () => {
    const root = project({ "src/components/ui/button.tsx": page(raw) });
    expect(await check(root, { surfaces: { marketing: ["src/**"] } })).not.toHaveProperty("marketing");
  });

  it("matches route groups and dynamic segments of Next.js", async () => {
    const report = await check(project({ "src/app/(site)/[slug]/page.tsx": page(raw), "src/app/(admin)/page.tsx": page(raw) }), { surfaces: { marketing: ["./src/app/(site)/[slug]/**"] } });
    expect(report.marketing).toEqual(["src/app/(site)/[slug]/page.tsx"]);
  });

  it("lists them in every report people read", async () => {
    const report = await withLocale("en", () => check(project({ [LAUNCH]: page(raw) }), { surfaces: marketing }));
    withLocale("en", () => {
      expect(formatReport(report, "text")).toContain("1 file checked as marketing pages");
      expect(formatReport(report, "github")).toContain("::notice title=pottery surfaces::1 file checked");
    });
    expect(JSON.parse(formatReport(report, "json")).marketing).toEqual([LAUNCH]);
    expect(JSON.parse(formatReport(report, "sarif")).runs[0].properties).toEqual({ marketing: [LAUNCH] });
  });

  it("follows a config change in a long-lived session", async () => {
    const root = project({ [LAUNCH]: page(raw) });
    const session = new CheckSession();
    const run = async (extra?: Partial<PotteryConfig>) => runCheckWith(await session.environment(configOf(root, extra)), undefined, session);
    expect((await run()).summary.errors).toBe(1);
    expect((await run({ surfaces: marketing })).summary.errors).toBe(0);
    expect((await run()).summary.errors).toBe(1);
  });

  it("refuses a file listed as both, a misspelled surface and a value that is not a list", async () => {
    const root = project({ [LAUNCH]: page(raw) });
    await expect(check(root, { surfaces: marketing, drift: { appPaths: ["src/pages/**"] } })).rejects.toThrow(/launch\/page\.tsx is under both surfaces\.marketing and drift\.appPaths/);
    await expect(check(root, { surfaces: { marketing: ["./src/pages/launch/**"] }, drift: { appPaths: ["./src/pages/**"] } })).rejects.toThrow(/under both/);
    const load = (surfaces: unknown) => () => configOf(root, { surfaces: surfaces as never });
    expect(load({ marketting: ["src/**"] })).toThrow(/no surface named "marketting"/);
    expect(load({ marketing: "src/**" })).toThrow(/surfaces\.marketing/);
    expect(load({ marketing: [" "] })).toThrow(/surfaces\.marketing/);
    expect(load(["src/**"])).toThrow(/must be an object/);
  });
});
