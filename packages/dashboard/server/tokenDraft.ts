import { generateTokens, mergeSeeds, type Overrides, type SeedsPatch, type ResolvedToken } from "@ptry/core";
import { parseColor } from "./colorValue.js";
import { t } from "./messages.js";

type Source = Parameters<typeof generateTokens>[0];
type Edits = Record<string, Overrides[string] | null>;
const hex = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
const font = /^(?:"[^"\\;{}]+"|'[^'\\;{}]+'|[\p{L}\w -]+)(?:,\s*(?:"[^"\\;{}]+"|'[^'\\;{}]+'|[\p{L}\w -]+))*$/u;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

function shadow(value: string): boolean {
  if (value === "none") return true;
  // Both modes share the same geometry. Check each color against the single-shadow grammar.
  const pair = value.match(/^([^()]+ )light-dark\((rgb\([^()]+\)|#[\da-f]+),\s*(rgb\([^()]+\)|#[\da-f]+)\)$/i);
  if (pair) return shadow(pair[1] + pair[2]) && shadow(pair[1] + pair[3]);
  const parts = value.match(/rgb\([^)]*\)|\S+/g) ?? [];
  const color = parts.pop() ?? "";
  if (parts[0] === "inset") parts.shift();
  return !!parseColor(color) && parts.length >= 2 && parts.length <= 4 &&
    parts.every((v, i) => /^(0|-?\d+(?:\.\d+)?px)$/.test(v) && (i !== 2 || parseFloat(v) >= 0));
}

const LENGTH = String.raw`(\d*\.?\d+)(px|rem)`;
/** `clamp(2.5rem, 1.671rem + 3.536vw, 4.5rem)`: a size that follows the window, from a smallest to a largest. */
const FLUID = new RegExp(String.raw`^clamp\(\s*${LENGTH}\s*,\s*(?:${LENGTH}\s*\+\s*)?\d*\.?\d+vw\s*,\s*${LENGTH}\s*\)$`);
const inPx = (n: string, unit: string) => +n * (unit === "rem" ? 16 : 1);

function valid(token: ResolvedToken, raw: string) {
  const v = raw.trim();
  if (!v || /[;{}\\\n\r]/.test(v)) return false;
  switch (token.type) {
    case "dimension": {
      if (token.path === "layout.measure" && /^\d+(?:\.\d+)?ch$/.test(v)) return Number.isFinite(parseFloat(v)) && parseFloat(v) > 0;
      // Letter spacing grows with the text, so it is in em, and titles are usually set tighter.
      if (token.namespace === "tracking") return v === "inherit" || (/^-?\d*\.?\d+em$/.test(v) && Math.abs(parseFloat(v)) <= 0.5);
      const [min, max = Infinity] = token.editor?.range ?? [0];
      const fluid = String(token.editor?.original).startsWith("clamp(") ? FLUID.exec(v) : null;
      if (fluid) {
        const [low, high] = [inPx(fluid[1], fluid[2]), inPx(fluid[5], fluid[6])];
        return low >= min && low <= high && high <= max;
      }
      return /^\d+(?:\.\d+)?px$/.test(v) && Number.isFinite(parseFloat(v)) && parseFloat(v) >= min && parseFloat(v) <= max;
    }
    case "fontWeight": return /^\d{1,4}$/.test(v) && +v >= 1 && +v <= 1000;
    case "fontFamily": return font.test(v);
    case "shadow": return shadow(v);
    case "color": return !!parseColor(v);
    case "duration": return /^\d*\.?\d+m?s$/.test(v) && parseFloat(v) <= (v.endsWith("ms") ? 5000 : 5);
    case "number":
      if (token.namespace === "layer") return /^\d+$/.test(v) && Number.isSafeInteger(+v);
      return /^\d*\.?\d+$/.test(v) && Number.isFinite(+v) && (!token.name.includes("opacity") || +v <= 1);
    case "cubicBezier": {
      const points = /^cubic-bezier\(([^)]+)\)$/i.exec(v)?.[1].split(",").map(x => x.trim());
      return points?.length === 4 && points.every((x, i) => /^-?\d*\.?\d+$/.test(x) && Number.isFinite(+x) && (i % 2 || (+x >= 0 && +x <= 1)));
    }
    default: return false;
  }
}

function validateSeeds(source: Source, patch: SeedsPatch) {
  if (!record(patch)) throw Error("seeds");
  for (const [group, changes] of Object.entries(patch)) {
    if (group === "density" && (changes === "compact" || changes === "regular")) continue;
    if (!Object.hasOwn(source.seeds, group) || !record(changes)) throw Error(group);
    const original = source.seeds[group as keyof SeedsPatch];
    for (const [key, value] of Object.entries(changes)) {
      const path = group + "." + key;
      if (record(original) && Object.hasOwn(original, key)) {
        if (group === "color" && typeof value === "string" && hex.test(value)) continue;
        if (group === "font" && typeof value === "string" && font.test(value)) continue;
        if (path === "shape.radius" && ["square", "medium", "round"].includes(String(value)) && typeof value === "string") continue;
        if (typeof value === "number" && Number.isFinite(value) &&
          (path === "type.base" ? value >= 10 : path === "type.ratio" ? value > 1 : path === "space.unit" && value >= 1)) continue;
      }
      throw Error(path);
    }
  }
}

/** Preview and Apply must accept exactly the same snapshot, before any files are touched. */
export function tokenDraft(source: Source, edits: Edits, patch: SeedsPatch = {}) {
  validateSeeds(source, patch);
  if (!record(edits)) throw Error("edits");
  const overrides = { ...source.overrides };
  for (const [path, value] of Object.entries(edits)) {
    if (!path.includes(".")) throw Error(path);
    if (value === null) delete overrides[path];
    else if (typeof value === "string" || (record(value) && typeof value.light === "string" &&
      typeof value.dark === "string" && Object.keys(value).length === 2)) overrides[path] = value;
    else throw Error(path);
  }
  const nextSeeds = mergeSeeds(source.seeds, patch);
  const set = generateTokens({ ...source, overrides, seeds: nextSeeds });
  const byPath = new Map(set.semantic.map(token => [token.path, token]));
  for (const path of Object.keys(edits)) {
    const token = byPath.get(path);
    if (!token) throw Error(path);
    if (edits[path] === null) continue;
    const rule = token.editor!;
    if (rule.kind === "internal" || rule.kind === "preview") throw Error(path);
    const legacySplit = typeof source.overrides[path] === "object" || typeof rule.original === "object";
    if (rule.scope !== "mode" && typeof token.ref !== "string" && !legacySplit) throw Error(path);
    // Legacy overrides are readable. Only new links must satisfy today's role and scope.
    for (const mode of ["light", "dark"] as const) {
      const pick = (value: Overrides[string] | undefined) => typeof value === "string" ? value : value?.[mode];
      const raw = pick(token.ref)!;
      const target = /^\{([^}]+)\}$/.exec(raw.trim())?.[1];
      if (!target || raw === pick(source.overrides[path]) || raw === pick(rule.original)) continue;
      if (!rule.targets?.includes(target)) throw Error(path + " → " + target);
    }
    if (!valid(token, token.light) || !valid(token, token.dark)) {
      throw Error(path + " · " + (path.startsWith("spacing.control-") ? "≥ 24px" : token.type));
    }
    if (token.slot) {
      if (token.light !== token.dark || typeof token.ref !== "string") throw Error(path);
      const target = byPath.get(token.ref.slice(1, -1));
      if (target?.slot && target.slot !== token.slot) throw Error(path);
    }
  }
  for (const mode of ["light", "dark"] as const) {
    const sizes = ["sm", "md", "lg"].map(size => byPath.get("spacing.control-" + size)?.[mode]);
    if (sizes.every(v => v !== undefined)) {
      const [sm, md, lg] = sizes.map(v => parseFloat(v));
      if (!(sm >= 24 && sm < md && md < lg)) {
        const keys = Object.keys(edits).filter(path => path.startsWith("spacing.control-"));
        throw Error([keys.join(", "), t().controlOrder].filter(Boolean).join(" · "));
      }
    }
  }
  return { set, overrides, nextSeeds };
}
