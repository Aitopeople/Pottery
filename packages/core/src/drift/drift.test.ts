import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { generateTokens } from "../tokens/generate.js";
import { readTokenSource } from "../tokens/source.js";
import { classifyClass } from "./classes.js";
import { checkCss } from "./css.js";
import { applyIgnores, isSuppressed, parseIgnore } from "./exceptions.js";
import { DEFAULT_TOKEN_REQUIRED, isAllowedValue, resolveRules } from "./rules.js";
import { editDistance, specToken, type SpecRules } from "./suggest.js";
import { buildThemeIndex } from "./theme.js";
import { checkTsx } from "./tsx.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const current = generateTokens(readTokenSource(systemDir));
const changed = generateTokens({ ...readTokenSource(systemDir), overrides: { "spacing.md": "20px" } });
const rules = resolveRules();
const spec: SpecRules = new Map([["TableCell", new Map([["padding", "spacing.md"]])]]);

const ctxFor = (theme = buildThemeIndex(current)) => ({ file: "src/x.tsx", theme, rules, spec, localVars: new Set<string>() });
const allowedBy = (r: typeof rules) => (property: string, value: string) => isAllowedValue(r, property, value);
const verdict = (cls: string, r = rules) => classifyClass(cls, buildThemeIndex(current), r.tokenCategories, new Set(), allowedBy(r))?.rule;

describe("classifyClass", () => {
  it("accepts on-theme utilities", () => {
    for (const cls of ["p-md", "md:px-lg", "bg-surface-subtle", "text-fg", "text-body-sm", "border-line", "border-2", "rounded-md", "rounded-full", "h-control-md", "max-w-(--container-2xl)", "w-full", "font-semibold", "bg-primary/50", "hover:bg-primary-hover", "flex", "grid-cols-2"]) {
      expect(verdict(cls), cls).toBeUndefined();
    }
  });

  it("flags arbitrary values in token categories only", () => {
    expect(verdict("p-[13px]")).toBe("arbitrary-value");
    expect(verdict("bg-[#3b82f6]")).toBe("arbitrary-value");
    expect(verdict("text-[13px]")).toBe("arbitrary-value");
    expect(verdict("w-[37rem]")).toBeUndefined();
    expect(verdict("grid-cols-[200px_1fr]")).toBeUndefined();
  });

  it("accepts an arbitrary value the allow list accepts for a CSS declaration", () => {
    // `rounded-[inherit]` is `border-radius: inherit`: a keyword, not a radius someone made up.
    for (const cls of ["rounded-[inherit]", "rounded-t-[inherit]", "p-[0]", "shadow-[none]", "bg-[transparent]"]) expect(verdict(cls), cls).toBeUndefined();
    expect(verdict("rounded-[7px]")).toBe("arbitrary-value");
    // The list is the team's: without `inherit` on it, the class is reported like any other value.
    expect(verdict("rounded-[inherit]", resolveRules({ css: { allow: ["0"] } }))).toBe("arbitrary-value");
    expect(verdict("rounded-[2px]", resolveRules({ css: { allowByProperty: { "border-radius": ["2px"] } } }))).toBeUndefined();
    const tsx = (code: string) => checkTsx(code, ctxFor()).findings.map((f) => `${f.rule}:${f.text}`);
    expect(tsx(`export const A = () => <div className="absolute inset-0 overflow-hidden rounded-[inherit]" />;`)).toEqual([]);
    expect(tsx(`export const A = () => <div className="rounded-[7px]" />;`)).toEqual(["arbitrary-value:rounded-[7px]"]);
    expect(checkCss(`.a { @apply rounded-[inherit]; }`, { ...ctxFor(), file: "src/x.css" }).findings).toEqual([]);
  });

  it("flags utilities missing from the team theme", () => {
    expect(verdict("bg-blue-500")).toBe("off-theme-class");
    expect(verdict("p-4")).toBe("off-theme-class");
    expect(verdict("text-xs")).toBe("off-theme-class");
  });

  it("flags sizing names that Tailwind resolves to spacing instead of container", () => {
    expect(verdict("w-md")).toBe("off-theme-class");
    expect(verdict("min-w-2xl")).toBe("off-theme-class");
    // max-w has its own scale in tokens.css.
    expect(verdict("max-w-2xl")).toBeUndefined();
  });

  it("flags primitive variables", () => {
    expect(verdict("bg-[var(--palette-primary-50)]")).toBe("primitive-usage");
  });
});

