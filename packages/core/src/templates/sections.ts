import { posix } from "node:path";
import { pick } from "../i18n/index.js";
import { moduleReference, parseModule, walk } from "../registry/analysis.js";
import type { RegistryItem } from "../registry/build.js";
import { dependencyRoles, pathOf, stem } from "../registry/dependencies.js";

/** Slice the already-rewritten registry graph. A section never pulls in a page or story. */
export function selectSections(item: RegistryItem, selection: string, load: (name: string) => RegistryItem): RegistryItem {
  const files = item.files.filter(f => f.type === "registry:component");
  const parts = item.meta.pottery.template?.parts ?? {};
  const entries = files.filter(f => f.target.endsWith(".tsx") && f.target.includes("/parts/")
    && Object.hasOwn(parts, posix.basename(f.target, ".tsx")));
  const wanted = new Set(selection.split(",").map(name => name.trim()));
  const selected = new Set<RegistryItem["files"][number]>();
  for (const name of wanted) {
    const matches = entries.filter(f => posix.basename(f.target, ".tsx") === name);
    if (matches.length !== 1 || !/^[A-Z]\w*$/.test(name)) {
      const list = entries.map(f => posix.basename(f.target, ".tsx")).join(", ");
      throw new Error(pick({ en: `Choose a section of ${item.name}: ${list}`, ko: `${item.name}에서 사용할 구획을 선택하세요: ${list}` }));
    }
    selected.add(matches[0]);
  }

  const owners = new Map<string, string>();
  const registry = new Set<string>();
  const packages = new Set<string>();
  // A shared library (format, theme-image, etc.) need not have the same name as its file.
  const roles = dependencyRoles(item).registry;
  const queue = new Set([...roles.implementation, ...roles.shared]);
  for (const name of queue) {
    const dep = load(name);
    if (dep.type === "registry:block") continue;
    for (const file of dep.files) if (file.type !== "registry:example") owners.set(stem(pathOf(dep, file)), name);
    for (const child of dep.registryDependencies) queue.add(child);
  }
  for (const file of selected) {
    const fail = (ref: string) => new Error(pick({
      en: `Cannot isolate ${file.target}: unresolved dependency ${ref}`,
      ko: `${file.target} 구획의 의존성을 확인할 수 없습니다: ${ref}`,
    }));
    const ast = parseModule(file.target, file.content);
    if (!ast) throw fail(file.target);
    walk(ast, node => {
      const ref = moduleReference(node);
      if (!ref) return;
      const source = ref.source;
      if (typeof source !== "string") throw fail("import()");
      if (source.startsWith(".")) {
        const path = stem(posix.join(posix.dirname(file.target), source));
        const matches = files.filter(f => stem(f.target) === path);
        if (matches.length !== 1) throw fail(source);
        selected.add(matches[0]);
      } else if (source.startsWith("@/")) {
        const owner = owners.get(stem(source));
        if (!owner) throw fail(source);
        registry.add(owner);
      } else {
        for (const spec of item.dependencies) {
          const name = spec.lastIndexOf("@") > 0 ? spec.slice(0, spec.lastIndexOf("@")) : spec;
          if (source === name || source.startsWith(name + "/")) packages.add(spec);
        }
      }
    });
  }
  return {
    ...item, files: [...selected], registryDependencies: [...registry], dependencies: [...packages],
    meta: { pottery: { ...item.meta.pottery, dependencyRoles: undefined } },
  };
}
