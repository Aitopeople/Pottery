import { normalizeHex } from "../tokens/color.js";
import type { ResolvedToken } from "../tokens/types.js";
import type { ThemeIndex } from "./theme.js";
import type { Candidate, TokenCategory } from "./types.js";

/** Spec rules: JSX element → CSS property → token path. Read from each component's spec.md. */
export type SpecRules = Map<string, Map<string, string>>;

/**
 * Namespaces searched for candidates, in order of preference when several match. Sizes search
 * `layout.*` and `container.*` (the max widths) next to spacing.
 */
const NAMESPACES_BY_CATEGORY: Partial<Record<TokenCategory, string[]>> = {
  spacing: ["spacing"],
  layout: ["spacing", "layout", "container"],
  radius: ["radius"],
  "font-size": ["text"],
  color: ["color"],
  motion: ["transition-duration", "ease"],
};

/** Namespaces searched only for the token a component spec recommends. */
const SPEC_ONLY_NAMESPACES: Partial<Record<TokenCategory, string[]>> = {
  spacing: ["layout"],
};

export function toPx(value: string | number): number | undefined {
  if (typeof value === "number") return value;
  const m = /^(-?\d*\.?\d+)(px|rem)?$/.exec(value.trim());
  if (!m) return undefined;
  const n = Number(m[1]);
  return m[2] === "rem" ? n * 16 : n;
}

/** A duration in milliseconds: `150ms`, `0.15s`. */
export function toMs(value: string): number | undefined {
  const m = /^(-?\d*\.?\d+)(ms|s)$/i.exec(value.trim());
  if (!m) return undefined;
  return m[2].toLowerCase() === "s" ? Number(m[1]) * 1000 : Number(m[1]);
}

/** The four numbers of a `cubic-bezier()`, comparable however the source spaces them. */
function bezier(value: string): string | undefined {
  const m = /^cubic-bezier\(([^)]*)\)$/i.exec(value.trim());
  const n = m?.[1].split(",").map((x) => Number(x.trim()));
  return n?.length === 4 && n.every(Number.isFinite) ? n.join(",") : undefined;
}

function sameValue(category: TokenCategory, a: string, b: string): boolean {
  if (category === "color") return normalizeHex(a) !== undefined && normalizeHex(a) === normalizeHex(b);
  if (category === "motion") {
    const ma = toMs(a);
    if (ma !== undefined) return ma === toMs(b);
    return bezier(a) !== undefined && bezier(a) === bezier(b);
  }
  const pa = toPx(a);
  const pb = toPx(b);
  return pa !== undefined && pa === pb;
}

function distance(category: TokenCategory, a: string, b: string): number {
  if (category === "color") return Number.POSITIVE_INFINITY; // nearest color is not a safe suggestion
  if (category === "motion") {
    // Durations are a scale, so the nearest one is a fair guess; an easing curve has no "near".
    const ma = toMs(a);
    const mb = toMs(b);
    return ma === undefined || mb === undefined ? Number.POSITIVE_INFINITY : Math.abs(ma - mb);
  }
  const pa = toPx(a);
  const pb = toPx(b);
  return pa === undefined || pb === undefined ? Number.POSITIVE_INFINITY : Math.abs(pa - pb);
}

/** `size` is shorthand for width and height: a rule on either applies to `size-*`, and a `size` rule to `w-*` and `h-*`. */
const SIZE_PARTS = new Set(["width", "height"]);
const covers = (a: string, b: string) => a === "size" && SIZE_PARTS.has(b);

export function specToken(spec: SpecRules, element: string | undefined, property: string | undefined): string | undefined {
  if (!element || !property) return undefined;
  const rules = spec.get(element);
  if (!rules) return undefined;
  // The rule for the exact property wins over a broader one, whatever order the spec lists them in:
  // `{ "padding-right": …, "padding": … }` gives pr-* the first and p-* the second.
  const exact = rules.get(property);
  if (exact) return exact;
  for (const [prop, token] of rules) if (property.startsWith(`${prop}-`) || covers(prop, property) || covers(property, prop)) return token;
  return undefined;
}

/**
 * Candidates are found by value; recommendation comes only from the spec. A value match says the
 * swap keeps the screen the same today, not that the spot should follow that token from now on.
 */