describe("spec rules by property", () => {
  const property = (cls: string) => classifyClass(cls, buildThemeIndex(current), new Set(["spacing", "layout"]), new Set())?.property;
  const sizing: SpecRules = new Map([
    ["Button", new Map([["height", "spacing.control-md"]])],
    ["Avatar", new Map([["size", "spacing.control-md"]])],
    ["Panel", new Map([["max-width", "container.md"], ["min-height", "spacing.3xl"]])],
    ["NativeSelect", new Map([["padding-right", "spacing.xl"], ["padding", "spacing.sm"]])],
  ]);

  it("gives each sizing and side utility the property it sets, through variants and arbitrary values", () => {
    expect(property("h-[13px]")).toBe("height");
    expect(property("md:hover:h-10")).toBe("height");
    expect(property("!min-h-[2rem]")).toBe("min-height");
    expect(property("max-w-[960px]")).toBe("max-width");
    expect(property("lg:w-(--container-md)")).toBeUndefined(); // on-theme variable: no verdict to carry a property
    expect(property("size-[40px]")).toBe("size");
    expect(property("pr-[13px]")).toBe("padding-right");
    expect(property("-mx-[3px]")).toBe("margin-inline");
    expect(property("p-[13px]")).toBe("padding");
  });

  it("matches a rule on the property, its shorthand, or size for width and height", () => {
    expect(specToken(sizing, "Button", "height")).toBe("spacing.control-md");
    expect(specToken(sizing, "Button", "size")).toBe("spacing.control-md");
    expect(specToken(sizing, "Button", "min-height")).toBeUndefined();
    expect(specToken(sizing, "Button", "width")).toBeUndefined();
    expect(specToken(sizing, "Avatar", "width")).toBe("spacing.control-md");
    expect(specToken(sizing, "Avatar", "height")).toBe("spacing.control-md");
    expect(specToken(sizing, "Panel", "max-width")).toBe("container.md");
    expect(specToken(sizing, "Panel", "width")).toBeUndefined();
    expect(specToken(sizing, "Panel", "min-height")).toBe("spacing.3xl");
  });

  it("prefers the exact side rule over the shorthand, whatever the order", () => {
    expect(specToken(sizing, "NativeSelect", "padding-right")).toBe("spacing.xl");
    expect(specToken(sizing, "NativeSelect", "padding-left")).toBe("spacing.sm");
    expect(specToken(sizing, "NativeSelect", "padding")).toBe("spacing.sm");
    const out = checkTsx(`const a = <NativeSelect className="pr-[32px] md:p-[12px]" />;`, { ...ctxFor(), spec: sizing });
    const rec = (text: string) => out.findings.find((f) => f.text === text)!.candidates!.find((c) => c.recommended)?.replacement;
    expect(rec("pr-[32px]")).toBe("pr-xl");
    expect(rec("md:p-[12px]")).toBe("md:p-sm");
  });
});

