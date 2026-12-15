import { existsSync } from "node:fs";
import { join, relative } from "node:path";
import type { ResolvedConfig } from "../config.js";
import { coreMessages } from "../i18n/index.js";
import { sha256 } from "../tokens/source.js";
import { pagesDir } from "../templates/source.js";
import { readJson, toPosix } from "../util.js";
import type { RegistryIndex, RegistryItem } from "./build.js";
import { dependencyRoles, type DependencyRoles } from "./dependencies.js";
import { BASE_DIR, readLock, type Lockfile } from "./lock.js";
import { commitInstall, installSnapshot } from "./commit.js";
import { canCarryProvenance, lockHash, readProvenance, withProvenance } from "./provenance.js";
import { holdUpdates, type ItemUpdate } from "./upgrade-holds.js";
import { retainedImports, type IncomingModule } from "./retained-imports.js";
import { callerTargets, compareUpgrade, inspectCallers, type ReviewSite, type Upgrade } from "./upgrade.js";

export { dependencyRoles, type DependencyRoles } from "./dependencies.js";
export { compactDiff, lineDiff, type DiffLine } from "./diff.js";
export type { ApiChanges, ReviewSite, Upgrade } from "./upgrade.js";

export function readRegistryIndex(registryDir: string): RegistryIndex {
  const file = join(registryDir, "index.json");
  if (!existsSync(file)) throw new Error(`No registry at ${registryDir}. Run \`pottery registry build\` in the design system.`);
  return readJson<RegistryIndex>(file);
}

export function readRegistryItem(registryDir: string, version: string, implementation: string, name: string): RegistryItem {
  const file = join(registryDir, `v${version}`, implementation, `${name}.json`);
  if (!existsSync(file)) throw new Error(`"${name}" has no ${implementation} implementation in registry v${version}`);
  return readJson<RegistryItem>(file);
}

const normalize = (text: string) => text.replace(/\r\n/g, "\n");

/** Rewrite the registry's own import paths to the project's alias. */
export function rewriteImports(content: string, config: ResolvedConfig): string {
  return content.replaceAll('"@/components/ui/', `"${config.components.alias}/`);
}

/** What an installed item is when it is not a component. */
export type ItemKind = "template" | "effect" | "recipe";

export interface InstallResult {
  /** `kind` is set for a page template, an effect and a recipe. */
  installed: { name: string; files: string[]; kind?: ItemKind }[];
  skipped: { name: string; file: string; reason: string }[];
  dependencies: string[];
}

export interface InstallFile {
  file: string;
  action: "add" | "change" | "keep" | "review" | "omit";
  /** Local edits are compared to the recorded hash, not to a possibly damaged base copy. */
  local?: "untracked" | "edited" | "companion";
  base?: "missing" | "invalid" | "verified";
  upstreamChanged?: boolean;
  reason?: string;
  upgrade?: Upgrade;
}

export interface InstallPlan {
  version: string;
  mode: "minimal" | "examples";
  review: ReviewSite[];
  items: {
    name: string;
    requested: boolean;
    /** One shortest path from each requesting root, including shared dependencies. */
    paths: string[][];
    previous?: string;
    /** A conflicting item or a consumer of unavailable exports stays at its previous version. */
    hold?: string;
    dependencies?: DependencyRoles;
    files: InstallFile[];
  }[];
  result: InstallResult;
}

export interface InstallOptions {
  overwrite?: boolean;
  minimal?: boolean;
  /** Explicitly restore omitted stories, including when their original implementation was edited locally. */
  examples?: boolean;
}

/**
 * Where an item's file goes in the project. Components go to the components folder and lib files to
 * src/lib; a page template's files go to the first `preview.pages` folder (templates/README.md), where
 * the dashboard renders the page as it is. Effects and recipes are components whose targets start with
 * `effects/` and `recipes/`, so they land in `<components.dir>/effects/` and `<components.dir>/recipes/`.
 */
export function installTarget(config: ResolvedConfig, itemType: string, fileType: string, target: string): string {
  if (itemType === "registry:block") return toPosix(join(pagesDir(config.preview.pages), target));
  return toPosix(join(fileType === "registry:lib" ? "src/lib" : config.components.dir, target));
}

