import { existsSync, mkdirSync, readFileSync, realpathSync, unlinkSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import postcss from "postcss";
import type { ResolvedConfig } from "../config.js";
import { parseJson, stripBom, toPosix, writeFileAtomic } from "../util.js";
import { assertUntouched, HandEditedError } from "./build.js";
import { renderProjectCss } from "./css.js";
import { generateTokens } from "./generate.js";
import { fileHash, mergeSeeds, readTokenSource, sha256, type TokenSource } from "./source.js";
import type { Overrides, SeedsPatch } from "./types.js";

export const PROJECT_THEME = "pottery/theme.json";
const CSS = "pottery/theme.css";
interface Theme {
  version: 1;
  seeds: SeedsPatch;
  overrides: Record<string, Overrides[string] | null>;
}

export function usesProjectTheme(config?: ResolvedConfig): config is ResolvedConfig & { raw: { system: { package: string } } } {
  return !!config?.raw.system.package && !config.raw.system.source;
}

export function projectThemeHash(config: ResolvedConfig) {
  return sha256([PROJECT_THEME, CSS, config.styles.global].map(rel => fileHash(resolve(config.root, rel)) ?? "-").join("|"));
}

function importsTheme(params: string, global: string, root: string) {
  const match = params.match(/^(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s)]+))/i);
  const path = match?.[1] ?? match?.[2] ?? match?.[3];
  return !!path && resolve(dirname(global), path) === join(root, CSS);
}

/** A project that never used the editor needs no theme. Orphaned imports are different. */
export function projectThemeState(config: ResolvedConfig) {
  if (existsSync(join(config.root, PROJECT_THEME))) return "configured";
  if (existsSync(join(config.root, CSS))) return "missing-source";
  const global = resolve(config.root, config.styles.global);
  if (!existsSync(global)) return "absent";
  const css = postcss.parse(stripBom(readFileSync(global, "utf8")));
  return css.nodes.some(n => n.type === "atrule" && n.name === "import" && importsTheme(n.params, global, config.root))
    ? "missing-source" : "absent";
}

export function readProjectTokens(systemDir: string, config?: ResolvedConfig, snapshot?: string): TokenSource {
  const base = readTokenSource(systemDir);
  if (!usesProjectTheme(config)) return base;
  const file = join(config.root, PROJECT_THEME);
  const text = snapshot ?? (existsSync(file) ? readFileSync(file, "utf8") : undefined);
  if (text === undefined) return base;
  const theme = parseJson<Theme>(text, file);
  if (theme?.version !== 1 || !theme.seeds || !theme.overrides) throw Error(PROJECT_THEME);
  const overrides = { ...base.overrides };
  for (const [key, value] of Object.entries(theme.overrides)) {
    if (value === null) delete overrides[key];
    else overrides[key] = value;
  }
  return { ...base, overrides, seeds: mergeSeeds(base.seeds, theme.seeds) };
}

function changes(base: TokenSource, next: TokenSource): Theme {
  const seeds: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(next.seeds)) {
    const original = base.seeds[key as keyof typeof base.seeds];
    if (JSON.stringify(original) === JSON.stringify(value)) continue;
    seeds[key] = typeof value === "object" && typeof original === "object"
      ? Object.fromEntries(Object.entries(value).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify((original as Record<string, unknown>)[k])))
      : value;
  }
  const overrides: Theme["overrides"] = {};
  for (const key of new Set([...Object.keys(base.overrides), ...Object.keys(next.overrides)])) {
    if (JSON.stringify(base.overrides[key]) !== JSON.stringify(next.overrides[key])) overrides[key] = next.overrides[key] ?? null;
  }
  return { version: 1, seeds, overrides };
}

export interface ThemeFile {
  display: string;
  abs: string;
  before: string;
  after: string;
  created: boolean;
}

/** Preview exactly the project files Apply will write, including the import for existing projects. */
export function projectThemePlan(config: ResolvedConfig, next: TokenSource, force = false) {
  if (!usesProjectTheme(config)) throw Error(PROJECT_THEME);
  const base = readTokenSource(config.systemDir);
  const set = generateTokens(next);
  const files: ThemeFile[] = [];
  function plan(abs: string, make: (before: string) => string) {
    const created = !existsSync(abs);
    let ancestor = abs;
    while (!existsSync(ancestor)) ancestor = dirname(ancestor);
    const actual = toPosix(relative(realpathSync(config.root), realpathSync(ancestor)));
    if (actual === ".." || actual.startsWith("../") || /^(?:[A-Za-z]:|\/)|(?:^|\/)node_modules(?:\/|$)/i.test(actual)) throw Error(abs);
    const before = created ? "" : readFileSync(abs, "utf8");
    const after = make(before);
    if (before !== after) files.push({ display: toPosix(relative(config.root, abs)), abs, before, after, created });
  }
  plan(join(config.root, PROJECT_THEME), () => JSON.stringify(changes(base, next), null, 2) + "\n");
  plan(join(config.root, CSS), before => {
    if (!force && before) {
      if (!/^\/\* pottery:generated sha256=[a-f0-9]{64} \*\//.test(before)) throw new HandEditedError(CSS);
      assertUntouched(config.root, CSS);
    }
    const body = renderProjectCss(generateTokens(base), set);
    return "/* pottery:generated sha256=" + sha256(body) + " */\n" + body;
  });
  const global = resolve(config.root, config.styles.global);
  const rel = toPosix(relative(config.root, global));
  if (rel.startsWith("../") || /^(?:[A-Za-z]:|\/|node_modules\/)/.test(rel) || [CSS, PROJECT_THEME].includes(rel)) throw Error(config.styles.global);
  plan(global, before => {
    const path = toPosix(relative(dirname(global), join(config.root, CSS)));
    const url = path.startsWith(".") ? path : "./" + path;
    const text = stripBom(before);
    const css = postcss.parse(text);
    const imports = css.nodes.filter(n => n.type === "atrule" && n.name === "import");
    const last = imports.at(-1);
    if (imports.some(n => n.type === "atrule" && importsTheme(n.params, global, config.root))) return before;
    if (!last) throw Error(config.styles.global + " · @import");
    const offset = last.source!.end!.offset + before.length - text.length;
    const prefix = before.slice(0, offset);
    const eol = before.includes("\r\n") ? "\r\n" : "\n";
    return prefix + (prefix.endsWith(";") ? "" : ";") + eol + '@import "' + url + '";' + before.slice(offset);
  });
  return { files, set, contrastFailures: set.contrast.filter(c => !c.pass) };
}

export function applyThemePlan(files: ThemeFile[]) {
  const saved: ThemeFile[] = [];
  try {
    for (const file of files) {
      mkdirSync(dirname(file.abs), { recursive: true });
      writeFileAtomic(file.abs, file.after);
      saved.push(file);
    }
  } catch (error) {
    for (const f of saved.reverse()) {
      if (f.created) unlinkSync(f.abs);
      else writeFileAtomic(f.abs, f.before);
    }
    throw error;
  }
}