describe("layout and size candidates", () => {
  const sizeRules = resolveRules({ css: { tokenRequired: { ...DEFAULT_TOKEN_REQUIRED, height: "layout.*", "max-width": "container.*" } } });
  const layoutSpec: SpecRules = new Map([
    ["Container", new Map([["padding", "layout.gutter-narrow"]])],
    ["Button", new Map([["height", "spacing.control-md"]])],
  ]);
  const ctx = (r = rules) => ({ ...ctxFor(), rules: r, spec: layoutSpec });
  const candidates = (code: string, text: string, r = rules) =>
    checkTsx(code, ctx(r)).findings.find((f) => f.text === text)?.candidates?.map((c) => `${c.recommended ? "*" : ""}${c.replacement}`);

  it("offers a layout token for spacing only when the spec names it, as a variable", () => {
    // layout.section-gap is also 48px, but a value match alone is noise next to spacing.2xl.
    expect(candidates(`<div className="p-[48px]" />`, "p-[48px]")).toEqual(["p-2xl"]);
    expect(candidates(`<Container className="lg:px-[16px]" />`, "lg:px-[16px]")).toEqual(["*lg:px-(--layout-gutter-narrow)", "lg:px-md"]);
  });

  it("keeps icon and hit-area dimensions available for sizing without suggesting them for generic spacing", () => {
    expect(candidates(`<div className="gap-[16px]" />`, "gap-[16px]")).toEqual(["gap-md"]);
    expect(candidates(`<div className="p-[44px]" />`, "p-[44px]")).not.toContain("p-touch");
    expect(candidates(`<svg className="size-[16px]" />`, "size-[16px]", sizeRules)).toContain("size-icon-md");
    expect(candidates(`<button className="h-[44px]" />`, "h-[44px]", sizeRules)).toContain("h-touch");
    expect(candidates(`<button className="h-[48px]" />`, "h-[48px]", sizeRules)).toContain("h-touch-lg");
    expect(candidates(`<svg className="size-[24px]" />`, "size-[24px]", sizeRules)).toContain("size-icon-xl");
  });

  it("treats layout.* and container.* in tokenRequired as the size category", () => {
    expect(sizeRules.tokenCategories.has("layout")).toBe(true);
    expect(rules.tokenCategories.has("layout")).toBe(false);
    expect(candidates(`<div className="h-[40px]" />`, "h-[40px]")).toBeUndefined(); // sizes are not required by default
  });

  it("suggests spacing, layout and container tokens for arbitrary sizes", () => {
    expect(candidates(`<Button className="md:h-[36px]" />`, "md:h-[36px]", sizeRules)).toEqual(["*md:h-control-md"]);
    expect(candidates(`<div className="max-w-[1376px]" />`, "max-w-[1376px]", sizeRules)).toEqual(["max-w-(--container-2xl)"]);
    // max-w-2xl and max-w-xs by name are 42rem and 20rem, not spacing.
    expect(candidates(`<div className="max-w-[8px]" />`, "max-w-[8px]", sizeRules)).toEqual(["max-w-(--spacing-xs)"]);
    expect(candidates(`<div className="max-w-[48px]" />`, "max-w-[48px]", sizeRules)).toEqual(["max-w-(--spacing-2xl)", "max-w-(--layout-section-gap)"]);
    expect(candidates(`<div className="max-w-[1000px]" />`, "max-w-[1000px]", sizeRules)).toEqual(["max-w-(--container-lg)"]); // nearest
  });

  it("suggests layout tokens for hard-coded CSS sizes", () => {
    const out = checkCss(".page { height: 24px; max-width: 64rem; }", { ...ctx(sizeRules), file: "src/a.css" });
    const replacements = (prop: string) => out.findings.find((f) => f.property === prop)?.candidates?.map((c) => c.replacement);
    // A replacement takes the place of the finding's text, the whole declaration.
    expect(replacements("height")).toEqual(["height: var(--spacing-lg)", "height: var(--layout-gutter)"]);
    expect(replacements("max-width")).toEqual(["max-width: var(--container-lg)"]);
  });
});

