import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { applyClassMap, type ComponentSource } from "@pottery/core";
import type { Plugin } from "vite";
import type { VitestPluginContext } from "vitest/node";

/**
 * Resolve the paths a product sees (`@/components/ui/<name>`, `@/lib/utils`) to this design system's
 * sources, and fill in `cn-*` class placeholders the way `registry build` does. Tests then render what
 * a product would install, without building the registry first.
 */
export function designSystemModules(systemDir: string, implementation = "base-ui"): Plugin {
  const componentsDir = resolve(systemDir, "components");
  /** Import specifier → source file, and source file → the class map file it is built with. */
  const byImport = new Map<string, string>();
  const classFiles = new Map<string, string>();
  for (const entry of readdirSync(componentsDir, { withFileTypes: true })) {
    const itemFile = join(componentsDir, entry.name, "registry-item.json");
    if (!entry.isDirectory() || !existsSync(itemFile)) continue;
    const item = JSON.parse(readFileSync(itemFile, "utf8")) as ComponentSource;
    const classFile = join(componentsDir, entry.name, `${item.name}.classes.json`);
    for (const f of item.files) {
      if (f.type === "registry:example" || (f.implementation && f.implementation !== implementation)) continue;
      const abs = join(componentsDir, entry.name, f.path);
      const stem = f.target.replace(/\.[jt]sx?$/, "");
      byImport.set(f.type === "registry:lib" ? `@/lib/${stem}` : `@/components/ui/${stem}`, abs);
      classFiles.set(normalize(abs), classFile);
    }
  }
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
