import { posix } from "node:path";
import type { RegistryItem } from "./build.js";
import { moduleReference, parseModule, walk } from "./analysis.js";

interface Groups {
  implementation: string[];
  examples: string[];
  shared: string[];
}

export interface DependencyRoles {
  registry: Groups;
  packages: Groups;
}

const required = (names: string[]): Groups => ({ implementation: names, examples: [], shared: [] });

/** Older registries did not distinguish examples. Keep their entire dependency graph. */
export function dependencyRoles(item: RegistryItem): DependencyRoles {
  return item.meta.pottery.dependencyRoles ?? { registry: required(item.registryDependencies), packages: required(item.dependencies) };
}

export const stem = (file: string) => file.replace(/\.[cm]?[jt]sx?$/, "").replace(/\/index$/, "");
export const pathOf = (item: RegistryItem, file: RegistryItem["files"][number]) =>
  posix.join(item.type === "registry:block" ? "pages" : file.type === "registry:lib" ? "@/lib" : "@/components/ui", file.target);

/** Resolve actual modules after template rewriting and implementation selection. A dependency
 * imported through another declaration can still be essential after the story edges are removed. */
export function classifyDependencies(items: RegistryItem[]) {
  const owners = new Map<string, string>();
  for (const item of items) {
    for (const file of item.files) owners.set(stem(pathOf(item, file)), item.name);
  }
  for (const item of items) {
    // A shared template part can ship in several items. Importing a part shipped
    // here must not install every other page that happens to share that path.
    const ownModules = new Set(item.files.map(file => stem(pathOf(item, file))));
    const implementation = new Set<string>();
    const examples = new Set<string>();
    const registry = new Set(item.registryDependencies);
    let uncertain = false;
    for (const file of item.files) {
      const example = file.type === "registry:example";
      const uses = example ? examples : implementation;
      const ast = parseModule(file.target, file.content);
      if (!ast) {
        if (!example) uncertain = true;
        continue;
      }
      walk(ast, node => {
        const ref = moduleReference(node);
        if (!ref) return;
        const source = ref.source;
        if (!source || typeof source !== "string") {
          if (!example) uncertain = true;
          return;
        }
        const path = source.startsWith(".") ? posix.join(posix.dirname(pathOf(item, file)), source) : source;
        const id = stem(path);
        const owner = owners.get(id);
        if (owner && !ownModules.has(id)) {
          registry.add(owner);
          uses.add("registry:" + owner);
        }
        for (const spec of item.dependencies) {
          const at = spec.lastIndexOf("@");
          const name = at > 0 ? spec.slice(0, at) : spec;
          if (source === name || source.startsWith(name + "/")) uses.add("package:" + spec);
        }
      });
    }
    const group = (names: Iterable<string>, prefix: string) => {
      const out = required([]);
      for (const name of names) {
        const id = prefix + name;
        if (!examples.has(id)) out.implementation.push(name);
        else if (uncertain || implementation.has(id)) out.shared.push(name);
        else out.examples.push(name);
      }
      return out;
    };
    item.meta.pottery.dependencyRoles = { registry: group(registry, "registry:"), packages: group(item.dependencies, "package:") };
  }
}
