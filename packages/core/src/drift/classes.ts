import { coreMessages } from "../i18n/index.js";
import type { ResolvedToken } from "../tokens/types.js";
import { missingThemeVar } from "./no-css.js";
import { hasName, hasThemeVar, isBuiltinVar, isDefined, type ThemeIndex } from "./theme.js";
import type { RuleId, TokenCategory } from "./types.js";

/** Split `md:hover:!p-[13px]` into variants and the utility, ignoring `:` inside brackets. */
export function splitVariants(cls: string): { variants: string[]; utility: string } {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of cls) {
    if (ch === "[" || ch === "(") depth++;
    else if (ch === "]" || ch === ")") depth--;
    if (ch === ":" && depth === 0) {
      parts.push(current);
      current = "";
    } else current += ch;
  }
  parts.push(current);
  const utility = parts.pop()!;
  return { variants: parts, utility };
}

interface Family {
  namespaces: string[];
  category: TokenCategory;
  /** Static values that never come from the theme. */
  keywords?: string[];
  /** Values like `2` in border-2, which are widths, not theme names. */
  numeric?: boolean;
  /**
   * A bare number Tailwind turns into a raw value (`duration-300` is 300ms) when no theme name matches.
   * It bypasses the theme's scale the way an arbitrary value does, so it is reported as one.
   */
  bare?: (n: string) => string;
  fractions?: boolean;
  /** Prefixes of sub-utilities that are not theme lookups (bg-clip-text, border-collapse…). */
  passthrough?: RegExp;
  /** Never report unknown values; only arbitrary values. Used where false positives are likely. */
  lenient?: boolean;
  /** CSS property, used to look up spec rules. */
  property: string;
  /** Prefixes in the family that set a narrower property than `property` (`h` → height, `pr` → padding-right). */
  propertyByPrefix?: Record<string, string>;
}

const SPACE_KW = ["0", "px"];
const sides = (base: string, suffixes: string[]) => [base, ...suffixes.map((s) => `${base}${s}`)];

/** The property each side utility sets, so a spec rule on `padding-right` finds `pr-*` and one on `padding` still finds all of them. */
const sideProperties = (base: string, property: string): Record<string, string> => ({
  [`${base}x`]: `${property}-inline`,
  [`${base}y`]: `${property}-block`,
  [`${base}t`]: `${property}-top`,
  [`${base}r`]: `${property}-right`,
  [`${base}b`]: `${property}-bottom`,
  [`${base}l`]: `${property}-left`,
  [`${base}s`]: `${property}-inline-start`,
  [`${base}e`]: `${property}-inline-end`,
});

