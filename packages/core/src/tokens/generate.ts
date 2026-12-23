import { contrastExact, contrastRatio, generateScale } from "./color.js";
import { tokenEditors } from "./editor.js";
import type {
  ContrastResult,
  DefinitionGroup,
  ModeValue,
  Overrides,
  PrimitiveToken,
  ResolvedToken,
  Seeds,
  TokenDefinition,
  TokenSet,
} from "./types.js";

/** Multipliers of the spacing unit. Keys are stable so references survive a unit change. */
const SPACE_STEPS: Record<string, number> = {
  "0": 0, h: 0.5, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "8": 8, "10": 10, "12": 12, "16": 16,
};
const FONT_STEPS = ["n2", "n1", "0", "1", "2", "3", "4", "5", "6"];
/** The steps below the base stop here: a steep ratio would take labels to 9px. */
export const MIN_FONT_SIZE = 12;
const RADIUS_BY_SHAPE: Record<Seeds["shape"]["radius"], number[]> = {
  square: [0, 0, 2, 2, 4],
  medium: [0, 4, 6, 8, 12],
  round: [0, 6, 10, 14, 20],
};
const CONTROL_BY_DENSITY: Record<Seeds["density"], Record<string, number>> = {
  regular: { sm: 32, md: 36, lg: 40 },
  compact: { sm: 28, md: 32, lg: 36 },
};

export function isDefinition(node: unknown): node is TokenDefinition {
  return typeof node === "object" && node !== null && "$value" in node;
}

/** Seeds → flat map of primitive path → value. */
export function generatePrimitives(seeds: Seeds): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, seed] of Object.entries(seeds.color)) {
    const scale = generateScale(seed, name === "neutral");
    for (const [grade, hex] of Object.entries(scale)) out[`palette.${name}.${grade}`] = hex;
  }
  for (const [key, mult] of Object.entries(SPACE_STEPS)) out[`space.${key}`] = `${mult * seeds.space.unit}px`;
  FONT_STEPS.forEach((key, i) => {
    const step = i - 2;
    const size = Math.round(seeds.type.base * Math.pow(seeds.type.ratio, step));
    out[`font-size.${key}`] = `${step < 0 ? Math.max(size, Math.min(MIN_FONT_SIZE, seeds.type.base)) : size}px`;
  });
  RADIUS_BY_SHAPE[seeds.shape.radius].forEach((px, i) => (out[`radius-scale.${i}`] = `${px}px`));
  for (const [size, px] of Object.entries(CONTROL_BY_DENSITY[seeds.density])) out[`control.${size}`] = `${px}px`;
  out["font-family.sans"] = seeds.font.sans;
  out["font-family.mono"] = seeds.font.mono;
  return out;
}

export function primitiveCssVar(path: string): string {
  const [head, ...rest] = path.split(".");
  return head === "palette" ? `--palette-${rest.join("-")}` : `--scale-${head}-${rest.join("-")}`;
}

/**
 * Map a token path to its CSS variable and Tailwind utility name.
 * Component tokens (`component.<slot>.<prop>`) become `--<slot>-<prop>` and are declared on the
 * component root, `[data-slot="<slot>"]`, so they resolve where they are used.
 */
export function semanticCssName(path: string): { cssVar: string; namespace: string; name: string; slot?: string } {
  const segments = path.split(".");
  const namespace = segments[0];
  if (namespace === "component") {
    const name = segments.slice(1).join("-");
    return { cssVar: `--${name}`, namespace, name, slot: segments[1] };
  }
  const rest = segments.slice(1);
  if (rest[rest.length - 1] === "default") rest.pop();
  const name = rest.join("-");
  return { cssVar: `--${namespace}-${name}`, namespace, name };
}

export function flattenDefinitions(group: DefinitionGroup, prefix = ""): Map<string, TokenDefinition> {
  const out = new Map<string, TokenDefinition>();
  for (const [key, node] of Object.entries(group)) {
    if (key.startsWith("$")) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    if (isDefinition(node)) out.set(path, node);
    else if (node && typeof node === "object") {
      for (const [p, d] of flattenDefinitions(node as DefinitionGroup, path)) out.set(p, d);
    }
  }
  return out;
}