describe("motion classes", () => {
  const out = (cls: string) => checkTsx(`<div className="${cls}" />`, ctxFor()).findings.find((f) => f.text === cls);
  const candidates = (cls: string) => out(cls)?.candidates?.map((c) => c.replacement);

  it("accepts duration and easing tokens and ease-linear, and records the tokens", () => {
    for (const cls of ["duration-instant", "duration-fast", "md:duration-slow", "ease-out", "ease-in-out", "ease-linear", "delay-150", "ease-(--ease-out)"]) {
      expect(verdict(cls), cls).toBeUndefined();
    }
    const tokens = checkTsx(`<div className="duration-fast ease-out" />`, ctxFor()).tokens;
    expect([...tokens].sort()).toEqual(["ease.out", "transition-duration.fast"]);
  });

  it("flags arbitrary durations and offers tokens by milliseconds", () => {
    expect(out("duration-[350ms]")).toMatchObject({ rule: "arbitrary-value", category: "motion", severity: "warn" });
    expect(candidates("duration-[350ms]")).toEqual(["duration-slow"]); // nearest
    expect(candidates("hover:duration-[0.15s]")).toEqual(["hover:duration-fast"]);
    expect(out("hover:duration-[0.15s]")!.candidates![0].reason).toBe("current");
  });

  it("flags Tailwind's bare-number durations as raw values", () => {
    expect(out("duration-300")).toMatchObject({ rule: "arbitrary-value", category: "motion", severity: "warn" });
    expect(candidates("duration-300")).toEqual(["duration-slow"]);
    expect(out("duration-300")!.candidates![0]).toMatchObject({ reason: "current", from: "300ms", to: "300ms" });
    expect(candidates("duration-250")).toEqual(["duration-normal"]); // nearest of 200 and 300, the first listed
    expect(verdict("duration-quick")).toBe("off-theme-class");
  });

  it("matches an easing only by equal cubic-bezier numbers", () => {
    expect(candidates("ease-[cubic-bezier(0.23,1,0.32,1)]")).toEqual(["ease-out"]);
    expect(candidates("ease-[cubic-bezier(0.23,_1,_0.32,_1)]")).toEqual(["ease-out"]);
    expect(out("ease-[cubic-bezier(0.2,0,0,1)]")).toMatchObject({ rule: "arbitrary-value", category: "motion" });
    expect(candidates("ease-[cubic-bezier(0.2,0,0,1)]")).toEqual([]);
  });

  it("leaves motion alone when the team does not require motion tokens", () => {
    const loose = resolveRules({ css: { tokenRequired: { padding: "spacing.*" } } });
    const v = (cls: string) => classifyClass(cls, buildThemeIndex(current), loose.tokenCategories, new Set())?.rule;
    expect(v("duration-300")).toBeUndefined();
    expect(v("duration-[350ms]")).toBeUndefined();
  });

  it("lets a team raise motion to an error", () => {
    const strict = resolveRules({ severityByCategory: { motion: "error" } });
    expect(checkTsx(`<div className="duration-300" />`, { ...ctxFor(), rules: strict }).findings[0].severity).toBe("error");
    const off = resolveRules({ severity: { "arbitrary-value": "off" } });
    expect(checkTsx(`<div className="duration-300" />`, { ...ctxFor(), rules: off }).findings[0].severity).toBe("off");
  });
});

describe("transition-all", () => {
  const cssRules = (css: string) => checkCss(css, { ...ctxFor(), file: "src/a.css" }).findings.filter((f) => f.rule === "transition-all").map((f) => f.text);

  it("flags the class, as a warning without a candidate", () => {
    const out = checkTsx(`<div className="transition-all hover:transition-all transition-colors transition-[opacity,scale] transition" />`, ctxFor()).findings;
    expect(out.map((f) => f.text)).toEqual(["transition-all", "hover:transition-all"]);
    expect(out[0]).toMatchObject({ rule: "transition-all", severity: "warn", candidates: undefined });
    expect(out[0].message).toContain("transition-[opacity,scale]");
  });

  it("flags transition: all, an implicit all, and transition-property: all in CSS", () => {
    expect(cssRules(".a { transition: all 150ms ease; }")).toEqual(["transition: all 150ms ease"]);
    expect(cssRules(".a { transition: opacity 150ms, all 200ms; }")).toHaveLength(1);
    expect(cssRules(".a { transition: 200ms ease-out; }")).toHaveLength(1);
    expect(cssRules(".a { transition-property: all; }")).toEqual(["transition-property: all"]);
    expect(cssRules(".a { transition: opacity 150ms; transition-property: opacity, scale; transition: none; transition: inherit; transition: var(--t); }")).toEqual([]);
    expect(cssRules(".a { @apply transition-all; }")).toEqual(["transition-all"]);
  });

  it("flags a style object's transition: all", () => {
    const out = checkTsx(`<div style={{ transition: "all 150ms", transitionProperty: "opacity" }} />`, ctxFor()).findings;
    expect(out.filter((f) => f.rule === "transition-all").map((f) => f.text)).toEqual([`transition: "all 150ms"`]);
  });
});

