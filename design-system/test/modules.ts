import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { applyClassMap, type ComponentSource } from "@ptry/core";
import type { Plugin } from "vite";
import type { VitestPluginContext } from "vitest/node";

/**
 * Import specifier → source file, for every component, effect and recipe: the paths a product sees once it has
 * installed them (`@/components/ui/button`, `@/components/ui/effects/grain`, `@/lib/utils`, `@/lib/effects`).
 * Components also get the class map file each source is built with.
 */
export function designSystemImports(systemDir: string, implementation = "base-ui"): { byImport: Map<string, string>; classFiles: Map<string, string> } {
  const byImport = new Map<string, string>();
  const classFiles = new Map<string, string>();
  // Effects and recipes have no class maps; design-system/effects/std and /techniques are not items.
  for (const folder of ["components", "effects", "recipes"]) {
    const dir = resolve(systemDir, folder);
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const itemFile = join(dir, entry.name, "registry-item.json");
      if (!entry.isDirectory() || !existsSync(itemFile)) continue;
      const item = JSON.parse(readFileSync(itemFile, "utf8")) as ComponentSource;
      const classFile = join(dir, entry.name, `${item.name}.classes.json`);
      for (const f of item.files) {
        if (f.type === "registry:example" || (f.implementation && f.implementation !== implementation)) continue;
        const abs = join(dir, entry.name, f.path);
        const stem = f.target.replace(/\.[jt]sx?$/, "");
        // A folder's index is imported by the folder's name: `@/lib/effects` is effects/index.ts.
        for (const s of stem.endsWith("/index") ? [stem, stem.slice(0, -"/index".length)] : [stem]) {
          byImport.set(f.type === "registry:lib" ? `@/lib/${s}` : `@/components/ui/${s}`, abs);
        }
        if (folder === "components") classFiles.set(normalize(abs), classFile);
      }
    }
  }
  return { byImport, classFiles };
}

/**
 * Resolve the paths a product sees (`@/components/ui/<name>`, `@/lib/utils`) to this design system's
 * sources, and fill in `cn-*` class placeholders the way `registry build` does. Tests then render what
 * a product would install, without building the registry first.
 */
export function designSystemModules(systemDir: string, implementation = "base-ui"): Plugin {
  const { byImport, classFiles } = designSystemImports(systemDir, implementation);
  /** Class map text for a source file, read fresh: it is part of the module's output. */
  const classText = (id: string): string | undefined => {
    const file = classFiles.get(normalize(id.split("?")[0]));
    if (!file) return undefined;
    return existsSync(file) ? readFileSync(file, "utf8") : "{}";
  };
  return {
    name: "pottery-design-system-modules",
    enforce: "pre",
    // Vitest caches transformed modules by their source text; the class map has to be in the key too,
    // or an edit to <name>.classes.json keeps serving the old classes.
    configureVitest(ctx: VitestPluginContext) {
      ctx.defineCacheKeyGenerator(({ id }) => classText(id) ?? undefined);
    },
    resolveId(source) {
      return byImport.get(source);
    },
    transform(code, id) {
      const text = classText(id);
      if (text === undefined) return undefined;
      const file = classFiles.get(normalize(id.split("?")[0]))!;
      if (existsSync(file)) this.addWatchFile(file);
      return { code: applyClassMap(code, JSON.parse(text) as Record<string, string>, id), map: null };
    },
  } as Plugin;
}

const normalize = (p: string) => resolve(p).replace(/\\/g, "/").toLowerCase();