const REF = /^\{([^}]+)\}$/;

export interface GenerateInput {
  seeds: Seeds;
  definitions: DefinitionGroup;
  overrides: Overrides;
}

export function generateTokens({ seeds, definitions, overrides }: GenerateInput): TokenSet {
  const generated = generatePrimitives(seeds);
  const primitiveValues = new Map<string, string>(Object.entries(generated));
  const primitives: PrimitiveToken[] = [];
  for (const [path, value] of primitiveValues) {
    const override = overrides[path];
    const finalValue = typeof override === "string" ? override : value;
    primitiveValues.set(path, finalValue);
    primitives.push({ path, cssVar: primitiveCssVar(path), value: finalValue, overridden: override !== undefined });
  }

  const defs = flattenDefinitions(definitions);
  const editors = tokenEditors(defs, seeds.density === "compact");
  // A token can carry a compact-density value (`$extensions.pottery.compact`), used when the density
  // seed is compact: component padding tightens with control heights. An override always wins.
  const valueOf = (path: string, def: TokenDefinition): ModeValue => {
    const compact = def.$extensions?.pottery?.compact;
    return overrides[path] ?? (seeds.density === "compact" && compact !== undefined ? compact : def.$value);
  };

  const resolveOne = (value: string, mode: "light" | "dark", seen: Set<string>): string => {
    const match = REF.exec(value.trim());
    if (!match) return value;
    const target = match[1];
    if (seen.has(target)) throw new Error(`Token reference cycle: ${[...seen, target].join(" → ")}`);
    seen.add(target);
    if (primitiveValues.has(target)) return resolveOne(primitiveValues.get(target)!, mode, seen);
    const def = defs.get(target);
    if (!def) throw new Error(`Unknown token reference {${target}}`);
    const own = valueOf(target, def);
    return resolveOne(pickMode(own, mode), mode, seen);
  };

  const semantic: ResolvedToken[] = [];
  for (const [path, def] of defs) {
    const raw = valueOf(path, def);
    const { cssVar, namespace, name, slot } = semanticCssName(path);
    const ext = def.$extensions?.pottery ?? {};
    semantic.push({
      path,
      type: def.$type,
      cssVar,
      namespace,
      name,
      slot,
      light: resolveOne(pickMode(raw, "light"), "light", new Set([path])),
      dark: resolveOne(pickMode(raw, "dark"), "dark", new Set([path])),
      ref: raw,
      editor: editors.get(path),
      description: def.$description,
      i18n: ext.i18n,
      // Component tokens are the official extension point: products may override them.
      extendable: ext.extendable === true || namespace === "component",
      deprecated: def.$deprecated,
      replacement: ext.replacement,
      overridden: overrides[path] !== undefined,
      lineHeight: ext.lineHeight,
      reducedMotion: ext.reducedMotion === undefined ? undefined : resolveOne(ext.reducedMotion, "light", new Set([path])),
    });
  }

  return { primitives, semantic, contrast: checkContrast(defs, semantic) };
}

function pickMode(value: ModeValue, mode: "light" | "dark"): string {
  return typeof value === "string" ? value : value[mode];
}

function checkContrast(defs: Map<string, TokenDefinition>, semantic: ResolvedToken[]): ContrastResult[] {
  const byPath = new Map(semantic.map((t) => [t.path, t]));
  const results: ContrastResult[] = [];
  for (const [path, def] of defs) {
    const specs = def.$extensions?.pottery?.contrast;
    if (!specs) continue;
    const fg = byPath.get(path)!;
    for (const spec of specs) {
      const bg = byPath.get(spec.against);
      if (!bg) throw new Error(`Unknown token reference {${spec.against}} in ${path}.contrast`);
      for (const mode of ["light", "dark"] as const) {
        const ratio = contrastRatio(fg[mode], bg[mode]);
        results.push({ foreground: path, background: spec.against, mode, ratio, required: spec.min, pass: contrastExact(fg[mode], bg[mode]) >= spec.min });
      }
    }
  }
  return results;
}