const FAMILIES: [string[], Family][] = [
  [sides("p", ["x", "y", "t", "r", "b", "l", "s", "e"]), { namespaces: ["spacing"], category: "spacing", keywords: SPACE_KW, property: "padding", propertyByPrefix: sideProperties("p", "padding") }],
  [sides("m", ["x", "y", "t", "r", "b", "l", "s", "e"]), { namespaces: ["spacing"], category: "spacing", keywords: [...SPACE_KW, "auto"], property: "margin", propertyByPrefix: sideProperties("m", "margin") }],
  [["gap", "gap-x", "gap-y"], { namespaces: ["spacing"], category: "spacing", keywords: SPACE_KW, property: "gap" }],
  [["space-x", "space-y"], { namespaces: ["spacing"], category: "spacing", keywords: [...SPACE_KW, "reverse"], property: "gap" }],
  [["inset", "inset-x", "inset-y", "inset-s", "inset-e", "inset-bs", "inset-be", "top", "right", "bottom", "left", "start", "end"], { namespaces: ["spacing"], category: "layout", keywords: [...SPACE_KW, "auto", "full"], fractions: true, property: "inset" }],
  [["w", "h", "size", "min-w", "min-h", "max-w", "max-h"], {
    namespaces: ["spacing", "container", "breakpoint"],
    category: "layout",
    keywords: ["0", "px", "auto", "full", "screen", "svw", "lvw", "dvw", "svh", "lvh", "dvh", "min", "max", "fit", "none", "prose", "lh"],
    fractions: true,
    // `size-*` sets width and height together; spec rules name either, or `size` for both.
    property: "size",
    propertyByPrefix: { w: "width", h: "height", "min-w": "min-width", "min-h": "min-height", "max-w": "max-width", "max-h": "max-height" },
  }],
  [["bg"], { namespaces: ["color"], category: "color", keywords: ["transparent", "current", "inherit", "none"], passthrough: /^(clip|origin|repeat|no-repeat|blend|linear|radial|conic|fixed|local|scroll|cover|contain|auto|center|top|bottom|left|right|position|size|gradient)/, property: "background-color" }],
  [["text"], { namespaces: ["text", "color"], category: "color", keywords: ["transparent", "current", "inherit", "left", "center", "right", "justify", "start", "end", "wrap", "nowrap", "balance", "pretty", "ellipsis", "clip"], property: "color" }],
  [sides("border", ["-x", "-y", "-t", "-r", "-b", "-l", "-s", "-e", "-bs", "-be"]), { namespaces: ["color"], category: "color", keywords: ["transparent", "current", "inherit", "solid", "dashed", "dotted", "double", "hidden", "none", "collapse", "separate"], numeric: true, passthrough: /^spacing/, property: "border-color" }],
  [["ring", "ring-offset", "inset-ring"], { namespaces: ["color"], category: "color", keywords: ["transparent", "current", "inherit", "inset"], numeric: true, property: "box-shadow" }],
  [["outline"], { namespaces: ["color"], category: "color", keywords: ["transparent", "current", "inherit", "none", "hidden", "solid", "dashed", "dotted", "double"], numeric: true, passthrough: /^offset/, property: "outline-color" }],
  [["divide"], { namespaces: ["color"], category: "color", keywords: ["transparent", "current", "inherit", "x", "y", "x-reverse", "y-reverse", "solid", "dashed", "dotted", "double", "hidden", "none"], numeric: true, passthrough: /^[xy]-/, property: "border-color" }],
  [["fill", "caret", "accent", "placeholder", "from", "via", "to"], { namespaces: ["color"], category: "color", keywords: ["transparent", "current", "inherit", "none", "auto"], lenient: false, property: "color" }],
  [["stroke"], { namespaces: ["color"], category: "color", keywords: ["transparent", "current", "inherit", "none"], numeric: true, property: "stroke" }],
  [["decoration"], { namespaces: ["color"], category: "color", keywords: ["transparent", "current", "inherit", "solid", "double", "dotted", "dashed", "wavy", "auto", "from-font", "clone", "slice"], numeric: true, property: "text-decoration-color" }],
  [sides("rounded", ["-t", "-r", "-b", "-l", "-s", "-e", "-tl", "-tr", "-br", "-bl", "-ss", "-se", "-es", "-ee"]), { namespaces: ["radius"], category: "radius", keywords: ["none", "full"], property: "border-radius" }],
  [["shadow", "inset-shadow"], { namespaces: ["shadow", "color"], category: "shadow", keywords: ["none", "transparent", "inherit", "current", "initial"], property: "box-shadow" }],
  [["text-shadow"], { namespaces: ["text-shadow", "color"], category: "shadow", keywords: ["none", "transparent", "inherit", "current", "initial"], property: "text-shadow" }],
  [["font"], { namespaces: ["font", "font-weight"], category: "other", passthrough: /^(stretch|features)/, property: "font" }],
  [["duration"], { namespaces: ["transition-duration"], category: "motion", keywords: ["initial"], bare: (n) => `${n}ms`, property: "transition-duration" }],
  [["ease"], { namespaces: ["ease"], category: "motion", keywords: ["linear", "initial"], property: "transition-timing-function" }],
];