describe("hard-coded motion in CSS", () => {
  const hardcoded = (css: string) => checkCss(css, { ...ctxFor(), file: "src/a.css" }).findings.filter((f) => f.rule === "hardcoded");
  const replacements = (css: string) => hardcoded(css)[0]?.candidates?.map((c) => c.replacement);

  it("flags raw durations as motion warnings and swaps only the value", () => {
    expect(hardcoded(".a { transition-duration: 350ms; }")[0]).toMatchObject({ category: "motion", severity: "warn", text: "transition-duration: 350ms" });
    expect(replacements(".a { transition-duration: 350ms; }")).toEqual(["transition-duration: var(--transition-duration-slow)"]);
    expect(replacements(".a { transition: opacity 350ms ease; }")).toEqual(["transition: opacity var(--transition-duration-slow) ease"]);
    expect(replacements(".a { animation-duration: 0.2s; }")).toEqual(["animation-duration: var(--transition-duration-normal)"]);
    // One value repeated across layers is one swap; the delay (a layer's second time) is left alone.
    expect(replacements(".a { transition: opacity 150ms ease 150ms, scale 150ms; }")).toEqual([
      "transition: opacity var(--transition-duration-fast) ease 150ms, scale var(--transition-duration-fast)",
    ]);
  });

  it("matches cubic-bezier easings exactly", () => {
    expect(replacements(".a { transition-timing-function: cubic-bezier(0.23, 1, 0.32, 1); }")).toEqual(["transition-timing-function: var(--ease-out)"]);
    expect(hardcoded(".a { transition-timing-function: cubic-bezier(0.2, 0, 0, 1); }")[0].candidates).toEqual([]);
  });

  it("passes tokens, keywords, zero and delays", () => {
    const css = `.a {
      transition: opacity var(--transition-duration-fast) var(--ease-out);
      transition-timing-function: ease-in-out;
      animation-timing-function: linear;
      transition-duration: 0s;
      transition-delay: 50ms;
      animation: spin 1s linear infinite;
    }`;
    expect(hardcoded(css)).toEqual([]);
    expect([...checkCss(css, { ...ctxFor(), file: "src/a.css" }).tokens].sort()).toEqual(["ease.out", "transition-duration.fast"]);
  });

  it("checks a style object's durations the same way", () => {
    const out = checkTsx(`<div style={{ transition: 'opacity 200ms', transitionDuration: 150 }} />`, ctxFor()).findings;
    expect(out).toHaveLength(1);
    expect(out[0].candidates?.map((c) => c.replacement)).toEqual(["transition: 'opacity var(--transition-duration-normal)'"]);
  });
});

describe("checkTsx", () => {
  it("finds the table cell drift: delete the class TableCell already pads with, or swap in the spec token", () => {
    const code = `import { TableCell } from "@/components/ui/table";
export function Row({ dense }: { dense: boolean }) {
  return <TableCell className={cn("p-[16px]", dense && "gap-xs", className)}>x</TableCell>;
}`;
    const theme = buildThemeIndex(changed, current); // spacing.md was 16px at HEAD, now 20px
    const out = checkTsx(code, ctxFor(theme));
    const finding = out.findings.find((f) => f.text === "p-[16px]")!;
    expect(finding.rule).toBe("arbitrary-value");
    expect(finding.element).toBe("TableCell");
    // TableCell applies spacing.md itself, so the class only fights it: deleting it is the recommendation.
    const rec = finding.candidates!.find((c) => c.recommended)!;
    expect(rec).toMatchObject({ replacement: "", reason: "already-applied", to: "20px" });
    // The token swap is still offered, matched by its previous value (16px at HEAD, now 20px).
    const swap = finding.candidates!.find((c) => c.replacement === "p-md")!;
    expect(swap).toMatchObject({ reason: "previous", to: "20px", recommended: false });
    expect(out.review).toEqual([]);
    expect(out.imports[0].source).toBe("@/components/ui/table");
  });

  it("reports dynamic classes and style values as review candidates", () => {
    const out = checkTsx(`const a = <div className={cn(pad)} style={{ padding: gap }} />;`, ctxFor());
    expect(out.review).toHaveLength(2);
  });

  it("honours pottery-ignore comments with a reason", () => {
    const code = `const a = (
  <div>
    {/* pottery-ignore drift: 차트 라이브러리 요구 크기 */}
    <div className="p-[13px]" />
    {/* pottery-ignore drift */}
    <div className="p-[14px]" />
  </div>
);`;
    const out = checkTsx(code, ctxFor());
    applyIgnores(out.findings, out.ignores);
    const [a, b] = out.findings;
    expect(isSuppressed(a)).toBe(true);
    expect(isSuppressed(b)).toBe(false);
  });
});

