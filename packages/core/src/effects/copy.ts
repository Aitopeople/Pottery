import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import type { ResolvedConfig } from "../config.js";
import { installComponents, installTarget, readRegistryIndex, readRegistryItem, type InstallResult } from "../registry/install.js";
import { copyLine } from "../registry/provenance.js";
import { toPosix, writeFileAtomic } from "../util.js";
import { camelCase, pascalCase } from "./source.js";

/**
 * `pottery add effect <from> --as <name>` (effects/README.md, "Writing an effect that is not in the catalog"):
 * a catalog effect copied under a new name as the start of a custom effect. The files are renamed, and so are
 * the effect's `name`, its definition (`grain` → `filmGrain`) and its layer component (`Grain` → `FilmGrain`).
 * The copy is the product's own code: it is not recorded in pottery.lock, and add and update never touch it.
 */

const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Rename an effect in a TypeScript source. Code: the definition and the layer component, as whole
 * identifiers. String literals: the name or the component where it stands alone or as a path segment
 * (`"grain"`, `"./grain"`, a story title's `"Effects/Grain"`). Comments: the layer component only, so prose
 * about grain stays prose. Template literals (the GLSL) are left as they are: shader code never names the effect.
 */
export function renameEffect(source: string, from: string, to: string): string {
  const ids: [RegExp, string][] = [
    [new RegExp(`\\b${escape(pascalCase(from))}\\b`, "g"), pascalCase(to)],
    [new RegExp(`\\b${escape(camelCase(from))}\\b`, "g"), camelCase(to)],
  ];
  const inCode = (text: string) => ids.reduce((t, [re, by]) => t.replace(re, by), text);
  const inComment = (text: string) => text.replace(ids[0][0], ids[0][1]);
  // A path segment: the name itself (`./grain`, `effects/grain`) or the component (a story title, `Effects/Grain`).
  const inString = (text: string) =>
    text.replace(new RegExp(`(^|/)${escape(from)}(?=$|[/.])`, "g"), `$1${to}`).replace(new RegExp(`(^|/)${escape(pascalCase(from))}(?=$|/)`, "g"), `$1${pascalCase(to)}`);

  let out = "";
  let code = "";
  const flush = () => {
    out += inCode(code);
    code = "";
  };
  for (let i = 0; i < source.length; ) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === "/" && (next === "/" || next === "*")) {
      flush();
      const end = next === "/" ? source.indexOf("\n", i) : source.indexOf("*/", i + 2) + 2;
      const stop = end <= 1 || end === -1 ? source.length : end;
      out += inComment(source.slice(i, stop));
      i = stop;
    } else if (ch === '"' || ch === "'" || ch === "`") {
      flush();
      let j = i + 1;
      while (j < source.length && source[j] !== ch && !(ch !== "`" && source[j] === "\n")) j += source[j] === "\\" ? 2 : 1;
      const literal = source.slice(i, j + 1);
      out += ch === "`" ? literal : ch + inString(literal.slice(1, -1)) + ch;
      i = j + 1;
    } else {
      code += ch;
      i++;
    }
  }
  flush();
  return out;
}

export interface CopyEffectResult {
  name: string;
  from: string;
  /** Project-relative paths written. */
  files: string[];
  /** What installing the effect's dependencies (the runtime) did. */
  dependencies: InstallResult;
}

/** Copy the catalog effect `from` into the project as the custom effect `name`. */
export function copyEffect(config: ResolvedConfig, from: string, name: string, options: { overwrite?: boolean } = {}): CopyEffectResult {
  const index = readRegistryIndex(config.components.registry);
  const effects = index.effects ?? [];
  const entry = effects.find((e) => e.name === from);
  if (!entry) throw new Error(`"${from}" is not a catalog effect. Effects: ${effects.map((e) => e.name).join(", ") || "none"}`);
  if (!NAME.test(name)) throw new Error(`The new effect's name must be kebab-case and say what is drawn, e.g. film-grain: ${name}`);
  if (name === from) throw new Error(`--as needs a new name; to install ${from} itself, run pottery add ${from}`);
  const taken = [...index.items, ...(index.templates ?? []), ...effects, ...(index.recipes ?? [])].find((i) => i.name === name);
  if (taken) throw new Error(`"${name}" is already the name of a registry item; pick another, or \`pottery add ${name}\` would mean two things`);

  const impl = config.components.primitives;
  if (!entry.implementations[impl]) throw new Error(`"${from}" has no ${impl} implementation in registry v${index.version}`);
  const item = readRegistryItem(config.components.registry, index.version, impl, from);
  // effects/grain.ts → effects/film-grain.ts, effects/grain.stories.tsx → effects/film-grain.stories.tsx
  const renamed = item.files.map((f) => {
    const base = posix.basename(f.target);
    const target = posix.join(posix.dirname(f.target), base.startsWith(`${from}.`) ? name + base.slice(from.length) : base);
    return { ...f, rel: installTarget(config, item.type, f.type, target) };
  });
  // Nothing is written, not even the runtime, when a file is in the way.
  const inTheWay = renamed.filter((f) => existsSync(join(config.root, f.rel)));
  if (inTheWay.length && !options.overwrite) throw new Error(`${inTheWay.map((f) => f.rel).join(", ")} already exists; pass --overwrite to replace it`);

  const dependencies = item.registryDependencies.length ? installComponents(config, item.registryDependencies) : { installed: [], skipped: [], dependencies: [] };
  const header = copyLine({ name, from, version: index.version, implementation: impl });
  const files: string[] = [];
  for (const f of renamed) {
    const body = renameEffect(f.content.replace(/\r\n/g, "\n"), from, name).replaceAll('"@/components/ui/', `"${config.components.alias}/`);
    const abs = join(config.root, f.rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileAtomic(abs, `${header}\n${body}`);
    files.push(toPosix(f.rel));
  }
  return { name, from, files, dependencies };
}