const FAMILY_BY_PREFIX = new Map<string, Family>();
const PROPERTY_BY_PREFIX = new Map<string, string>();
for (const [prefixes, family] of FAMILIES) {
  for (const p of prefixes) {
    FAMILY_BY_PREFIX.set(p, family);
    PROPERTY_BY_PREFIX.set(p, family.propertyByPrefix?.[p] ?? family.property);
  }
}
const PREFIXES = [...FAMILY_BY_PREFIX.keys()].sort((a, b) => b.length - a.length);

// Tailwind v4 derives numeric spacing utilities from --spacing in quarter steps.
const SPACING_MULTIPLE = /^(?:0|[1-9]\d*)(?:\.(?:25|5|75))?$/;

const opacity = (value: string, vars?: ReadonlySet<string>) =>
  SPACING_MULTIPLE.test(value) || /^(?:\(--[\w-]+\)|\[var\(--[\w-]+\)\])$/.test(value) ||
  /^\[(?:\d+(?:\.\d+)?|\.\d+)%?\]$/.test(value) || !!vars?.has(`--opacity-${value}`);

function productUtility(vars: ReadonlySet<string>, family: Family, prefix: string, rest: string, negative: boolean): boolean {
  if (negative && family.property !== "margin" && family.property !== "inset" && !prefix.startsWith("space-")) return false;
  const [name, modifier, extra] = rest.split("/");
  if (!name || name.includes("--") || extra !== undefined) return false;
  if (family.namespaces.includes("spacing") && vars.has("--spacing") && SPACING_MULTIPLE.test(rest)) return true;
  // Keys named after the property come first in Tailwind: `--height-hero` is `h-hero`, `--margin-gutter` is `mx-gutter`.
  if (modifier === undefined && [family.property, PROPERTY_BY_PREFIX.get(prefix)].some((property) => vars.has(`--${property}-${name}`))) return true;
  return family.namespaces.some(ns => {
    if (ns === "breakpoint" || (ns === "container" && !["w", "min-w", "max-w"].includes(prefix))) return false;
    if (!vars.has(`--${ns}-${name}`)) return false;
    if (modifier === undefined) return true;
    if (ns === "color") return opacity(modifier, vars);
    return ns === "text" && (vars.has(`--leading-${modifier}`) || (vars.has("--spacing") && SPACING_MULTIPLE.test(modifier)));
  });
}

export interface ClassVerdict {
  rule?: RuleId;
  category: TokenCategory;
  property: string;
  prefix: string;
  /** The theme token the class resolves to, when it is on-theme. */
  token?: ResolvedToken;
  /** For arbitrary values: the raw value inside the brackets. */
  arbitrary?: string;
  /** A raw color inside a longer value: reported a level softer than a color that is the whole value (`embeddedSeverity`). */
  embedded?: boolean;
  /** The class makes no CSS, because the theme lacks a name it reads. A warning at most, like `embedded` (`verdictSeverity`). */
  noCss?: boolean;
  advisory?: boolean;
  /** The variable a primitive, deprecated or unknown verdict is about (`--gap` in `p-(--gap)`). */
  varName?: string;
  message?: string;
}

