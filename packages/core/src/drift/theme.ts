import type { ResolvedToken, TokenSet } from "../tokens/types.js";

export interface ThemeIndex {
  /** namespace → utility name → token. */
  names: Map<string, Map<string, ResolvedToken>>;
  /** CSS variable → semantic token. */
  vars: Map<string, ResolvedToken>;
  primitiveVars: Set<string>;
  /** Token path → value at git HEAD, when available. Used for "previous" (matched before the change) candidates. */
  headValues: Map<string, string>;
}

export function buildThemeIndex(set: TokenSet, head?: TokenSet): ThemeIndex {
  const names = new Map<string, Map<string, ResolvedToken>>();
  const vars = new Map<string, ResolvedToken>();
  for (const token of set.semantic) {
    if (!names.has(token.namespace)) names.set(token.namespace, new Map());
    names.get(token.namespace)!.set(token.name, token);
    vars.set(token.cssVar, token);
  }
  return {
    names,
    vars,
    primitiveVars: new Set(set.primitives.map((p) => p.cssVar)),
    headValues: new Map((head?.semantic ?? []).map((t) => [t.path, t.light])),
  };
}

export function hasName(theme: ThemeIndex, namespace: string, name: string): ResolvedToken | undefined {
  return theme.names.get(namespace)?.get(name);
}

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
  return BUILTIN_VARS.some((pattern) => pattern.test(name));
}