/**
 * Copy components and page templates (and their registry dependencies) into the project. Each file is recorded in
 * pottery.lock with its hash, and the untouched copy goes to .pottery/base/ as the 3-way diff base.
 * A file the team has edited is never overwritten unless `overwrite` is set.
 */
function prepareInstall(config: ResolvedConfig, names: string[], options: InstallOptions, inspect = false) {
  if (options.minimal && options.examples) throw new Error(coreMessages().install.conflictingModes);
  const index = readRegistryIndex(config.components.registry);
  const impl = config.components.primitives;
  const { expected, snapshot } = installSnapshot(config.root);
  const lock: Lockfile = readLock(config.root) ?? { registry: { source: "", version: index.version }, components: {} };
  const originalLock = JSON.stringify(lock);
  lock.registry = { source: toPosix(relative(config.root, config.components.registry)), version: index.version };

  const result: InstallResult = { installed: [], skipped: [], dependencies: [] };
  const plan: InstallPlan = { version: index.version, mode: options.minimal ? "minimal" : "examples", review: [], items: [], result };
  const dependencies = new Map<string, string[]>();
  // Several templates can ship the same part. Later decisions see earlier planned
  // files exactly as they would on disk, without creating intermediate copies.
  const writes = new Map<string, string>();
  const updates = new Map<string, ItemUpdate>();
  const modules = new Map<string, IncomingModule>();
  const guard = retainedImports(config, modules);
  const queue = [...names];
  const seen = new Set<string>();
  while (queue.length) {
    const name = queue.shift()!;
    if (seen.has(name)) continue;
    seen.add(name);
    const entry =
      index.items.find((i) => i.name === name) ??
      index.templates?.find((i) => i.name === name) ??
      index.effects?.find((i) => i.name === name) ??
      index.recipes?.find((i) => i.name === name);
    if (!entry) {
      const list = (label: string, items?: { name: string }[]) => (items?.length ? `; ${label}: ${items.map((i) => i.name).join(", ")}` : "");
      throw new Error(`Unknown component "${name}". Available: ${index.items.map((i) => i.name).join(", ")}${list("templates", index.templates)}${list("effects", index.effects)}${list("recipes", index.recipes)}`);
    }
    const kind: ItemKind | undefined = "kind" in entry ? entry.kind : undefined;
    const previous = lock.components[name];
    const decisions: InstallFile[] = [];
    const planned: InstallPlan["items"][number] = { name, requested: names.includes(name), paths: [], previous: previous?.version, files: decisions };
    plan.items.push(planned);
    if (!entry.implementations[impl]) {
      const reason = coreMessages().install.noImplementation(impl);
      decisions.push({ file: "", action: "review", reason });
      result.skipped.push({ name, file: "", reason });
      continue;
    }
    const item = readRegistryItem(config.components.registry, index.version, impl, name);
    const roles = dependencyRoles(item);
    planned.dependencies = roles;
    // Keep declaration order by default. For minimal installs include implementation imports
    // previously reached only through an example, even if that direct edge was not declared.
    const children = options.minimal ? [...roles.registry.implementation, ...roles.registry.shared] : item.registryDependencies;
    dependencies.set(name, children);
    queue.push(...children);
    result.dependencies.push(...(options.minimal ? [...roles.packages.implementation, ...roles.packages.shared] : item.dependencies));

    const files: Record<string, string> = { ...previous?.files };
    const update: ItemUpdate = { previous, template: kind === "template", changes: new Set() };
    updates.set(name, update);
    const written: string[] = [];
    const pending: { rel: string; content: string; hash: string; decision: InstallFile }[] = [];
    let blockedUI = false;
    let omitted = false;
    for (const f of item.files) {
      const rel = installTarget(config, item.type, f.type, f.target);
      if (options.minimal && f.type === "registry:example") {
        const tracked = Object.hasOwn(files, rel);
        decisions.push({ file: rel, action: tracked ? "keep" : "omit" });
        if (!tracked) omitted = true;
        continue;
      }
      let content = rewriteImports(normalize(f.content), config);
      if (config.rsc && item.meta.pottery.client && f.type === "registry:ui" && !content.startsWith('"use client"')) {
        content = `"use client";\n\n${content}`;
      }
      // A template's, effect's or recipe's file says where it came from; pottery.lock keeps the hash of the
      // body under that line.
      let hash = sha256(content);
      if (kind && canCarryProvenance(rel)) ({ content, hash } = withProvenance(content, { name, version: index.version, implementation: impl }));
      const abs = join(config.root, rel);
      const disk = snapshot(abs);
      const before = writes.get(rel) ?? disk;
      // Every owner sees the same on-disk baseline, even after another page planned the write.
      const part = f.type !== "registry:example" && update.template;
      if (disk === undefined || lockHash(disk) !== hash) {
        modules.set(rel, { local: disk, incoming: content });
        if (part) update.changes.add(rel);
      }
      const decision: InstallFile = { file: rel, action: before === undefined ? "add" : before === content ? "keep" : "change" };
      decisions.push(decision);
      if (before !== undefined) {
        const current = lockHash(before);
        // Identical shared template parts carry the first installing page's name. A second
        // page owning the same bytes must not change the header back and forth on every run.
        if (kind && current === hash && before !== content) {
          const origin = readProvenance(before);
          if (origin?.version === index.version && origin.implementation === impl && origin.hash === hash.slice(0, 12)) {
            content = before;
            decision.action = "keep";
          }
        }
        const lockedHash = previous?.files[rel];
        const base = toPosix(join(BASE_DIR, rel));
        if (current !== hash) {
          const original = lockedHash === undefined ? undefined : snapshot(join(config.root, base));
          if (lockedHash !== undefined) {
            decision.base = original === undefined ? "missing" : lockHash(original) === lockedHash ? "verified" : "invalid";
            decision.upstreamChanged = hash !== lockedHash;
          }
          if (inspect) decision.upgrade = compareUpgrade(rel, before, content, decision.base === "verified" ? original : undefined);
        }
        if (current !== hash && current !== lockedHash) {
          decision.local = lockedHash === undefined ? "untracked" : "edited";
          if (!options.overwrite) {
            const restoring = options.examples && previous?.examples === "omitted" && lockedHash === hash;
            if (!kind && f.type === "registry:ui" && !restoring) blockedUI = true;
            if (f.type !== "registry:example" && !restoring) {
              guard.keep(rel);
              if (lockedHash !== hash) update.conflict ??= rel;
              else update.changes.delete(rel);
            }
            decision.action = "review";
            const m = coreMessages().install;
            decision.reason = lockedHash === undefined ? m.ownFile
              : decision.base === "verified" ? m.teamEdited(base) : m.unverifiedBase(base);
            result.skipped.push({ name, file: rel, reason: decision.reason });
            // Never claim a project-owned file in the lock.
            if (lockedHash !== undefined) files[rel] = lockedHash;
            continue;
          }
        }
      }
      pending.push({ rel, content, hash, decision });
    }
    // A new story can import props missing from the team's implementation. Keep the component's
    // files, base and lock entry together even when the registry lists its stories first.
    if (blockedUI) {
      for (const { rel, decision } of pending) {
        guard.keep(rel);
        decision.action = decision.action === "add" ? "omit" : "keep";
        decision.local = "companion";
        decision.reason = coreMessages().install.blockedUI;
        result.skipped.push({ name, file: rel, reason: decision.reason });
      }
      continue;
    }
    for (const { rel, content, hash } of pending) {
      writes.set(rel, content);
      files[rel] = hash;
      written.push(rel);
    }
    // Nothing written and nothing installed before: the component is not installed.
    if (!previous && Object.keys(files).length === 0) continue;
    const installedPath = (type: string) => {
      const file = item.files.find(f => f.type === type);
      const rel = file && installTarget(config, item.type, type, file.target);
      return rel && Object.hasOwn(files, rel) ? rel : undefined;
    };
    const page = kind === "template" && installedPath("registry:page");
    const toast = roles.registry.implementation.includes("toast") || roles.registry.shared.includes("toast");
    const preview = page ? { page, story: installedPath("registry:example"), toast } : undefined;
    lock.components[name] = {
      version: index.version, implementation: impl, maturity: item.meta.pottery.maturity,
      ...(kind ? { kind } : {}), ...(preview ? { preview } : {}), ...(omitted ? { examples: "omitted" } : {}), files,
    };
    if (written.length) result.installed.push({ name, files: written, ...(kind ? { kind } : {}) });
  }
  // Include proposed callers in the dry run even when the dependency check holds their writes.
  if (inspect) plan.review = inspectCallers(config, callerTargets(plan.items.flatMap(item => item.files)), writes);
  holdUpdates(updates, plan, lock, writes, guard);
  const byName = new Map(plan.items.map(item => [item.name, item]));
  for (const root of new Set(names)) {
    const reached = new Set([root]);
    const paths = [[root]];
    for (const path of paths) {
      const name = path.at(-1)!;
      byName.get(name)!.paths.push(path);
      for (const child of dependencies.get(name) ?? []) {
        if (reached.has(child)) continue;
        reached.add(child);
        paths.push([...path, child]);
      }
    }
  }
  result.dependencies = missingDependencies(config.root, result.dependencies);
  return { plan, writes, lock, expected, guard, lockChanged: originalLock !== JSON.stringify(lock) };
}