const COLOR_LIKE = /^(#|rgb|hsl|oklch|oklab|lab|lch|color\(|color-mix)/i;
/** A raw color function or hex anywhere in a value. One built from a variable (`rgb(var(--x) / 0.5)`) is the token's. */
const RAW_COLOR = /#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?![\w-])|(?<![\w-])(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab|color)\((?!\s*from\b)[^()]*\)/gi;
/** The named colors people write into gradients and shadows. */
const NAMED_COLOR =
  /(?<![\w-])(?:black|white|gr[ae]y|silver|red|maroon|crimson|tomato|coral|salmon|orange(?:red)?|gold|yellow|khaki|green|lime|olive|teal|turquoise|aqua|cyan|blue|navy|indigo|violet|purple|magenta|fuchsia|orchid|plum|(?:hot|deep|light)pink|pink|brown|beige|ivory|lavender|(?:dark|light|medium|royal|sky|steel|slate|dodger|midnight|deepsky|cornflower)(?:blue|green|red|gr[ae]y|orange|violet|purple|cyan|salmon|seagreen|slateblue|turquoise|orchid))(?![\w-])/gi;
const COLOR_PROPERTY = /background|shadow|filter|border|outline|fill|stroke|color|decoration|caret|image/;

/**
 * The raw colors inside a longer value (`0 0 20px #8b5cf6`, `linear-gradient(90deg, red, …)`). Not counted: a mask,
 * which reads only alpha; `url(#id)` and quoted text (`content: "#100"`), which name no color; a variable with its
 * fallback; a custom property, which is where a value gets its name.
 */
export function rawColorsIn(property: string, value: string): string[] {
  if (/^(?:-webkit-)?mask|^content$|^--/.test(property)) return [];
  const read = value
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "")
    .replace(/url\([^)]*\)/gi, "")
    .replace(/var\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/gi, "var");
  // `rgb(var(--x) / 0.5)` reads as `rgb(var / 0.5)` here.
  const raw = (read.match(RAW_COLOR) ?? []).filter((c) => !/\bvar\b/.test(c));
  return COLOR_PROPERTY.test(property) ? [...raw, ...(read.match(NAMED_COLOR) ?? [])] : raw;
}

const LENGTH_LIKE = /^-?\d*\.?\d+(px|rem|em|%|vh|vw|ch|lh)?$/;

/** Arbitrary values: is the category one the team requires tokens for? */
function arbitraryCategory(family: Family, prefix: string, value: string): TokenCategory {
  if (prefix === "text") return COLOR_LIKE.test(value) ? "color" : LENGTH_LIKE.test(value) ? "font-size" : "other";
  if (prefix === "bg" && !COLOR_LIKE.test(value) && !value.startsWith("var(")) return "other";
  if (family.category === "color" && !COLOR_LIKE.test(value) && !value.startsWith("var(")) return "layout";
  return family.category;
}

