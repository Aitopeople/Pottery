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

function sameValue(category: TokenCategory, a: string, b: string): boolean {
  if (category === "color") return normalizeHex(a) !== undefined && normalizeHex(a) === normalizeHex(b);
  const pa = toPx(a);
  const pb = toPx(b);
  return pa !== undefined && pa === pb;
}

function distance(category: TokenCategory, a: string, b: string): number {
  if (category === "color") return Number.POSITIVE_INFINITY; // nearest color is not a safe suggestion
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
    .filter((t) => !t.deprecated && (t.path === recommendedPath || !t.path.startsWith(`${extra}.`)));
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
  // The spec's token always shows up, even when no value matches, but only as a recommendation if it is a candidate.
  return out.sort((a, b) => Number(b.recommended) - Number(a.recommended));
}

/** Parse ```pottery-rules fenced JSON blocks in a component spec.md. */
export function parseSpecRules(markdown: string): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const m of markdown.matchAll(/```pottery-rules\s*\n([\s\S]*?)```/g)) {
    Object.assign(out, JSON.parse(m[1]) as Record<string, Record<string, string>>);
  }
  return out;
}
