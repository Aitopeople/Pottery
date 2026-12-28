import postcss, { type Declaration, type Root } from "postcss";
import type { CopyRules } from "../copy/copy.js";
import { coreMessages } from "../i18n/index.js";
import { isColor } from "../tokens/color.js";
import { classifyClass, classifyVar, hasLiteralFallback, messageFor, rawColorsIn, referencedVars, swapVar } from "./classes.js";
import { parseIgnore, type IgnoreComment } from "./exceptions.js";
import { checkImmersiveCss, type ImmersiveIndex } from "./immersive.js";
import { advisorySeverity, embeddedSeverity, isAllowedValue, isProportionalSpace, requiredCategory, severityOf, valueParts, verdictSeverity, type DriftRules } from "./rules.js";
import { suggestForVar, suggestTokens, type SpecRules } from "./suggest.js";
import type { ThemeIndex } from "./theme.js";
import type { Finding, RuleId } from "./types.js";
import type { UsageIndex } from "./usage.js";

export interface CheckContext {
  /** Resolve named, immutable class literals from sibling source files in this check. */
  readClass?: import("./bindings.js").ReadClass;
  file: string;
  theme: ThemeIndex;
  rules: DriftRules;
  spec: SpecRules;
  localVars: Set<string>;
  /**
   * The design-system component (registry item name) an import source points at, or undefined for any
   * other module. Defaults to `@/components/ui/<name>`, the alias the design system's sources use.
   */
  componentOf?: (source: string) => string | undefined;
  /** Usage metadata from the design system's registry, such as the class groups a component's className takes. */
  usage?: UsageIndex;
  /** The file is one of the design system's own components (installed or marked with provenance), where tokens are defined. */
  inSystem?: boolean;
  /** The design system's voice (copy.json with the product's overrides), for the copy rules. */
  copy?: CopyRules;
  /** Effect tiers and recipe surfaces from the registry index, for the effects and scene rules. */
  immersive?: ImmersiveIndex;
  effectOrigins?: string[];
  effectBudget?: import("../config.js").EffectBudget;
  /** The file is under one of the project's configured app paths (`drift.appPaths`): an app screen. */
  appScreen?: boolean;
  /** The file is a marketing page (surface.ts). `rules` then hold the marketing levels (`marketingRules`). */
  marketing?: boolean;
  /** Observe custom token colors on all product routes. */
  observeColors?: boolean;
}

export interface CheckOutput {
  findings: Finding[];
  ignores: IgnoreComment[];
  tokens: Set<string>;
}

const LENGTH = /^-?\d*\.?\d+(px|rem|em|%|vh|vw|ch)?$/;
const TIME = /^-?\d*\.?\d+m?s$/i;
const TIMING_FUNCTION = /^(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|(cubic-bezier|steps|linear)\(.*\))$/i;
const CSS_WIDE = new Set(["inherit", "initial", "unset", "revert", "revert-layer"]);

interface Part {
  text: string;
  start: number;
  /** Index of the comma-separated layer the part is in. */
  layer: number;
}

/** Top-level parts of a CSS value with their offsets, so one part can be swapped without touching the rest. */
function partsOf(value: string): Part[] {
  const parts: Part[] = [];
  let depth = 0;
  let layer = 0;
  let start = -1;
  for (let i = 0; i <= value.length; i++) {
    const ch = value[i];
    if (i === value.length || (depth === 0 && (ch === "," || /\s/.test(ch)))) {
      if (start >= 0) parts.push({ text: value.slice(start, i), start, layer });
      start = -1;
      if (ch === ",") layer++;
      continue;
    }
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    if (start < 0) start = i;
  }
  return parts;
}

/**
 * Raw durations and cubic-bezier easings in a motion value. Only the first time in each layer is a
 * duration; a second one is the delay, which has no token.
 */