/** Variables referenced by `var(--x)` or v4's `(--x)` shorthand. */
export function referencedVars(value: string): string[] {
  const found = [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
  if (/^--[\w-]+$/.test(value)) found.push(value);
  return found;
}

/** Only soften a single var() with a concrete fallback valid for the property.
 * A nested missing variable or a malformed fallback still needs attention. */
export function hasLiteralFallback(value: string, property: string): boolean {
  const fallback = /^(?:color:|length:)?var\(\s*--[\w-]+\s*,\s*([^()]+?)\s*\)$/.exec(value.trim())?.[1];
  if (!fallback) return false;
  if (/(?:^|-)color$|^(?:fill|stroke|background)$/.test(property)) {
    return /^(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|transparent|currentColor|black|white)$/i.test(fallback);
  }
  return /^(?:(?:min-|max-)?(?:height|width)|(?:padding|margin|gap|border-radius|font-size|row-gap|column-gap)(?:-[a-z]+)?)$/.test(property)
    && /^(?:0|(?:\d+|\d*\.\d+)(?:rem|em|px|vh|vw|%))$/i.test(fallback);
}

export function classifyVar(theme: ThemeIndex, name: string, localVars: Set<string>): { rule?: RuleId; token?: ResolvedToken } {
  if (theme.primitiveVars.has(name)) return { rule: "primitive-usage" };
  const token = theme.vars.get(name);
  if (token) return token.deprecated ? { rule: "deprecated-usage", token } : { token };
  if (localVars.has(name) || isBuiltinVar(name) || theme.productVars?.has(name)) return {};
  return { rule: "unknown-token" };
}

/**
 * Classify one class against the team theme. Classes that are not Tailwind utilities we know
 * (custom classes, third-party classes) return undefined and are never reported.
 *
 * `allowed` answers whether the team accepts a value as written for a property (`isAllowedValue`): an
 * arbitrary value it accepts (`rounded-[inherit]`) is not a hard-coded one, as in CSS and inline styles.
 */
export function classifyClass(
  cls: string,
  theme: ThemeIndex,
  tokenCategories: Set<TokenCategory>,
  localVars: Set<string>,
  allowed?: (property: string, value: string) => boolean,
  required?: (property: string) => TokenCategory | undefined,
): ClassVerdict | undefined {
  const verdict = classifyUtility(cls, theme, tokenCategories, localVars, allowed, required);
  if (verdict?.rule) return verdict;
  const color = tokenCategories.has("color") ? embeddedColor(cls, allowed) : undefined;
  if (color) return color;
  const { variants, utility } = splitVariants(cls);
  const missing = missingThemeVar(variants, utility.replace(/^!/, "").replace(/!$/, "").replace(/^-/, ""), theme);
  if (!missing) return verdict;
  return { category: "other", property: "", prefix: "", ...verdict, rule: "off-theme-class", noCss: true, message: theme.pageVars?.has(missing) ? coreMessages().drift.pageOnly(cls) : coreMessages().drift.noCss(cls, missing) };
}

/**
 * A raw color written where no token family looks: inside a longer value (`shadow-[0_0_20px_#8b5cf6]`), as a whole
 * property (`[background:linear-gradient(…)]`) or behind a type hint (`text-[color:#f00]`).
 */
function embeddedColor(cls: string, allowed?: (property: string, value: string) => boolean): ClassVerdict | undefined {
  const utility = splitVariants(cls).utility.replace(/^!/, "").replace(/!$/, "");
  const bracket = /^(?:([\w-]+)-)?\[(?:([\w-]+):)?(.+)\](?:\/[\w.%[\]-]+)?$/.exec(utility);
  if (!bracket) return undefined;
  const [, name, hint, raw] = bracket;
  if (!name && !hint) return undefined;
  const prefix = name && PREFIXES.find((p) => name === p);
  // `[background:…]` names the property; in `text-[color:…]` the hint is a type and the utility names it.
  const property = name ? (prefix ? PROPERTY_BY_PREFIX.get(prefix)! : name) : hint;
  // `mask-[…]` and `content-[…]` are read by the utility's own name.
  const read = name && /^(?:mask|content)\b/.test(name) ? name.replace(/^(mask|content).*/, "$1") : property;
  const value = raw.replace(/_/g, " ");
  if (allowed?.(property, value) || rawColorsIn(read, value).every((c) => allowed?.(property, c))) return undefined;
  return { rule: "arbitrary-value", category: "color", property, prefix: prefix ?? "", embedded: true, message: coreMessages().drift.arbitraryValue(cls, "color") };
}

/** The CSS property a position utility sets, where the names differ. */
const POSITION: Record<string, string> = {
  "inset-x": "inset-inline",
  "inset-y": "inset-block",
  "inset-s": "inset-inline-start",
  "inset-e": "inset-inline-end",
  "inset-bs": "inset-block-start",
  "inset-be": "inset-block-end",
  start: "inset-inline-start",
  end: "inset-inline-end",
};

function classifyUtility(
  cls: string,
  theme: ThemeIndex,
  tokenCategories: Set<TokenCategory>,
  localVars: Set<string>,
  allowed?: (property: string, value: string) => boolean,
  required?: (property: string) => TokenCategory | undefined,
): ClassVerdict | undefined {
  let { utility } = splitVariants(cls);
  utility = utility.replace(/^!/, "").replace(/!$/, "");
  const negative = utility.startsWith("-");
  if (negative) utility = utility.slice(1);

  // Not a token question: no token replaces it, so it is reported whatever the token categories are.
  if (utility === "transition-all" || utility === "transition-[all]") {
    return { rule: "transition-all", category: "motion", property: "transition-property", prefix: "transition", message: coreMessages().drift.transitionAll(cls) };
  }

  const prefix = PREFIXES.find((p) => utility === p || utility.startsWith(`${p}-`));
  if (!prefix) return undefined;
  const family = FAMILY_BY_PREFIX.get(prefix)!;
  const rest = utility.slice(prefix.length + 1);
  const base = { category: family.category, property: PROPERTY_BY_PREFIX.get(prefix)!, prefix };

  // Arbitrary value: p-[13px], bg-[#3b82f6], p-(--gap)
  // `bg-(--x,var(--color-surface))` means `--x` may be unset, so only its fallback is checked.
  // A slash inside e.g. rgb() belongs to the color. Only split a suffix after its closing delimiter.
  const alpha = family.namespaces.includes("color") && /^(\[.+\]|\(.+\))\/([^/]+)$/.exec(rest);
  const raw = alpha && opacity(alpha[2], theme.productVars) ? alpha[1] : rest;
  const arbitrary = /^\[(.+)\]$/.exec(raw)?.[1] ?? /^\((?:[a-z-]+:)?(--[\w-]+(?:,.+)?)\)$/.exec(raw)?.[1]; // font-(family-name:--x) names the variable's type
  if (arbitrary !== undefined) {
    const value = arbitrary.replace(/_/g, " ");
    const vars = referencedVars(value);
    if (vars.length) {
      for (const v of vars) {
        const verdict = classifyVar(theme, v, localVars);
        if (verdict.rule) return { ...base, rule: verdict.rule, advisory: verdict.rule === "unknown-token" && hasLiteralFallback(value, base.property), arbitrary: value, varName: v, token: verdict.token, message: messageFor(verdict.rule, v) };
      }
      return undefined;
    }
    // A position is layout, unless the team asks for a token there (`tokenRequired: { top: "spacing.*" }`).
    const position = family.property === "inset" ? required?.(POSITION[prefix] ?? prefix) : undefined;
    const category = position ?? arbitraryCategory(family, prefix, value);
    if (!position && !tokenCategories.has(category)) return undefined;
    if (allowed?.(base.property, value)) return undefined;
    return { ...base, category, rule: "arbitrary-value", arbitrary: value, message: coreMessages().drift.arbitraryValue(cls, category) };
  }

  if (!rest) return undefined; // bare `border`, `rounded`, `shadow`
  if (family.passthrough?.test(rest)) return undefined;
  const name = rest.split("/")[0]; // strip opacity modifier: bg-primary/50
  if (family.keywords?.includes(name)) return undefined;
  if (family.numeric && /^\d+$/.test(name)) return undefined;
  if (family.fractions && /^\d+\/\d+$/.test(rest)) return undefined;
  if (prefix === "from" || prefix === "via" || prefix === "to") if (/^\d+%$/.test(name)) return undefined;

  if (prefix === "max-w" && hasThemeVar(theme, `--max-width-${name}`)) return undefined;

  // Tailwind v4 looks up sizing names in --spacing-* before --container-*, so `w-2xl` silently becomes 48px.
  if (family.namespaces.includes("container")
    && (hasName(theme, "spacing", name) || theme.productVars?.has(`--spacing-${name}`))
    && (hasName(theme, "container", name) || (theme.productVars?.has(`--container-${name}`) && !theme.pageVars?.has(`--container-${name}`)) || localVars.has(`--container-${name}`))) {
    return {
      ...base,
      rule: "off-theme-class",
      advisory: true,
      message: coreMessages().drift.spacingShadowsContainer(cls, name, prefix),
    };
  }

  for (const ns of family.namespaces) {
    const token = hasName(theme, ns, name);
    if (token) {
      if (token.deprecated) return { ...base, token, rule: "deprecated-usage", message: coreMessages().drift.deprecatedToken(token.path, token.replacement) };
      return { ...base, category: ns === "text" ? "font-size" : family.category, token };
    }
  }
  // A CSS variable on :root alone does not register a Tailwind utility. Only use
  // names from the product's @theme, after checking Pottery collisions and deprecations.
  if (theme.productVars && productUtility(theme.productVars, family, prefix, rest, negative)) return undefined;
  if (family.bare && /^\d+$/.test(name)) {
    if (!tokenCategories.has(family.category)) return undefined;
    const value = family.bare(name);
    return { ...base, rule: "arbitrary-value", arbitrary: value, message: coreMessages().drift.bareValue(cls, value, family.category) };
  }
  if (family.lenient || isDefined(theme, utility)) return undefined;
  const pageOnly = theme.pageVars && productUtility(theme.pageVars, family, prefix, rest, negative);
  return { ...base, rule: "off-theme-class", message: pageOnly ? coreMessages().drift.pageOnly(cls) : coreMessages().drift.offThemeUtility(cls) };
}

/** The value at the end of a class: `-[13px]`, the variable form `-(--gap)`, or a theme name `-md` (with an opacity modifier `/50`). */
const ARBITRARY_TAIL = /-(?:\[[^\]]+\]|\((?:[a-z-]+:)?--[\w-]+(?:,[^)]+)?\))(?=\/[^/:]+$|$)/;

