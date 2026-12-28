import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { fileStamp } from "../cache.js";
import type { RuleId, RuleOverrideReport, Severity, TokenCategory } from "./types.js";

export interface DriftRulesFile {
  extends?: "recommended";
  severity?: Partial<Record<RuleId, Severity>>;
  /**
   * Level for hard-coded and arbitrary values in a token category, in place of the rule's own level
   * (a rule set to "off" stays off). Motion defaults to "warn".
   */
  severityByCategory?: Partial<Record<TokenCategory, Severity>>;
  tailwind?: {
    /** Set false for teams that keep a product's Tailwind theme alongside their tokens. */
    themeReset?: boolean;
    arbitraryValues?: "token-categories" | "all" | "off";
    allowArbitrary?: string[];
    ignoreClasses?: string[];
  };
  css?: {
    tokenRequired?: Record<string, string>;
    allow?: string[];
    allowByProperty?: Record<string, string[]>;
  };
  rawHtml?: string[];
  exceptions?: { requireReason?: boolean; reportUnused?: boolean; countNativeDisables?: boolean };
  baseline?: string;
}

/** A rule's level in one product (`drift.rules` in pottery.config.ts), and why it differs from the design system's. */
export interface RuleOverride {
  severity: Severity;
  reason: string;
}
export type RuleOverrides = Partial<Record<RuleId, RuleOverride>>;

/** Checks `drift.rules` when the config loads: a misspelled rule or a missing reason must not change a level quietly. */
export function parseRuleOverrides(value: unknown): RuleOverrides {
  if (value === undefined) return {};
  const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
  if (!record(value)) throw new Error('drift.rules must be an object such as { "raw-html": { severity: "warn", reason: "…" } }');
  for (const [rule, entry] of Object.entries(value)) {
    if (!Object.hasOwn(RECOMMENDED, rule)) throw new Error(`drift.rules: there is no rule named "${rule}"`);
    if (!record(entry) || !["off", "warn", "error"].includes(entry.severity as string)) throw new Error(`drift.rules["${rule}"].severity must be "off", "warn" or "error"`);
    if (typeof entry.reason !== "string" || !entry.reason.trim()) throw new Error(`drift.rules["${rule}"].reason is required: say why this product changes the level`);
  }
  return value as RuleOverrides;
}

export const RECOMMENDED: Record<RuleId, Severity> = {
  // Valid local styling is reviewable in Drift. Projects can still enforce tokens explicitly.
  hardcoded: "warn",
  "arbitrary-value": "warn",
  "off-theme-class": "error",
  "unknown-token": "error",
  "fixed-token-override": "error",
  "primitive-usage": "warn",
  "deprecated-usage": "warn",
  "experimental-usage": "warn",
  "raw-html": "warn",
  "transition-all": "warn",
  // className on a design-system component restyles it instead of placing it; cn joins, so the result depends on stylesheet order.
  "layout-only-classname": "warn",
  // dark: colours at a call site fork the theme; tokens already switch with light-dark().
  "no-theme-overrides": "warn",
  // [&_svg]: or *: on a design-system component styles internals its props and variants own.
  "no-reach-in-selectors": "warn",
  // A control with no accessible name cannot be used with a screen reader: a release blocker.
  "icon-button-label": "error",
  // A composable component without a part it requires, such as DialogContent without DialogTitle.
  "complete-composition": "warn",
  "grid-span": "warn",
  // A word the design system's voice (copy.json) does not use, or a sentence in the other Korean speech level.
  "copy-terms": "warn",
  // A particle glued to an inserted value: 을/를 and the like depend on the value's last sound.
  "hardcoded-josa": "warn",
  // toLocaleString() without a locale, money or a date put together by hand.
  "locale-free-format": "warn",
  // Signs of a page nobody finished: filler text, emoji as icons, boasts with numbers nobody measured.
  "filler-copy": "warn",
  "emoji-icon": "warn",
  "invented-metric": "warn",
  // A formatted string where a component takes the raw number and formats it itself (Stat value, previous).
  "formatted-number-prop": "warn",
  // Effects, scroll and motion (docs/plans/몰입형 인터랙티브 계획.md §8; contracts in design-system/effects and
  // design-system/recipes). Errors break the page for someone: a bare context outside the budgets,
  // colours that ignore the theme, remote fetches, content hidden until JS runs, taken input, unnamed graphics.
  // Outside engines (three, gsap, lenis …) are the product's choice. A team that wants one engine turns this on.
  "immersive-import": "off",
  "raw-webgl": "warn",
  "effect-color-literal": "warn",
  "effect-remote-asset": "error",
  "scroll-hidden-base": "error",
  "animation-timeline-order": "error",
  "non-passive-scroll-listener": "error",
  "split-without-sr-text": "error",
  "canvas-unlabeled": "error",
  "cursor-hidden": "error",
  "global-side-effect": "error",
  // Warnings cost frames, battery or comfort, or need a person's judgement (an app screen, a budget).
  "effect-hidden-by-opacity": "warn",
  "effect-nesting": "warn",
  "effect-page-budget": "warn",
  "scene-in-app": "warn",
  "scroll-style-read": "warn",
  "motion-config-reduced": "warn",
  "scroll-linked-motion-value": "warn",
  "pointer-effect-ungated": "warn",
  "naive-text-split": "warn",
  "raf-without-cleanup": "warn",
  "modified-component": "off",
  "custom-component": "off",
  // A file that does not parse was not checked; passing it silently would hide every finding in it.
  "parse-error": "error",
};