/** Inspect a fresh plan without writing the project, base copies or lock. */
export function planInstall(config: ResolvedConfig, names: string[], options: InstallOptions = {}): InstallPlan {
  return prepareInstall(config, names, options, true).plan;
}

export function installComponents(config: ResolvedConfig, names: string[], options: InstallOptions = {}): InstallResult {
  // Plan again at application time so an earlier preview can never authorize a later overwrite.
  const { plan, writes, lock, expected, lockChanged } = prepareInstall(config, names, options);
  commitInstall(config.root, expected, writes, lock, lockChanged, "components");
  return plan.result;
}

/**
 * The npm dependencies the project still has to install. One it already has is left out, unless the item
 * needs a newer version than the one installed (DatePicker needs a Base UI that exports
 * internals/labelable-provider). Without a package.json every dependency is listed.
 */
export function missingDependencies(root: string, dependencies: string[]): string[] {
  const pkgFile = join(root, "package.json");
  if (!existsSync(pkgFile)) return [...new Set(dependencies)];
  const pkg = readJson<{ dependencies?: Record<string, string>; devDependencies?: Record<string, string> }>(pkgFile);
  const have = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})]);
  return [...new Set(dependencies)].filter((d) => {
    const { name, range } = splitDependency(d);
    if (!have.has(name)) return true;
    const installed = installedVersion(root, name);
    return !!range && !!installed && !satisfiesRange(installed, range);
  });
}