/**
 * The class that applies `token` in place of the value `cls` has. By name only where the utility looks
 * the token's namespace up and Drift would accept the result; otherwise by variable, which works for any
 * namespace: `px-(--layout-gutter)` (Tailwind has no layout namespace), `max-w-(--container-2xl)` (spacing and
 * the default max widths shadow container names, and Tailwind reads container names for widths only).
 *
 * `cls` may carry an arbitrary value (`p-[13px]`, `p-(--gap)`) or a theme name (`bg-old-blue/50`, for a
 * deprecated token); variants, `!` and the opacity modifier are kept.
 */
export function tokenClass(cls: string, prefix: string, token: ResolvedToken, theme: ThemeIndex): string {
  const family = FAMILY_BY_PREFIX.get(prefix);
  const byName =
    !!family &&
    family.namespaces.includes(token.namespace) &&
    token.namespace !== "container" &&
    !(family.namespaces.includes("container") && hasName(theme, "container", token.name)) &&
    !(prefix === "max-w" && hasThemeVar(theme, `--max-width-${token.name}`));
  const value = byName ? token.name : `(${token.cssVar})`;
  if (ARBITRARY_TAIL.test(cls)) return cls.replace(ARBITRARY_TAIL, `-${value}`);
  // Theme name: the last `prefix-name` segment, after any variants, before an opacity modifier.
  const at = cls.lastIndexOf(":") + 1;
  const utility = cls.slice(at);
  const lead = /^[!-]*/.exec(utility)![0];
  const rest = utility.slice(lead.length);
  if (!rest.startsWith(`${prefix}-`)) return cls;
  const modifier = /\/[^/]*$/.exec(rest)?.[0] ?? "";
  return `${cls.slice(0, at)}${lead}${prefix}-${value}${modifier}`;
}

/** `text` with one CSS variable swapped for another, whatever surrounds it: `p-[calc(var(--gap)*2)]`. `--gap-lg` is left alone. */
export function swapVar(text: string, from: string, to: string): string {
  return text.replace(new RegExp(`${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`, "g"), to);
}

export function messageFor(rule: RuleId, subject: string): string {
  const m = coreMessages().drift;
  switch (rule) {
    case "primitive-usage":
      return m.primitiveVar(subject);
    case "unknown-token":
      return m.unknownVar(subject);
    case "deprecated-usage":
      return m.deprecatedVar(subject);
    default:
      return subject;
  }
}