describe("checkCss", () => {
  it("flags hardcoded values, fixed-token overrides and primitives", () => {
    const css = `.card { padding: 16px; color: var(--palette-neutral-90); margin: 0 auto; }
:root { --color-surface: white; --color-graphic-1: red; }`;
    const out = checkCss(css, { ...ctxFor(), file: "src/a.css" });
    expect(out.findings.map((f) => f.rule).sort()).toEqual(["fixed-token-override", "hardcoded", "primitive-usage"]);
    const hardcoded = out.findings.find((f) => f.rule === "hardcoded")!;
    expect(hardcoded.text).toBe("padding: 16px");
    expect(hardcoded.candidates![0].replacement).toBe("padding: var(--spacing-md)");
  });
});

describe("review fixes", () => {
  it("places classes on later lines of a template literal correctly", () => {
    const code = "import { Box } from \"@/components/ui/box\";\nexport const A = () => (\n  <Box className={`\n    flex\n    p-[13px]\n  `} />\n);\n";
    const hit = checkTsx(code, ctxFor()).findings.find((f) => f.text === "p-[13px]")!;
    expect([hit.line, hit.column]).toEqual([5, 5]);
  });

  it("checks @apply classes and literals next to var()", () => {
    const css = ".a { @apply p-[13px] flex; }\n.b { padding: var(--spacing-md) 13px; }\n";
    const rules = checkCss(css, { ...ctxFor(), file: "src/x.css" }).findings.map((f) => `${f.rule}:${f.text}`);
    expect(rules).toContain("arbitrary-value:p-[13px]");
    expect(rules.some((r) => r.startsWith("hardcoded:padding"))).toBe(true);
  });

  it("keeps an ignore reason that contains *", () => {
    expect(parseIgnore("// pottery-ignore drift: matches Figma *v2* spec", 3)?.reason).toBe("matches Figma *v2* spec");
    expect(parseIgnore("/* pottery-ignore drift: legacy */", 3)?.reason).toBe("legacy");
  });
});

