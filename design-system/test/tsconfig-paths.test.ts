import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { designSystemImports } from "./modules.ts";

/**
 * `pnpm typecheck` checks effects and recipes through tsconfig.effects.json, whose `paths` stand in for the
 * folders a product installs into. tsconfig `paths` take one `*` per substitution, so they cannot map
 * `@/components/ui/effects/<name>` to `effects/<name>/<name>.ts`: every effect and recipe has its own line.
 * This test fails with the line to add, and when a line points somewhere the tests' module map does not.
 */

const systemDir = resolve(import.meta.dirname, "..");
const tsconfig = readFileSync(join(systemDir, "tsconfig.effects.json"), "utf8").replace(/^\s*\/\/.*$/gm, "");
const paths = (JSON.parse(tsconfig) as { compilerOptions: { paths: Record<string, string[]> } }).compilerOptions.paths;
const { byImport } = designSystemImports(systemDir);
const posix = (p: string) => relative(systemDir, p).replace(/\\/g, "/");

/** What tsconfig `paths` resolve a specifier to: an exact key first, then the longest wildcard prefix. */
function resolvePath(specifier: string): string | undefined {
  let targets = paths[specifier];
  let star = "";
  if (!targets) {
    const key = Object.keys(paths)
      .filter((k) => k.endsWith("*") && specifier.startsWith(k.slice(0, -1)))
      .sort((a, b) => b.length - a.length)[0];
    if (!key) return undefined;
    targets = paths[key];
    star = specifier.slice(key.length - 1);
  }
  for (const t of targets) {
    const base = resolve(systemDir, t.replace("*", star));
    for (const file of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) if (existsSync(file) && statSync(file).isFile()) return file;
  }
  return undefined;
}

/** Every `@/…` import in the files tsconfig.effects.json checks. */
function aliasImports(): { file: string; specifier: string }[] {
  const out: { file: string; specifier: string }[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, e.name);
      if (e.isDirectory()) walk(abs);
      else if (/\.tsx?$/.test(e.name)) for (const m of readFileSync(abs, "utf8").matchAll(/\bfrom\s+["'](@\/[^"']+)["']/g)) out.push({ file: posix(abs), specifier: m[1] });
    }
  };
  for (const folder of ["components/effects", "effects", "recipes"]) if (existsSync(join(systemDir, folder))) walk(join(systemDir, folder));
  return out;
}

describe("tsconfig.effects.json paths", () => {
  it("resolve every alias import in the runtime, effects and recipes to the file the tests use", () => {
    const wrong: string[] = [];
    for (const { file, specifier } of aliasImports()) {
      const want = byImport.get(specifier);
      if (!want) continue; // not an item's module: the import check in `registry build` reports it
      const got = resolvePath(specifier);
      if (!got || resolve(got) !== resolve(want)) {
        wrong.push(`${file} imports ${specifier}: add "${specifier}": ["./${posix(want)}"] to tsconfig.effects.json paths`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("has a line for every effect and recipe", () => {
    const missing = [...byImport]
      .filter(([specifier]) => /^@\/components\/ui\/(effects|recipes)\//.test(specifier))
      .filter(([specifier, file]) => resolvePath(specifier) !== file)
      .map(([specifier, file]) => `"${specifier}": ["./${posix(file)}"]`);
    expect(missing).toEqual([]);
  });
});