export function suggestTokens(opts: {
  theme: ThemeIndex;
  category: TokenCategory;
  value: string;
  element?: string;
  property?: string;
  spec: SpecRules;
  format: (token: ResolvedToken) => string;
}): Candidate[] {
  const namespaces = NAMESPACES_BY_CATEGORY[opts.category];
  if (!namespaces) return [];
  const recommendedPath = specToken(opts.spec, opts.element, opts.property);
  // `layout.*` tokens (page gutters, section gaps) share most values with spacing.*, so offering them on
  // every padding or margin finding is noise. They join spacing candidates only when the spec names one.
  const extra = SPEC_ONLY_NAMESPACES[opts.category]?.find((ns) => recommendedPath?.startsWith(`${ns}.`));
  const tokens = [...namespaces, ...(extra ? [extra] : [])]
    .flatMap((ns) => [...(opts.theme.names.get(ns)?.values() ?? [])])
    .filter((t) => {
      if (t.deprecated) return false;
      if (t.path === recommendedPath) return true;
      // A relationship between siblings is not a width or height.
      if (opts.category === "layout" && /^layout\.(inline|related|group|block|inset|column-gap)$/.test(t.path)) return false;
      // Icon and hit-area dimensions share Tailwind's spacing namespace. A matching
      // value alone does not make them appropriate for padding, margins or gaps.
      if (t.path.startsWith("spacing.icon-") || /^spacing\.touch(?:-|$)/.test(t.path)) {
        // Reserve these for element sizes. A stylesheet declaration alone gives
        // no evidence of a control, and a max bound describes available space.
        if (opts.category === "spacing" || !opts.element || opts.property?.startsWith("max-")) return false;
      }
      return !extra || !t.path.startsWith(`${extra}.`);
    });
  const out: Candidate[] = [];
  const push = (token: ResolvedToken, reason: Candidate["reason"]) => {
    if (out.some((c) => c.token === token.path)) return;
    out.push({ token: token.path, replacement: opts.format(token), reason, from: opts.value, to: token.light, recommended: token.path === recommendedPath });
  };

  for (const t of tokens) if (sameValue(opts.category, t.light, opts.value)) push(t, "current");
  for (const t of tokens) {
    const head = opts.theme.headValues.get(t.path);
    if (head !== undefined && head !== t.light && sameValue(opts.category, head, opts.value)) push(t, "previous");
  }
  if (out.length === 0) {
    const nearest = tokens
      .map((t) => ({ t, d: distance(opts.category, t.light, opts.value) }))
      .filter((x) => Number.isFinite(x.d))
      .sort((a, b) => a.d - b.d)[0];
    if (nearest) push(nearest.t, "nearest");
  }
  // The spec's token is recommended only when a value (or the nearest one) made it a candidate.
  return out.sort((a, b) => Number(b.recommended) - Number(a.recommended));
}

/** At most this many look-alike or same-primitive candidates: past that the list is a guess, not help. */
const MAX_GUESSES = 3;

/**
 * Candidates for a finding about a variable, following the rule linters for other design systems use:
 * suggest only what the design system declares or what clearly matches, and otherwise report without one.
 *
 * - `deprecated-usage`: the token's declared `replacement`, recommended. No replacement, no candidate.
 * - `unknown-token`: the token the component spec names for this spot (recommended), and tokens whose
 *   variable is a near miss of the one written (`--spacing-mdd`), offered but not recommended.
 * - `primitive-usage`: semantic tokens that point at that primitive, offered; the spec's token, if it
 *   names one, is recommended. Several semantic tokens can share a primitive, so none is picked for you.
 */
export function suggestForVar(opts: {
  theme: ThemeIndex;
  rule: "deprecated-usage" | "unknown-token" | "primitive-usage";
  /** The variable as written, e.g. `--gap`. */
  name: string;
  /** For deprecated-usage: the deprecated token. */
  token?: ResolvedToken;
  element?: string;
  property?: string;
  spec: SpecRules;
  format: (token: ResolvedToken) => string;
}): Candidate[] {
  const { theme } = opts;
  const out: Candidate[] = [];
  // What renders today: the deprecated token's or the primitive's value; an unknown variable has none.
  const from = opts.token?.light ?? theme.primitivePaths.get(opts.name)?.value ?? opts.name;
  const push = (token: ResolvedToken | undefined, reason: Candidate["reason"], recommended: boolean) => {
    if (!token || token.deprecated || out.some((c) => c.token === token.path)) return;
    out.push({ token: token.path, replacement: opts.format(token), reason, from, to: token.light, recommended });
  };
  const specPath = specToken(opts.spec, opts.element, opts.property);

  if (opts.rule === "deprecated-usage") {
    if (opts.token?.replacement) push(theme.paths.get(opts.token.replacement), "replacement", true);
    return out;
  }

  push(specPath ? theme.paths.get(specPath) : undefined, "spec", true);

  if (opts.rule === "unknown-token") {
    // A near miss only: at most 2 edits and under a third of the name, so a short name needs an almost exact match.
    const limit = Math.min(2, Math.floor((opts.name.length - 2) / 3));
    const near = [...theme.vars.values()]
      .map((t) => ({ t, d: editDistance(opts.name, t.cssVar, limit) }))
      .filter((x) => x.d <= limit)
      .sort((a, b) => a.d - b.d)
      .slice(0, MAX_GUESSES);
    for (const { t } of near) push(t, "similar", false);
    return out;
  }

  const primitive = theme.primitivePaths.get(opts.name);
  if (!primitive) return out;
  const ref = `{${primitive.path}}`;
  // Tokens that use the primitive in both modes first, then in light mode, then only in dark mode:
  // the code renders the primitive in every mode, and the light value is the one shown.
  const score = (t: ResolvedToken) => {
    if (typeof t.ref === "string") return t.ref === ref ? 3 : 0;
    return t.ref ? (t.ref.light === ref ? 2 : 0) + (t.ref.dark === ref ? 1 : 0) : 0;
  };
  const sharing = [...theme.vars.values()].map((t) => ({ t, s: score(t) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  for (const { t } of sharing.slice(0, MAX_GUESSES)) push(t, "same-primitive", t.path === specPath);
  return out.sort((a, b) => Number(b.recommended) - Number(a.recommended));
}

/** Levenshtein distance, giving up (returning limit + 1) once every path is past `limit`. */
export function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, row[j]);
    }
    if (best > limit) return limit + 1;
    prev = row;
  }
  return prev[b.length];
}

/** Parse ```pottery-rules fenced JSON blocks in a component spec.md. */
export function parseSpecRules(markdown: string): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const m of markdown.matchAll(/```pottery-rules\s*\n([\s\S]*?)```/g)) {
    Object.assign(out, JSON.parse(m[1]) as Record<string, Record<string, string>>);
  }
  return out;
}