function motionParts(value: string): Part[] {
  const timed = new Set<number>();
  return partsOf(value).filter((p) => {
    if (/^cubic-bezier\(/i.test(p.text)) return true;
    if (!TIME.test(p.text) || timed.has(p.layer)) return false;
    timed.add(p.layer);
    return Number.parseFloat(p.text) !== 0;
  });
}

export function motionLiterals(value: string): string[] {
  return motionParts(value).map((p) => p.text);
}

/** `value` with each raw motion value equal to `from` replaced by `to`, and nothing else changed. */
export function swapMotion(value: string, from: string, to: string): string {
  let out = value;
  for (const p of motionParts(value).filter((p) => p.text === from).reverse()) out = out.slice(0, p.start) + to + out.slice(p.start + p.text.length);
  return out;
}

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
        // Only a local selector can opt into review. Global resets stay actionable.
        const local = !ctx.inSystem && decl.parent?.type === "rule" &&
          decl.parent.selectors.every(s => /^[.#\[]/.test(s.trim()));
        const messages = coreMessages().drift;
        push(decl, "fixed-token-override", local ? messages.localTokenOverride(prop, token.path) : messages.fixedTokenOverride(prop, token.path),
          local ? { severity: advisorySeverity(ctx.rules, "fixed-token-override") } : {});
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
      push(decl, rule, messageFor(rule, name), {
        ...(candidates.length ? { candidates } : {}),
        ...(rule === "unknown-token" && hasLiteralFallback(decl.value, prop)
          ? { severity: advisorySeverity(ctx.rules, rule) } : {}),
      });
    }

    if (transitionsAll(prop, decl.value)) {
      push(decl, "transition-all", coreMessages().drift.transitionAll(`${prop}: ${decl.value}`), { category: "motion" });
    }

    const category = requiredCategory(ctx.rules, prop);
    if (!category) {
      // A gradient, a shadow or a border shorthand: no token stands for the whole value, but its color has one.
      if (!ctx.rules.tokenCategories.has("color") || isAllowedValue(ctx.rules, prop, decl.value)) return;
      if (rawColorsIn(prop, decl.value).every((c) => isAllowedValue(ctx.rules, prop, c))) return;
      push(decl, "hardcoded", coreMessages().drift.embeddedColor(prop, decl.value), { category: "color", severity: embeddedSeverity(ctx.rules, "hardcoded") });
      return;
    }
    const allowed = new Set([...ctx.rules.allow, ...(ctx.rules.allowByProperty[prop] ?? [])]);
    if (category === "motion") {
      // `transition: opacity 150ms, transform 150ms` repeats one value; it is one swap.
      const raw = [...new Set(motionLiterals(decl.value).filter((part) => !allowed.has(part)))];
      if (raw.length === 0) return;
      const candidates =
        raw.length === 1
          ? suggestTokens({ theme: ctx.theme, category, value: raw[0], property: prop, spec: ctx.spec, format: (t) => `${prop}: ${swapMotion(decl.value, raw[0], `var(${t.cssVar})`)}` })
          : undefined;
      push(decl, "hardcoded", coreMessages().drift.hardcoded(prop, decl.value), { category, candidates });
      return;
    }
    const literal = valueParts(decl.value).filter((part) => {
      if (allowed.has(part) || isProportionalSpace(prop, part)) return false;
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
      const verdict = classifyClass(cls, ctx.theme, ctx.rules.tokenCategories, ctx.localVars, (property, value) => isAllowedValue(ctx.rules, property, value), (property) => requiredCategory(ctx.rules, property));
      if (!verdict) continue;
      if (verdict.token) tokens.add(verdict.token.path);
      if (!verdict.rule) continue;
      findings.push({
        rule: verdict.rule,
        severity: verdictSeverity(ctx.rules, verdict),
        file: ctx.file,
        line: rule.source?.start?.line ?? 0,
        column: rule.source?.start?.column ?? 0,
        message: verdict.message ?? cls,
        text: cls,
        category: verdict.category,
        property: verdict.property || undefined,
      });
    }
  });

  findings.push(...checkImmersiveCss(root, ctx));
  return { findings, ignores, tokens };
}