describe("candidates for variables", () => {
  // A deprecated spacing token that names its replacement, and one that names none.
  const md = current.semantic.find((t) => t.path === "spacing.md")!;
  const withDeprecated = {
    ...current,
    semantic: [
      ...current.semantic,
      { ...md, path: "spacing.old", name: "old", cssVar: "--spacing-old", deprecated: true, replacement: "spacing.md" },
      { ...md, path: "spacing.gone", name: "gone", cssVar: "--spacing-gone", deprecated: true, replacement: undefined },
    ],
  };
  const ctxD = () => ctxFor(buildThemeIndex(withDeprecated));
  const tsx = (code: string, text: string) =>
    checkTsx(code, ctxD()).findings.find((f) => f.text === text)?.candidates?.map((c) => `${c.recommended ? "*" : ""}${c.replacement}`);

  it("offers a deprecated token's declared replacement, and nothing without one", () => {
    expect(tsx(`<div className="p-old" />`, "p-old")).toEqual(["*p-md"]);
    expect(tsx(`<div className="md:!p-old" />`, "md:!p-old")).toEqual(["*md:!p-md"]);
    expect(tsx(`<div className="p-(--spacing-old)" />`, "p-(--spacing-old)")).toEqual(["*p-md"]);
    expect(tsx(`<div className="p-gone" />`, "p-gone")).toBeUndefined();
    const css = checkCss(".a { padding: var(--spacing-old) 0; }", { ...ctxD(), file: "src/a.css" });
    expect(css.findings[0].candidates?.map((c) => c.replacement)).toEqual(["padding: var(--spacing-md) 0"]);
  });

  it("offers near-miss names for an unknown variable, unrecommended, and the spec's token, recommended", () => {
    const typo = tsx(`<div className="p-(--spacing-mdd)" />`, "p-(--spacing-mdd)");
    expect(typo).toContain("p-md");
    expect(typo!.every((c) => !c.startsWith("*"))).toBe(true);
    expect(tsx(`<div className="p-(--gap)" />`, "p-(--gap)")).toBeUndefined();
    expect(tsx(`<TableCell className="p-(--gap)" />`, "p-(--gap)")).toEqual(["*p-md"]);
    // Inside a longer value the variable is swapped in place.
    expect(tsx(`<div className="p-[calc(var(--spacing-mdd)*2)]" />`, "p-[calc(var(--spacing-mdd)*2)]")).toContain("p-[calc(var(--spacing-md)*2)]");
  });

  it("offers semantic tokens on the same primitive without picking one", () => {
    const out = checkCss(".a { color: var(--palette-neutral-90); }", { ...ctxD(), file: "src/a.css" }).findings[0];
    expect(out.rule).toBe("primitive-usage");
    expect(out.candidates?.length).toBeGreaterThan(0);
    // "From" is what the primitive renders today, and tokens using it in light mode come first.
    const primitive = current.primitives.find((p) => p.cssVar === "--palette-neutral-90")!;
    expect(out.candidates![0].from).toBe(primitive.value);
    const firstRef = current.semantic.find((t) => t.path === out.candidates![0].token)!.ref;
    expect(typeof firstRef === "string" ? firstRef : firstRef!.light).toBe("{palette.neutral.90}");
    for (const c of out.candidates!) {
      expect(c.reason).toBe("same-primitive");
      expect(c.recommended).toBe(false);
      const ref = current.semantic.find((t) => t.path === c.token)!.ref;
      expect(JSON.stringify(ref)).toContain("{palette.neutral.90}");
    }
  });

  it("keeps the key and quotes when replacing a style value", () => {
    const out = checkTsx(`<div style={{ padding: '16px', margin: 16 }} />`, ctxD()).findings;
    expect(out.find((f) => f.text === "padding: '16px'")?.candidates?.[0].replacement).toBe("padding: 'var(--spacing-md)'");
    expect(out.find((f) => f.text === "margin: 16")?.candidates?.[0].replacement).toBe('margin: "var(--spacing-md)"');
  });

  it("measures edit distance with an early exit", () => {
    expect(editDistance("--spacing-mdd", "--spacing-md", 2)).toBe(1);
    expect(editDistance("--gap", "--spacing-md", 1)).toBe(2);
  });
});

it("detects a project container shadowed by spacing and scopes inline properties to their subtree", () => {
  const ctx = ctxFor();
  ctx.localVars.add("--container-3xl");
  const { findings } = checkTsx(`<section>
    <div className="w-3xl" style={{ "--local-track": "2rem" } as React.CSSProperties}>
      <span className="h-(--local-track) max-w-(--container-3xl)" />
    </div>
    <span className="h-(--local-track)" />
  </section>`, ctx);
  expect(findings.filter(f => f.rule === "off-theme-class").map(f => f.text)).toEqual(["w-3xl"]);
  expect(findings.filter(f => f.rule === "unknown-token").map(f => f.line)).toEqual([5]);
});