/** `@scope/name@^1.2.0` → name and range; a bare name has no range. */
export function splitDependency(spec: string): { name: string; range?: string } {
  const at = spec.lastIndexOf("@");
  return at > 0 ? { name: spec.slice(0, at), range: spec.slice(at + 1) } : { name: spec };
}

function installedVersion(root: string, name: string): string | undefined {
  const file = join(root, "node_modules", name, "package.json");
  if (!existsSync(file)) return undefined;
  try {
    return readJson<{ version?: string }>(file).version;
  } catch {
    return undefined;
  }
}

/**
 * Whether `version` meets a registry range. Registry items use `^x.y.z`, `~x.y.z`, `>=x.y.z` or an exact
 * version; any other range counts as met, so an unusual range never asks for a needless reinstall.
 */
export function satisfiesRange(version: string, range: string): boolean {
  const parse = (v: string) => /^(\d+)\.(\d+)\.(\d+)/.exec(v)?.slice(1).map(Number);
  const m = /^(\^|~|>=)?\s*(\d+\.\d+\.\d+)$/.exec(range.trim());
  const have = parse(version);
  if (!m || !have) return true;
  const want = parse(m[2])!;
  const cmp = have[0] - want[0] || have[1] - want[1] || have[2] - want[2];
  if (cmp < 0) return false;
  if (m[1] === ">=") return true;
  if (m[1] === "~") return have[0] === want[0] && have[1] === want[1];
  if (m[1] === "^") return want[0] > 0 ? have[0] === want[0] : have[1] === want[1];
  return cmp === 0;
}
