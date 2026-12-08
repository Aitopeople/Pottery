import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { fileStamp } from "../cache.js";
import type { RuleId, Severity, TokenCategory } from "./types.js";

export interface DriftRulesFile {
  extends?: "recommended";
  severity?: Partial<Record<RuleId, Severity>>;
  tailwind?: {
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

export const RECOMMENDED: Record<RuleId, Severity> = {
  hardcoded: "error",
  "arbitrary-value": "error",
  "off-theme-class": "error",
  "unknown-token": "error",
  "fixed-token-override": "error",
  "primitive-usage": "warn",
  "deprecated-usage": "warn",
  "experimental-usage": "warn",
  "raw-html": "warn",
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
};

export const DEFAULT_ALLOW = ["0", "auto", "inherit", "initial", "unset", "currentColor", "currentcolor", "transparent", "100%", "none"];
export const DEFAULT_RAW_HTML = ["button", "input", "select", "textarea", "dialog"];

export interface DriftRules {
  severity: Record<RuleId, Severity>;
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
    severity: { ...RECOMMENDED, ...file.severity },
    arbitraryValues: file.tailwind?.arbitraryValues ?? "token-categories",
    allowArbitrary: new Set(file.tailwind?.allowArbitrary ?? []),
    ignoreClasses: (file.tailwind?.ignoreClasses ?? []).map(globToRegExp),
    tokenRequired,
    tokenCategories:
      file.tailwind?.arbitraryValues === "off"
        ? new Set()
        : file.tailwind?.arbitraryValues === "all"
          ? new Set<TokenCategory>(["color", "spacing", "radius", "font-size", "shadow", "layout", "other"])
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

export function requiredCategory(rules: DriftRules, property: string): TokenCategory | undefined {
  return rules.tokenRequired.find((t) => t.pattern.test(property))?.category;
}