describe("raw colors inside longer values", () => {
  const found = (code: string) => checkTsx(code, ctxFor()).findings.map((f) => `${f.rule}:${f.severity}`);
  const cls = (name: string) => `<div className="${name}" />`;
  // A warning at most: no one token replaces the whole value.
  it.each([
    "shadow-[0_0_20px_rgba(139,92,246,0.5)]",
    "bg-[linear-gradient(90deg,#8b5cf6,#3b82f6)]",
    "bg-[linear-gradient(90deg,red,blue)]",
    "bg-[linear-gradient(90deg,var(--color-primary),#3b82f6)]",
    "[background:linear-gradient(90deg,#8b5cf6,#3b82f6)]",
    "drop-shadow-[0_0_20px_#8b5cf6]",
    "text-[color:#ff0000]",
    "bg-[color:#8b5cf6]",
    "[color:#ff0000]",
    "[background-color:#8b5cf6]",
    "bg-[color-mix(in_oklch,var(--color-primary)_20%,#fff)]",
  ])("warns about %s", (name) => expect(found(cls(name))).toEqual(["arbitrary-value:warn"]));
  it.each([
    `<div style={{ background: "linear-gradient(90deg,#8b5cf6,#3b82f6)" }} />`,
    `<div style={{ filter: "drop-shadow(0 0 8px #8b5cf6)" }} />`,
    "<div style={{ boxShadow: `0 0 ${n}px #8b5cf6` }} />",
  ])("warns about %s", (code) => expect(found(code)).toEqual(["hardcoded:warn"]));
  it("reports a raw color for review without blocking composition", () => expect(found(cls("bg-[#8b5cf6]"))).toEqual(["arbitrary-value:warn"]));
  it.each([
    cls("shadow-[0_0_20px_var(--color-primary)]"),
    cls("bg-[linear-gradient(90deg,var(--color-primary),transparent)]"),
    cls("mask-[linear-gradient(#000,transparent)]"),
    cls("fill-[url(#abc)]"),
    cls("[&_#abc]:hidden"),
    cls("before:content-['#100']"),
    `<div style={{ maskImage: "linear-gradient(#000, transparent)" }} />`,
    `<div style={{ content: "'#100'" }} />`,
    "<div style={{ background: `hsl(${hue} 100% 50%)` }} />",
    `<div style={{ fontFamily: "Red Hat Display" }} />`,
  ])("accepts %s", (code) => expect(found(code)).toEqual([]));

  it("reads a stylesheet the same way, and leaves the category switched off alone", () => {
    const css = `.a { background: linear-gradient(90deg, #8b5cf6, var(--color-surface)); box-shadow: 0 0 8px #8b5cf6; }
.b { box-shadow: 0 0 8px var(--color-primary); mask-image: linear-gradient(#000, transparent); content: "#100"; background: url(#a) }`;
    const run = (r = rules) => checkCss(css, { ...ctxFor(), rules: r, file: "a.css" }).findings.map((f) => `${f.line}:${f.rule}:${f.severity}`);
    expect(run()).toEqual(["1:hardcoded:warn", "1:hardcoded:warn"]);
    expect(run(resolveRules({ css: { tokenRequired: { gap: "spacing.*" } } }))).toEqual([]);
  });
});

it("reports usable widths and literal fallbacks without blocking local designs", () => {
  const sample = '<div className="w-md h-md bg-[var(--promo,#336699)] bg-[var(--missing)] bg-[var(--bad,#ab)]" />';
  const levels = (active = rules) => checkTsx(sample, { ...ctxFor(), rules: active }).findings.map(f => f.severity);
  expect(levels()).toEqual(["warn", "warn", "warn", "error", "error"]);
  expect(levels(resolveRules({ severity: { "off-theme-class": "error", "unknown-token": "error" } })))
    .toEqual(Array(5).fill("error"));
  const css = ".tile { color: var(--promo, #abc); padding: var(--gutter, 12px); width: var(--missing, #abc); color: var(--other, var(--oops)); }";
  expect(checkCss(css, { ...ctxFor(), file: "src/sample.css" }).findings
    .filter(f => f.rule === "unknown-token").map(f => f.severity)).toEqual(["warn", "warn", "error", "error", "error"]);
});

it("resolves local Tailwind variables in their element, descendants and matching variants only", () => {
  const result = checkTsx(`<section>
    <div className="p-(--foo) [--foo:13px]"><i className="gap-(--foo)" /></div>
    <div className={cn("[--local:2rem]", "px-(--local)")}><i className="w-(--local)" /></div>
    <div className="md:[--panel:7rem] md:w-(--panel) w-(--panel)"/>
    <div classNames={{title:"[--title:1rem] p-(--title)",body:"p-(--title)"}}/>
    <div className={active ? "[--state:3px]" : "p-(--state)"} />
    <span className="p-(--foo)" />
  </section>`, ctxFor());
  expect(result.findings.filter(f => f.rule === "unknown-token").map(f => [f.line, f.text])).toEqual([
    [4, "w-(--panel)"], [5, "p-(--title)"], [6, "p-(--state)"], [7, "p-(--foo)"],
  ]);
});
