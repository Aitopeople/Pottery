import { posix } from "node:path";
import type { RegistryItem, RegistryFeature } from "./build.js";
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
  posix.join(file.type === "registry:lib" ? "@/lib" : "@/components/ui", file.target);

/** Resolve prerequisite order once for both installation and import validation. */
export function featureClosure(features: Record<string, RegistryFeature>, requested: string[]) {
  const selected = new Set<string>();
  const visiting = new Set<string>();
  function visit(id: string) {
    if (selected.has(id)) return;
    if (!Object.hasOwn(features, id)) throw Error(`Unknown feature "${id}". Available: ${Object.keys(features).join(", ")}`);
    if (visiting.has(id)) throw Error("Circular feature dependency: " + [...visiting, id].join(" → "));
    visiting.add(id);
    features[id]!.requires?.forEach(visit);
    visiting.delete(id);
    selected.add(id);
  }
  requested.forEach(visit);
  return [...selected];
}

function featureFiles(item: RegistryItem, features: Record<string, RegistryFeature>) {
  const owners = new Map<string, string>();
  for (const [id, feature] of Object.entries(features)) {
    featureClosure(features, [id]);
    for (const host of feature.providers ?? []) {
      if (!features[host] || host === id) throw Error(`Invalid provider ${host} for ${item.name}.${id}`);
    }
    for (const capability of feature.capabilities) {
      if (!item.meta.pottery.contract?.capabilities.some(c => c.id === capability)) {
        throw Error(`${item.name}.${id} references unknown capability ${capability}`);
      }
    }
    if (!feature.files.length) throw Error("Empty feature: " + id);
    for (const target of feature.files) {
      const file = item.files.find(f => f.target === target && f.type !== "registry:example");
      if (!file || owners.has(stem(pathOf(item, file)))) throw Error("Missing or duplicate feature file: " + target);
      owners.set(stem(pathOf(item, file)), id);
    }
  }
  return owners;
}

export function selectedRoles(item: RegistryItem, selected: string[]): DependencyRoles {
  const roles = dependencyRoles(item);
  const features = item.meta.pottery.features!;
  function filter(kind: keyof DependencyRoles) {
    const optional = new Set(Object.values(features).flatMap(f => f[kind] ?? []));
    for (const id of selected) for (const name of features[id]![kind] ?? []) optional.delete(name);
    const keep = (name: string) => !optional.has(name);
    const { implementation, shared, examples } = roles[kind];
    return { implementation: implementation.filter(keep), shared: shared.filter(keep), examples };
  }
  return { registry: filter("registry"), packages: filter("packages") };
}

/** Resolve actual modules after implementation selection. A dependency
 * imported through another declaration can still be essential after the story edges are removed. */
export function classifyDependencies(items: RegistryItem[]) {
  const owners = new Map<string, string>();
  for (const item of items) {
    for (const file of item.files) owners.set(stem(pathOf(item, file)), item.name);
  }
  for (const item of items) {
    const features = item.meta.pottery.features;
    const featureByPath = features && featureFiles(item, features);
    const costs = new Map<string, Set<string>>();
    const ownModules = new Set(item.files.map(file => stem(pathOf(item, file))));
    const implementation = new Set<string>();
    const examples = new Set<string>();
    const registry = new Set(item.registryDependencies);
    let uncertain = false;
    for (const file of item.files) {
      const example = file.type === "registry:example";
      const uses = example ? examples : implementation;
      const part = featureByPath?.get(stem(pathOf(item, file))) ?? "";
      const direct = example ? new Set<string>() : costs.get(part) ?? new Set<string>();
      if (!example) costs.set(part, direct);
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
        const target = featureByPath?.get(id);
        if (!example && target && (!part || !featureClosure(features!, [part]).includes(target))) {
          throw Error(`${file.target} requires undeclared feature ${target}`);
        }
        const owner = owners.get(id);
        if (owner && !ownModules.has(id)) {
          registry.add(owner);
          uses.add("registry:" + owner);
          direct.add("registry:" + owner);
        }
        for (const spec of item.dependencies) {
          const at = spec.lastIndexOf("@");
          const name = at > 0 ? spec.slice(0, at) : spec;
          if (source === name || source.startsWith(name + "/")) {
            uses.add("package:" + spec);
            direct.add("package:" + spec);
          }
        }
      });
    }
    for (const [id, feature] of Object.entries(features ?? {})) {
      const inherited = featureClosure(features!, feature.requires ?? []);
      if (feature.standalone) {
        // A dependency shared with the base also has to be installed without the base.
        const direct = [...costs.get(id) ?? []];
        feature.standalone.registry = direct.filter(k => k.startsWith("registry:")).map(k => k.slice(9));
        feature.standalone.packages = direct.filter(k => k.startsWith("package:")).map(k => k.slice(8));
      }
      const own = [...costs.get(id) ?? []].filter(edge => !costs.get("")?.has(edge) && !inherited.some(key => costs.get(key)?.has(edge)));
      feature.packages = own.filter(edge => edge.startsWith("package:")).map(edge => edge.slice(8));
      feature.registry = own.filter(edge => edge.startsWith("registry:")).map(edge => edge.slice(9));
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

/** Only trim the bundled helper library when every implementation import can be resolved. */
export function usedHelpers(callers: RegistryItem[], utils: RegistryItem) {
  const helpers = new Map(utils.files.map(f => [stem(pathOf(utils, f)), f]));
  const pending = callers.flatMap(item => item.files.filter(f => f.type !== "registry:example").map(file => ({ item, file })));
  const used = new Set<string>();
  let uncertain = false;
  for (const { item, file } of pending) {
    const ast = parseModule(file.target, file.content);
    if (!ast) return;
    walk(ast, node => {
      const ref = moduleReference(node);
      if (!ref) return;
      const spec = ref.source;
      if (!spec || typeof spec !== "string") { uncertain = true; return; }
      const id = stem(spec.startsWith(".") ? posix.join(posix.dirname(pathOf(item, file)), spec) : spec);
      if (!id.startsWith("@/lib/") && id !== "@/lib") return;
      const helper = helpers.get(id);
      if (!helper) { uncertain = true; return; }
      if (used.has(helper.target)) return;
      used.add(helper.target);
      pending.push({ item: utils, file: helper });
    });
    if (uncertain) return;
  }
  // A declared edge with no visible imports may depend on registration side effects.
  return used.size ? used : undefined;
}
