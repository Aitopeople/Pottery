import postcss, { type Declaration, type Root } from "postcss";
import { coreMessages } from "../i18n/index.js";
import { isColor } from "../tokens/color.js";
import { classifyClass, classifyVar, messageFor, referencedVars, swapVar } from "./classes.js";
import { parseIgnore, type IgnoreComment } from "./exceptions.js";
import { requiredCategory, severityOf, type DriftRules } from "./rules.js";
import { suggestForVar, suggestTokens, type SpecRules } from "./suggest.js";
import type { ThemeIndex } from "./theme.js";
import type { Finding, RuleId } from "./types.js";

export interface CheckContext {
  file: string;
  theme: ThemeIndex;
  rules: DriftRules;
  spec: SpecRules;
  localVars: Set<string>;
}

export interface CheckOutput {
  findings: Finding[];
  ignores: IgnoreComment[];
  tokens: Set<string>;
}

/** Split a CSS value on top-level whitespace and commas, or on top-level commas only (a list's layers). */
function valueParts(value: string, layers = false): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if ((ch === "," || (!layers && /\s/.test(ch))) && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = "";
    } else current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

const LENGTH = /^-?\d*\.?\d+(px|rem|em|%|vh|vw|ch)?$/;
const TIME = /^-?\d*\.?\d+m?s$/i;
const TIMING_FUNCTION = /^(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|(cubic-bezier|steps|linear)\(.*\))$/i;
const CSS_WIDE = new Set(["inherit", "initial", "unset", "revert", "revert-layer"]);

/**
 * Whether a transition animates every property: `all` named in `transition-property` or in a layer of
 * the shorthand, or a shorthand layer that names no property (`transition: 200ms` means all).
 */
export function transitionsAll(prop: string, value: string): boolean {
  const v = value.toLowerCase();
  if (prop === "transition-property") return valueParts(v).includes("all");
  if (prop !== "transition" || CSS_WIDE.has(v.trim())) return false;
  return valueParts(v, true).some((layer) => {
    const parts = valueParts(layer);
    return parts.includes("all") || parts.every((p) => TIME.test(p) || TIMING_FUNCTION.test(p) || p === "normal" || p === "allow-discrete");
  });
}

/** Custom properties declared in a stylesheet (outside @theme), so references to them are not "unknown". */
export function collectDeclaredVars(css: string, into: Set<string>): void {
  try {
    postcss.parse(css).walkDecls((d) => {
      if (d.prop.startsWith("--")) into.add(d.prop);
    });
  } catch {
    // unparsable files are reported by the check itself
  }
}

function insideTheme(decl: Declaration): boolean {
  for (let p = decl.parent; p; p = p.parent as typeof p) {
    if (p.type === "atrule" && (p as unknown as { name: string }).name === "theme") return true;
  }
  return false;
}

export function checkCss(css: string, ctx: CheckContext): CheckOutput {
  const findings: Finding[] = [];
  const ignores: IgnoreComment[] = [];
  const tokens = new Set<string>();
  let root: Root;
  try {
    root = postcss.parse(css, { from: ctx.file });
  } catch (error) {
    // postcss's CssSyntaxError carries line/column (1-based column) and a `reason` without the location.
    const e = error as { line?: number; column?: number; reason?: string; message?: string };
    findings.push({
      rule: "parse-error",
      severity: ctx.rules.severity["parse-error"],
      file: ctx.file,
      line: e.line ?? 1,
      column: e.column ?? 1,
      message: coreMessages().drift.parseError(e.reason ?? e.message ?? String(error)),
      text: "",
    });
    return { findings, ignores, tokens };
  }
  root.walkComments((c) => {
    const ignore = parseIgnore(c.text, c.source?.end?.line ?? c.source?.start?.line ?? 0);
    if (ignore) ignores.push(ignore);
  });

  const push = (decl: Declaration, rule: RuleId, message: string, extra: Partial<Finding> = {}) =>
    findings.push({
      rule,
      severity: severityOf(ctx.rules, rule, extra.category),
      file: ctx.file,
      line: decl.source?.start?.line ?? 0,
      column: decl.source?.start?.column ?? 0,
      message,
      text: `${decl.prop}: ${decl.value}`,
      property: decl.prop,
      ...extra,
    });

  root.walkDecls((decl) => {
    if (insideTheme(decl)) return;
    const prop = decl.prop;

    if (prop.startsWith("--")) {
      const token = ctx.theme.vars.get(prop);
      if (token && !token.extendable) {
        push(decl, "fixed-token-override", coreMessages().drift.fixedTokenOverride(prop, token.path));
      }
    }

    for (const name of referencedVars(decl.value)) {
      const verdict = classifyVar(ctx.theme, name, ctx.localVars);
      if (verdict.token) tokens.add(verdict.token.path);
      if (!verdict.rule) continue;
      const rule = verdict.rule;
      const candidates =
        rule === "deprecated-usage" || rule === "unknown-token" || rule === "primitive-usage"
          ? suggestForVar({
              theme: ctx.theme,
              rule,
              name,
              token: verdict.token,
              property: prop,
              spec: ctx.spec,
              format: (t) => `${prop}: ${swapVar(decl.value, name, t.cssVar)}`,
            })
          : [];
      push(decl, rule, messageFor(rule, name), candidates.length ? { candidates } : {});
    }

    if (transitionsAll(prop, decl.value)) {
      push(decl, "transition-all", coreMessages().drift.transitionAll(`${prop}: ${decl.value}`), { category: "motion" });
    }

    const category = requiredCategory(ctx.rules, prop);
    if (!category) return;
    const allowed = new Set([...ctx.rules.allow, ...(ctx.rules.allowByProperty[prop] ?? [])]);
    const literal = valueParts(decl.value).filter((part) => {
      if (allowed.has(part)) return false;
      if (category === "color") return isColor(part);
      return LENGTH.test(part) && Number.parseFloat(part) !== 0;
    });
    if (literal.length === 0) return;
    const candidates =
      literal.length === 1
        ? suggestTokens({
            theme: ctx.theme,
            category,
            value: literal[0],
            property: prop,
            spec: ctx.spec,
            // The replacement takes the place of `text` (`padding: 13px`), so it is the whole declaration.
            format: (t) => `${prop}: ${decl.value.replace(literal[0], `var(${t.cssVar})`)}`,
          })
        : undefined;
    push(decl, "hardcoded", coreMessages().drift.hardcoded(prop, decl.value), { category, candidates });
  });

  // @apply carries utility classes; they follow the same rules as classes in TSX.
  root.walkAtRules("apply", (rule) => {
    if (insideTheme(rule as unknown as Declaration)) return;
    for (const cls of rule.params.split(/\s+/).filter(Boolean)) {
      if (ctx.rules.allowArbitrary.has(cls) || ctx.rules.ignoreClasses.some((r) => r.test(cls))) continue;
      const verdict = classifyClass(cls, ctx.theme, ctx.rules.tokenCategories, ctx.localVars);
      if (!verdict) continue;
      if (verdict.token) tokens.add(verdict.token.path);
      if (!verdict.rule) continue;
      findings.push({
        rule: verdict.rule,
        severity: severityOf(ctx.rules, verdict.rule, verdict.category),
        file: ctx.file,
        line: rule.source?.start?.line ?? 0,
        column: rule.source?.start?.column ?? 0,
        message: verdict.message ?? cls,
        text: cls,
        category: verdict.category,
        property: verdict.property,
      });
    }
  });

  return { findings, ignores, tokens };
}
