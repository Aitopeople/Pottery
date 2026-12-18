import type { ResolvedConfig } from "../config.js";
import { coreMessages } from "../i18n/index.js";
import { moduleReference, parseModule, walk } from "./analysis.js";
import { moduleName, resolveModule, signatures } from "./upgrade.js";

export interface IncomingModule {
  local?: string;
  incoming: string;
}

/** Inspect only the files we would write. A kept helper may support cn but lack a new export
 * used by just one consumer. A module-level dependency graph cannot distinguish the two. */
function references(config: ResolvedConfig, file: string, body: string) {
  const refs = new Map<string, Set<string>>();
  const locals = new Map<string, { keys: Set<string>; name: string }>();
  const ast = parseModule(file, body);
  if (!ast) return refs;
  walk(ast, node => {
    const ref = moduleReference(node);
    if (!ref || typeof ref.source !== "string") return;
    const path = resolveModule(config, file, ref.source);
    if (!path) return;
    const keys = refs.get(path) ?? new Set<string>();
    refs.set(path, keys);
    for (const spec of node.specifiers ?? []) {
      const binding = spec.imported ?? (node.type === "ExportNamedDeclaration" ? spec.local : undefined);
      const name = binding?.name ?? binding?.value ?? (spec.type === "ImportDefaultSpecifier" ? "default" : "*");
      keys.add(name);
      if (node.type === "ImportDeclaration") locals.set(spec.local.name, { keys, name });
    }
    if (!node.specifiers?.length) keys.add("*");
  });
  if (locals.size) walk(ast, node => {
    if (node.type !== "JSXOpeningElement") return;
    const binding = locals.get(node.name.object?.name ?? node.name.name);
    if (!binding) return;
    const name = binding.name === "*" ? node.name.property?.name : binding.name;
    if (!name) return;
    binding.keys.add(name);
    for (const attr of node.attributes) if (attr.name?.name) binding.keys.add(name + "." + attr.name.name);
  });
  return refs;
}

/** Keep the same decision for preview and apply, including transitive omissions. Explicit
 * bindings and known JSX props are evidence. This is not a substitute for a typecheck. */
export function retainedImports(config: ResolvedConfig, modules: Map<string, IncomingModule>) {
  const kept = new Map<string, { file: string; missing?: Set<string> }>();
  const cache = new Map<string, ReturnType<typeof references>>();
  return {
    keep(file: string) {
      const source = modules.get(file);
      const path = moduleName(file);
      if (!source || kept.has(path)) return;
      if (source.local === undefined) {
        kept.set(path, { file });
        return;
      }
      const local = signatures(file, source.local).entries;
      const incoming = signatures(file, source.incoming).entries;
      const missing = new Set([...incoming.keys()].filter(key => !local.has(key)));
      if (missing.size) kept.set(path, { file, missing });
    },
    problem(file: string, body: string) {
      if (!kept.size) return;
      if (!cache.has(file)) cache.set(file, references(config, file, body));
      for (const [path, keys] of cache.get(file)!) {
        const dep = kept.get(path);
        if (!dep) continue;
        const key = dep.missing ? [...keys].find(k => dep.missing!.has(k)) : [...keys][0];
        if (key) return { dependency: dep.file, binding: key, reason: coreMessages().install.dependencyHold(dep.file, key, file) };
      }
    },
  };
}
