import { existsSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import type { ResolvedConfig } from "../config.js";
import { coreMessages, pick } from "../i18n/index.js";
import { isPageThemeFile, planPageThemes } from "../tokens/page-themes.js";
import { readProjectTokens } from "../tokens/project.js";
import type { FileChange } from "../file-changes.js";
import { sha256 } from "../tokens/source.js";
import { selectSections } from "../templates/sections.js";
import { pagesDir } from "../templates/source.js";
import { readJson, toPosix } from "../util.js";
import type { RegistryIndex, RegistryItem } from "./build.js";
import { dependencyRoles, type DependencyRoles } from "./dependencies.js";
import { BASE_DIR, readLock, type Lockfile } from "./lock.js";
import { commitInstall, installSnapshot } from "./commit.js";
import { canCarryProvenance, lockHash, readProvenance, withProvenance } from "./provenance.js";
import { holdUpdates, templatePartHashes, type ItemUpdate } from "./upgrade-holds.js";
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
  const lib = config.raw.components?.libDir ?? "src/lib";
  return content.replace(/(["'])@\/(components\/ui|lib)\//g, (_, quote, kind) =>
    quote + (kind === "lib" ? "@" + lib.slice(3) : config.components.alias) + "/");
}

/** React hooks and context only run in client components. */
const CLIENT_API = /\b(?:use[A-Z]\w*|createContext)\s*(?:<[^;()]*>)?\(/;

/**
 * With `rsc` on, open a file with `"use client"` when a server component may import it directly and it cannot run
 * there: an item marked `client`, one that calls hooks, and a template's page, which passes handlers to its parts.
 * Lib functions stay unmarked, for a server component may call `cn` and the formatters; a lib .tsx that calls hooks is
 * a shared part (the pause toggle) and is marked like a component.
 */
export function withClientDirective(config: ResolvedConfig, item: RegistryItem, fileType: string, content: string, target = ""): string {
  if (!config.rsc || /^["']use client["']/.test(content)) return content;
  const client = fileType === "registry:page" || (fileType === "registry:ui" && (item.meta.pottery.client || CLIENT_API.test(content))) ||
    ((fileType === "registry:lib" || fileType === "registry:component") && target.endsWith(".tsx") && CLIENT_API.test(content));
  return client ? `"use client";\n\n${content}` : content;
}

/** What an installed item is when it is not a component. */
export type ItemKind = "template" | "effect" | "recipe";

export interface InstallResult {
  /** `kind` is set for a page template, an effect and a recipe. */
  installed: { name: string; files: string[]; kind?: ItemKind }[];
  skipped: { name: string; file: string; reason: string }[];
  dependencies: string[];
  /** Files made from an installed page theme (`pottery/themes.css`, the global stylesheet's import). */
  generated?: string[];
  /** The import the global stylesheet needs, when it could not be added. */
  manualImport?: string;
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
  /** Binds an optional guarded apply to the reviewed inputs and proposed output. */
  revision: string;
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
    blocker?: { code: "local-conflict" | "missing-owner" | "shared-conflict" | "missing-binding"; file: string; owner?: string; dependency?: string; binding?: string };
    dependencies?: DependencyRoles;
    files: InstallFile[];
  }[];
  result: InstallResult;
}

export interface InstallOptions {
  expect?: string;
  overwrite?: boolean;
  minimal?: boolean;
  /** Comma-separated section exports from one template. */
  part?: string;
  /** Explicitly restore omitted stories, including when their original implementation was edited locally. */
  examples?: boolean;
}

/**
 * Where an item's file goes in the project. Components go to the components folder and lib files to
 * src/lib; a page template's files go to the first `preview.pages` folder (templates/README.md), where
 * the dashboard renders the page as it is. That is src/screens in a Next.js project (config.ts).
 * Effects and recipes are components whose targets start with `effects/` and `recipes/`, so they land in
 * `<components.dir>/effects/` and `<components.dir>/recipes/`. A page theme is the project's, beside its own theme.
 */
export function installTarget(config: ResolvedConfig, itemType: string, fileType: string, target: string): string {
  if (fileType === "registry:theme") return toPosix(join("pottery/themes", target));
  if (itemType === "registry:block") return toPosix(join(pagesDir(config.preview.pages), target));
  return toPosix(join(fileType === "registry:lib" ? config.raw.components?.libDir ?? "src/lib" : config.components.dir, target));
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
  if (options.part !== undefined) {
    if (typeof options.part !== "string" || names.length !== 1 || !index.templates?.some(t => t.name === names[0]) || options.examples) {
      throw new Error(pick({ en: "--part needs one template without --examples", ko: "--part에는 템플릿 하나만 지정하고 --examples는 제외하세요" }));
    }
    options = { ...options, minimal: true };
  }
  const { expected, snapshot } = installSnapshot(config.root);
  const lock: Lockfile = readLock(config.root) ?? { registry: { source: "", version: index.version }, components: {} };
  const originalLock = JSON.stringify(lock);
  lock.registry = { source: toPosix(relative(config.root, config.components.registry)), version: index.version };

  const result: InstallResult = { installed: [], skipped: [], dependencies: [] };
  const plan: InstallPlan = { revision: "", version: index.version, mode: options.minimal ? "minimal" : "examples", review: [], items: [], result };
  const dependencies = new Map<string, string[]>();
  // Several templates can ship the same part. Later decisions see earlier planned
  // files exactly as they would on disk, without creating intermediate copies.
  const writes = new Map<string, string>();
  const updates = new Map<string, ItemUpdate>();
  const inputs = new Map<string, string>();
  const shared = templatePartHashes(lock);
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
    const load = (key: string) => readRegistryItem(config.components.registry, index.version, impl, key);
    const partial = options.part !== undefined && name === names[0];
    const item = partial ? selectSections(load(name), options.part!, load) : load(name);
    inputs.set(name, sha256(JSON.stringify(item)));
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
      let content = withClientDirective(config, item, f.type, rewriteImports(normalize(f.content), config), f.target);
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
        // A new template can arrive before a previous owner in the same add. Recognize
        // only its unchanged, tracked part. holdUpdates still checks every absent owner.
        const sharedOriginal = part && f.type === "registry:component" && shared.get(rel) === current;
        const lockedHash = previous?.files[rel] ?? (sharedOriginal ? current : undefined);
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
    // A part the new version ships elsewhere (or not at all) is no longer imported by the page. An unedited copy just
    // stays on disk; a team's edit would silently stop showing.
    if (update.template && !partial) {
      const m = coreMessages().install;
      const folder = pagesDir(config.preview.pages) + "/";
      const shipped = item.files.map((f) => installTarget(config, item.type, f.type, f.target));
      for (const [rel, lockedHash] of Object.entries(previous?.files ?? {})) {
        if (shipped.includes(rel) || !rel.startsWith(folder) || /\.stories\.\w+$/.test(rel)) continue;
        const disk = snapshot(join(config.root, rel));
        if (disk === undefined || lockHash(disk) === lockedHash) continue;
        const to = shipped.find((file) => basename(file) === basename(rel) && !Object.hasOwn(previous!.files, file));
        const reason = options.overwrite ? m.partLeft(rel, to) : m.partMoved(rel, to);
        decisions.push({ file: rel, action: options.overwrite ? "keep" : "review", local: "edited", reason });
        result.skipped.push({ name, file: rel, reason });
        // Once the page has moved on, the old file is the team's own.
        if (options.overwrite) delete files[rel];
        else if (!update.conflict) {
          update.conflict = rel;
          update.moved = reason;
        }
      }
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
    const preview = partial ? previous?.preview : page ? { page, story: installedPath("registry:example"), toast } : undefined;
    lock.components[name] = {
      version: index.version, implementation: impl, maturity: item.meta.pottery.maturity,
      ...(kind ? { kind } : {}), ...(preview ? { preview } : {}), ...(omitted || (partial && previous?.examples) ? { examples: "omitted" } : {}), files,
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
  // A page theme works through the sheet made from it, so both are written, and undone, together.
  const generated: FileChange[] = [];
  if ([...writes.keys()].some(isPageThemeFile)) {
    const themes = planPageThemes(config, readProjectTokens(config.systemDir, config), { planned: writes });
    for (const { abs, before, after, created } of themes.files) generated.push({ abs, before: created ? undefined : before, after });
    if (themes.files.length) result.generated = themes.files.map((f) => f.display);
    if (themes.manualImport) result.manualImport = themes.manualImport;
  }
  result.dependencies = missingDependencies(config.root, result.dependencies);
  // Include every mirror, even if the implementation is already current.
  for (const file of writes.keys()) snapshot(join(config.root, BASE_DIR, file));
  // The receipt must be locale independent. No human messages or raw file contents in the CLI token.
  plan.revision = sha256(JSON.stringify([
    names, plan.mode, options.part, !!options.overwrite, !!options.examples, lock,
    [...expected].map(([abs, text]) => [toPosix(relative(config.root, abs)), text]),
    [...inputs], [...writes], result.dependencies, plan.review, ...(generated.length ? [generated.map((f) => f.after)] : []),
    plan.items.map(item => [item.name, item.blocker, item.files.map(f => [f.action, f.upgrade?.callers])]),
  ]));
  if (options.expect !== undefined && options.expect !== plan.revision) {
    throw new Error(pick({ en: "The installation plan changed. Run add --dry-run again.", ko: "설치 계획이 바뀌었습니다. add --dry-run으로 다시 확인하세요." }));
  }
  return { plan, writes, lock, expected, guard, generated, lockChanged: originalLock !== JSON.stringify(lock) };
}

/** Inspect a fresh plan without writing the project, base copies or lock. */
export function planInstall(config: ResolvedConfig, names: string[], options: InstallOptions = {}): InstallPlan {
  return prepareInstall(config, names, options, true).plan;
}

export function installComponents(config: ResolvedConfig, names: string[], options: InstallOptions = {}): InstallResult {
  // Plan again at application time so an earlier preview can never authorize a later overwrite.
  const { plan, writes, lock, expected, generated, lockChanged } = prepareInstall(config, names, options, options.expect !== undefined);
  commitInstall(config.root, expected, writes, lock, lockChanged, "components", generated);
  return plan.result;
}

/** Apply a renamed copy and its registry dependencies together. Only the copy may be overwritten. */
export function installCopy(
  config: ResolvedConfig, dependencies: string[], files: { rel: string; body: string }[], overwrite = false,
): InstallResult {
  const copies = files.map(({ rel, body }) => {
    const abs = join(config.root, rel);
    return { abs, before: existsSync(abs) ? readFileSync(abs, "utf8") : undefined, after: body };
  });
  const conflicts = files.filter((_, i) => copies[i].before !== undefined);
  if (conflicts.length && !overwrite) throw new Error(coreMessages().install.copyInTheWay(conflicts.map(f => f.rel).join(", ")));

  const { plan, writes, lock, expected, guard, generated, lockChanged } = prepareInstall(config, dependencies, {});
  for (const { rel, body } of files) {
    const problem = guard.problem(rel, body);
    if (problem) throw new Error(problem.reason);
  }
  commitInstall(config.root, expected, writes, lock, dependencies.length > 0 && lockChanged, "copy", [...copies, ...generated]);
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
