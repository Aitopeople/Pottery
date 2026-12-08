import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { generateTokens } from "../tokens/generate.js";
import { readTokenSource } from "../tokens/source.js";
import { checkCss } from "./css.js";
import { resolveRules } from "./rules.js";
import { buildThemeIndex } from "./theme.js";
import { checkTsx, parserPlugins } from "./tsx.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");
const theme = buildThemeIndex(generateTokens(readTokenSource(systemDir)));
const rules = resolveRules();
const ctx = (file: string) => ({ file, theme, rules, spec: new Map(), localVars: new Set<string>() });

describe("drift: files that do not parse", () => {
  it("parses .ts type assertions instead of reading them as JSX", () => {
    expect(parserPlugins("src/a.ts")).toEqual(["typescript"]);
    expect(parserPlugins("src/a.tsx")).toEqual(["jsx", "typescript"]);
    expect(parserPlugins("src/a.jsx")).toEqual(["jsx"]);
    const out = checkTsx(`const x = <any>foo;\nexport const cls = "p-[13px]";\n`, ctx("src/a.ts"));
    expect(out.findings.map((f) => f.rule)).not.toContain("parse-error");
  });

  it("reports a broken TSX file as an error instead of passing it", () => {
    const out = checkTsx(`export const A = () => <div className="p-[13px]">\n`, ctx("src/broken.tsx"));
    expect(out.findings).toHaveLength(1);
    expect(out.findings[0]).toMatchObject({ rule: "parse-error", severity: "error", file: "src/broken.tsx", line: 1 });
    expect(out.findings[0].column).toBeGreaterThan(1);
  });

  it("reports a broken CSS file with its location", () => {
    const out = checkCss(`.a {\n  color: red;\n`, ctx("src/broken.css"));
    expect(out.findings).toHaveLength(1);
    expect(out.findings[0]).toMatchObject({ rule: "parse-error", severity: "error", file: "src/broken.css", line: 1 });
  });

  it("can be turned off like any other rule", () => {
    const off = resolveRules({ severity: { "parse-error": "off" } });
    const out = checkTsx(`export const A = () => <div>\n`, { ...ctx("src/b.tsx"), rules: off });
    expect(out.findings[0].severity).toBe("off");
  });
});
