import type { ResolvedToken, TokenSet } from "../tokens/types.js";

export interface ThemeIndex {
  /** namespace → utility name → token. */
  names: Map<string, Map<string, ResolvedToken>>;
  /** CSS variable → semantic token. */
  vars: Map<string, ResolvedToken>;
  primitiveVars: Set<string>;
  /** Token path → value at git HEAD, when available. Used for "이전 값 일치" candidates. */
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

/** Variables Tailwind and the browser define themselves; never "unknown". */
export function isBuiltinVar(name: string): boolean {
  return name.startsWith("--tw-") || name.startsWith("--radix-") || name.startsWith("--base-ui-") || name.startsWith("--anchor-") || name.startsWith("--available-") || name.startsWith("--transform-origin");
}
