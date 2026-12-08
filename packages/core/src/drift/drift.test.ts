import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { generateTokens } from "../tokens/generate.js";
import { readTokenSource } from "../tokens/source.js";
import { classifyClass } from "./classes.js";
import { checkCss } from "./css.js";
import { applyIgnores, isSuppressed, parseIgnore } from "./exceptions.js";
import { resolveRules } from "./rules.js";
import type { SpecRules } from "./suggest.js";
import { buildThemeIndex } from "./theme.js";
import { checkTsx } from "./tsx.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const current = generateTokens(readTokenSource(systemDir));
const changed = generateTokens({ ...readTokenSource(systemDir), overrides: { "spacing.md": "20px" } });
const rules = resolveRules();
const spec: SpecRules = new Map([["TableCell", new Map([["padding", "spacing.md"]])]]);

const ctxFor = (theme = buildThemeIndex(current)) => ({ file: "src/x.tsx", theme, rules, spec, localVars: new Set<string>() });
const verdict = (cls: string) => classifyClass(cls, buildThemeIndex(current), rules.tokenCategories, new Set())?.rule;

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

  it("flags utilities missing from the team theme", () => {
    expect(verdict("bg-blue-500")).toBe("off-theme-class");
    expect(verdict("p-4")).toBe("off-theme-class");
    expect(verdict("text-xs")).toBe("off-theme-class");
  });

  it("flags sizing names that Tailwind resolves to spacing instead of container", () => {
    expect(verdict("max-w-2xl")).toBe("off-theme-class");
    expect(verdict("w-md")).toBe("off-theme-class");
  });

  it("flags primitive variables", () => {
    expect(verdict("bg-[var(--palette-primary-50)]")).toBe("primitive-usage");
  });
});

describe("checkTsx", () => {
  it("finds the order-table drift and recommends the spec token by its previous value", () => {
    const code = `import { TableCell } from "@/components/ui/table";
export function Row({ dense }: { dense: boolean }) {
  return <TableCell className={cn("p-[16px]", dense && "gap-xs", className)}>x</TableCell>;
}`;
    const theme = buildThemeIndex(changed, current); // spacing.md was 16px at HEAD, now 20px
    const out = checkTsx(code, ctxFor(theme));
    const finding = out.findings.find((f) => f.text === "p-[16px]")!;
    expect(finding.rule).toBe("arbitrary-value");
    expect(finding.element).toBe("TableCell");
    const rec = finding.candidates!.find((c) => c.recommended)!;
    expect(rec.replacement).toBe("p-md");
    expect(rec.reason).toBe("previous");
    expect(rec.to).toBe("20px");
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
    expect(hardcoded.candidates![0].replacement).toBe("var(--spacing-md)");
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
