import { MAX_WIDTHS } from "../tokens/css.js";
import type { ResolvedToken, TokenSet } from "../tokens/types.js";

export interface ThemeIndex {
  /** Additional Tailwind names for product code. These are not Pottery token usages. */
  productVars?: ReadonlySet<string>;
  /** Tailwind's default names that exist for marketing pages. There they are among `productVars`; elsewhere they are not to be used. */
  pageVars?: ReadonlySet<string>;
  /** Classes (`hero`), utilities (`tab-*`) and variants (`print-dark:`) the project's stylesheets define. */
  defined?: ReadonlySet<string>;
  /** Names Drift cannot read may exist, so no class is reported for making no CSS (`missingThemeVar`). */
  open?: boolean;
  /** namespace → utility name → token. */
  names: Map<string, Map<string, ResolvedToken>>;
  /** CSS variable → semantic token. */
  vars: Map<string, ResolvedToken>;
  /** Token path → semantic token (for a deprecated token's `replacement`). */
  paths: Map<string, ResolvedToken>;
  primitiveVars: Set<string>;
  /** Primitive CSS variable → its path (--palette-primary-50 → palette.primary.50) and value. */
  primitivePaths: Map<string, { path: string; value: string }>;
  /** Token path → value at git HEAD, when available. Used for "previous" (matched before the change) candidates. */
  headValues: Map<string, string>;
}

export function buildThemeIndex(set: TokenSet, head?: TokenSet): ThemeIndex {
  const names = new Map<string, Map<string, ResolvedToken>>();
  const vars = new Map<string, ResolvedToken>();
  const paths = new Map<string, ResolvedToken>();
  for (const token of set.semantic) {
    if (!names.has(token.namespace)) names.set(token.namespace, new Map());
    names.get(token.namespace)!.set(token.name, token);
    vars.set(token.cssVar, token);
    paths.set(token.path, token);
  }
  return {
    names,
    vars,
    paths,
    primitiveVars: new Set(set.primitives.map((p) => p.cssVar)),
    primitivePaths: new Map(set.primitives.map((p) => [p.cssVar, { path: p.path, value: p.value }])),
    headValues: new Map((head?.semantic ?? []).map((t) => [t.path, t.light])),
  };
}

export function hasName(theme: ThemeIndex, namespace: string, name: string): ResolvedToken | undefined {
  return theme.names.get(namespace)?.get(name);
}

/** Whether the checked theme registers a variable: a token, a width tokens.css always adds, or the product's own. */
export function hasThemeVar(theme: ThemeIndex, name: string): boolean {
  return theme.vars.has(name) || isMaxWidthVar(name) || !!theme.productVars?.has(name);
}

/** Whether a stylesheet of the project defines the class itself, by name or through `@utility tab-*`. */
export function isDefined(theme: ThemeIndex, name: string): boolean {
  if (!theme.defined?.size) return false;
  if (theme.defined.has(name)) return true;
  for (let i = name.indexOf("-"); i > 0; i = name.indexOf("-", i + 1)) if (theme.defined.has(`${name.slice(0, i)}-*`)) return true;
  return false;
}

const isMaxWidthVar = (name: string) => name.startsWith("--max-width-") && Object.hasOwn(MAX_WIDTHS, name.slice("--max-width-".length));

/**
 * Variables that Tailwind or the component primitives set at runtime (Base UI's panel sizes,
 * popup sizes, tab indicator position, anchor geometry); never "unknown".
 */
const BUILTIN_VARS = [
  /^--tw-/,
  /^--radix-/,
  /^--base-ui-/,
  /^--anchor-/,
  /^--available-/,
  /^--transform-origin$/,
  /-panel-(height|width)$/,
  /^--popup-(height|width)$/,
  /^--positioner-(height|width)$/,
  /^--active-tab-(left|right|top|bottom|width|height)$/,
  /^--drawer-/,
  /^--toast-/,
  /^--slider-/,
];

export function isBuiltinVar(name: string): boolean {
  return isMaxWidthVar(name) || BUILTIN_VARS.some((pattern) => pattern.test(name));
}