export const DEFAULT_TOKEN_REQUIRED: Record<string, string> = {
  color: "color.*",
  "background-color": "color.*",
  "border-color": "color.*",
  "padding*": "spacing.*",
  "margin*": "spacing.*",
  gap: "spacing.*",
  "row-gap": "spacing.*",
  "column-gap": "spacing.*",
  "border-radius": "radius.*",
  "font-size": "text.*",
  // The `transition` shorthand is checked for both durations and cubic-bezier easings.
  transition: "transition-duration.*",
  "transition-duration": "transition-duration.*",
  "animation-duration": "transition-duration.*",
  "transition-timing-function": "ease.*",
  "animation-timing-function": "ease.*",
};

/**
 * A raw duration or easing is worth a nudge, not a failed build: motion tokens are new to most
 * design systems, and a value off the scale still renders.
 */
export const DEFAULT_SEVERITY_BY_CATEGORY: Partial<Record<TokenCategory, Severity>> = { motion: "warn" };

export const DEFAULT_ALLOW = ["0", "auto", "inherit", "initial", "unset", "currentColor", "currentcolor", "transparent", "100%", "none"];

/** Split a CSS value on top-level whitespace and commas, or on top-level commas only (a list's layers). */
export function valueParts(value: string, layers = false): string[] {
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

const SPACE_PROPERTY = /^(?:scroll-)?(?:padding|margin)(?:-|$)|^(?:row-|column-)?gap$/;
/** A length that follows the window, the container or the parent: `12vh`, `5%`, `max(1rem, 4vw)`. `0%` follows nothing. */
const PROPORTION = /(?:^|[^\w.])-?(?=[\d.]*[1-9])\d*\.?\d+(?:[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max)|%)/;

/**
 * Space that is a share of something is part of a page's layout, as `w-[40%]` is: no token on the scale says
 * "an eighth of the window". A fixed length (`13px`, `1.3rem`) competes with the scale and still needs a token.
 */
export function isProportionalSpace(property: string, value: string): boolean {
  return SPACE_PROPERTY.test(property) && valueParts(value).every((part) => part === "0" || part === "auto" || PROPORTION.test(part));
}

/**
 * Whether the team accepts `value` as written for `property` (`css.allow`, `css.allowByProperty`): keywords
 * that name no design value (`inherit`, `transparent`, `0`). One answer for a CSS declaration, an inline
 * style and a class with an arbitrary value (`rounded-[inherit]` is `border-radius: inherit`).
 */
export function isAllowedValue(rules: Pick<DriftRules, "allow" | "allowByProperty">, property: string, value: string): boolean {
  return rules.allow.has(value) || (rules.allowByProperty[property]?.includes(value) ?? false) || isProportionalSpace(property, value);
}

export const DEFAULT_RAW_HTML = ["button", "input", "select", "textarea", "dialog"];

export interface DriftRules {
  themeReset?: boolean;
  severity: Record<RuleId, Severity>;
  severityByCategory: Partial<Record<TokenCategory, Severity>>;
  /** Levels the product changed, with the design system's level and the reason. Reports list them. */
  overrides: RuleOverrideReport[];
  explicitLevels?: RuleId[];
  arbitraryValues: "token-categories" | "all" | "off";
  allowArbitrary: Set<string>;
  ignoreClasses: RegExp[];
  tokenRequired: { pattern: RegExp; category: TokenCategory; prop: string }[];
  tokenCategories: Set<TokenCategory>;
  allow: Set<string>;
  allowByProperty: Record<string, string[]>;
  rawHtml: Set<string>;
  exceptions: { requireReason: boolean; reportUnused: boolean };
  baseline: string;
}

function categoryOf(tokenPattern: string): TokenCategory {
  const head = tokenPattern.split(".")[0];
  if (head === "text") return "font-size";
  if (head === "color" || head === "spacing" || head === "radius" || head === "shadow") return head;
  // Sizes and page spacing: `"max-width": "container.*"` or `"height": "layout.*"` require tokens for w-*/h-*/max-w-*.
  if (head === "layout" || head === "container") return "layout";
  if (head === "transition-duration" || head === "ease" || head === "motion") return "motion";
  return "other";
}

const globToRegExp = (glob: string) => new RegExp(`^${glob.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);

export function resolveRules(file: DriftRulesFile = {}): DriftRules {
  const tokenRequiredRaw = file.css?.tokenRequired ?? DEFAULT_TOKEN_REQUIRED;
  const tokenRequired = Object.entries(tokenRequiredRaw).map(([prop, pattern]) => ({
    prop,
    pattern: globToRegExp(prop),
    category: categoryOf(pattern),
  }));
  return {
    themeReset: file.tailwind?.themeReset ?? true,
    severity: { ...RECOMMENDED, ...file.severity },
    severityByCategory: { ...DEFAULT_SEVERITY_BY_CATEGORY, ...file.severityByCategory },
    overrides: [],
    explicitLevels: Object.keys(file.severity ?? {}) as RuleId[],
    arbitraryValues: file.tailwind?.arbitraryValues ?? "token-categories",
    allowArbitrary: new Set(file.tailwind?.allowArbitrary ?? []),
    ignoreClasses: (file.tailwind?.ignoreClasses ?? []).map(globToRegExp),
    tokenRequired,
    tokenCategories:
      file.tailwind?.arbitraryValues === "off"
        ? new Set()
        : file.tailwind?.arbitraryValues === "all"
          ? new Set<TokenCategory>(["color", "spacing", "radius", "font-size", "shadow", "layout", "motion", "other"])
          : new Set(tokenRequired.map((t) => t.category)),
    allow: new Set(file.css?.allow ?? DEFAULT_ALLOW),
    allowByProperty: file.css?.allowByProperty ?? {},
    rawHtml: new Set(file.rawHtml ?? DEFAULT_RAW_HTML),
    exceptions: {
      requireReason: file.exceptions?.requireReason ?? true,
      reportUnused: file.exceptions?.reportUnused ?? true,
    },
    baseline: file.baseline ?? ".pottery/drift-baseline.tsv",
  };
}

// An ES module import is never freed, so importing drift-rules with a fresh `?t=` on every check grew
// the dashboard's heap by a module per request. Import again only when the file changes.
const loadedRules = new Map<string, { stamp: string; rules: DriftRules }>();

export async function loadDriftRules(systemDir: string): Promise<DriftRules> {
  for (const name of ["drift-rules.ts", "drift-rules.mjs", "drift-rules.js"]) {
    const path = join(systemDir, name);
    if (existsSync(path)) {
      const stamp = fileStamp(path);
      const hit = loadedRules.get(path);
      if (hit && hit.stamp === stamp) return hit.rules;
      const mod = (await import(`${pathToFileURL(path).href}?v=${encodeURIComponent(stamp)}`)) as { default: DriftRulesFile };
      const rules = resolveRules(mod.default);
      loadedRules.set(path, { stamp, rules });
      return rules;
    }
  }
  return resolveRules();
}

/** A team or a project may opt into enforcement even at the recommended severity. */
export function hasExplicitLevel(rules: DriftRules, rule: RuleId): boolean {
  return !!rules.explicitLevels?.includes(rule) || rules.overrides.some(o => o.rule === rule);
}

/** The design system's rules with the product's levels on top. The rules passed in are shared between checks and stay as they are. */
export function applyRuleOverrides(rules: DriftRules, changed: RuleOverrides = {}): DriftRules {
  const overrides = (Object.entries(changed) as [RuleId, RuleOverride][]).map(([rule, { severity, reason }]) => ({ rule, from: rules.severity[rule], to: severity, reason: reason.trim() }));
  if (!overrides.length) return rules;
  return { ...rules, overrides, severity: { ...rules.severity, ...Object.fromEntries(overrides.map((o) => [o.rule, o.to])) } };
}

/**
 * The rules on a marketing page. Only colors have to be tokens: sizes, spacing, corners, shadows and timing are the page's
 * own composition. A raw color stays a warning, on its own or inside a shadow, since a page color set as a token follows
 * the scheme and can be checked for contrast. Rules about access, broken code and unknown names keep their level, and a
 * rule whose level the product set itself (`drift.rules`) checks what it checks elsewhere.
 */
export function marketingRules(rules: DriftRules): DriftRules {
  const set = (rule: RuleId) => rules.overrides.some((o) => o.rule === rule);
  return {
    ...rules,
    tokenCategories: set("arbitrary-value") ? rules.tokenCategories : new Set([...rules.tokenCategories].filter((category) => category === "color")),
    tokenRequired: set("hardcoded") ? rules.tokenRequired : rules.tokenRequired.filter((required) => required.category === "color"),
    severityByCategory: { ...rules.severityByCategory, color: rules.severityByCategory.color === "off" ? "off" : "warn" },
  };
}

/** A finding's level: the category's, for a value that bypasses tokens, unless the rule itself is off. */
export function severityOf(rules: DriftRules, rule: RuleId, category?: TokenCategory): Severity {
  const level = rules.severity[rule];
  if (level === "off" || !category || (rule !== "hardcoded" && rule !== "arbitrary-value")) return level;
  // The product named this rule, so its level holds for every category.
  if (rules.overrides.some((o) => o.rule === rule)) return level;
  return rules.severityByCategory[category] ?? level;
}

/**
 * A raw color inside a longer value (a gradient's stop, a shadow's glow) is a warning at most: the value has no one
 * token to swap in, and Pottery started looking for them after teams had already set their level.
 */
export function embeddedSeverity(rules: DriftRules, rule: "hardcoded" | "arbitrary-value"): Severity {
  const level = severityOf(rules, rule, "color");
  return level === "error" ? "warn" : level;
}

/**
 * A class's level. One that makes no CSS (`sm:flex`, `tracking-tight`) is a warning at most as well: Pottery used to
 * pass it, and the screen stays as it is until someone picks a name the theme has.
 */
export function advisorySeverity(rules: DriftRules, rule: RuleId): Severity {
  const level = rules.severity[rule];
  if (hasExplicitLevel(rules, rule)) return level;
  return level === "error" ? "warn" : level;
}

export function verdictSeverity(rules: DriftRules, verdict: { rule?: RuleId; category: TokenCategory; embedded?: boolean; noCss?: boolean; advisory?: boolean }): Severity {
  if (verdict.advisory && verdict.rule) return advisorySeverity(rules, verdict.rule);
  if (verdict.embedded) return embeddedSeverity(rules, "arbitrary-value");
  const level = severityOf(rules, verdict.rule!, verdict.category);
  return verdict.noCss && level === "error" ? "warn" : level;
}

export function requiredCategory(rules: DriftRules, property: string): TokenCategory | undefined {
  return rules.tokenRequired.find((t) => t.pattern.test(property))?.category;
}
