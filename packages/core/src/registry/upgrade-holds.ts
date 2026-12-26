import { coreMessages } from "../i18n/index.js";
import type { InstallPlan } from "./install.js";
import type { LockEntry, Lockfile } from "./lock.js";
import type { retainedImports } from "./retained-imports.js";

export interface ItemUpdate {
  previous?: LockEntry;
  template: boolean;
  /** Changes to shared bodies matter here. A provenance header alone creates no dependency. */
  changes: Set<string>;
  conflict?: string;
  /** Why, when the conflict is an edited part the new version no longer ships at that path. */
  moved?: string;
}

/** Capture ownership before the first planned write. New consumers may share an existing
 * page's module, but disagreeing records cannot establish an unchanged original. */
export function templatePartHashes(lock: Lockfile) {
  const hashes = new Map<string, string | undefined>();
  for (const entry of Object.values(lock.components)) {
    if (entry.kind !== "template") continue;
    for (const [file, hash] of Object.entries(entry.files)) {
      hashes.set(file, hashes.has(file) && hashes.get(file) !== hash ? undefined : hash);
    }
  }
  return hashes;
}

/** Shared page modules and missing bindings can both connect otherwise independent upgrades. */
export function holdUpdates(
  updates: Map<string, ItemUpdate>, plan: InstallPlan, lock: Lockfile, writes: Map<string, string>,
  guard: ReturnType<typeof retainedImports>,
) {
  if (!updates.size) return;
  const m = coreMessages().install;
  const owners = new Map<string, Set<string>>();
  const holds = new Map<string, NonNullable<InstallPlan["items"][number]["blocker"]> & { reason: string }>();
  for (const [name, update] of updates) {
    if (update.conflict) {
      const file = update.conflict;
      holds.set(name, { file, code: "local-conflict", reason: update.moved ?? (update.template ? m.templateConflict(file) : m.implementationHold(file)) });
    }
    for (const file of update.changes) {
      if (!owners.has(file)) owners.set(file, new Set());
      owners.get(file)!.add(name);
    }
  }
  // Upgrading just one page must not change a shared module under a different installed page.
  for (const [page, entry] of Object.entries(lock.components)) {
    if (entry.kind !== "template" || updates.has(page)) continue;
    for (const [file, hash] of Object.entries(entry.files)) {
      for (const name of owners.get(file) ?? []) {
        if (lock.components[name]?.files[file] !== hash && !holds.has(name)) {
          holds.set(name, { file, code: "missing-owner", owner: page, reason: m.templateOutside(file, page) });
        }
      }
    }
  }
  // A retained utility can hold a component, which in turn holds a page and its shared parts.
  // Only added or changed callers can introduce new imports. Recheck until no new hold appears.
  const items = new Map(plan.items.map(item => [item.name, item]));
  const checked = new Set<string>();
  do {
    for (const [page] of holds) {
      if (checked.has(page)) continue;
      checked.add(page);
      for (const decision of items.get(page)!.files) guard.keep(decision.file);
      for (const file of updates.get(page)!.changes) {
        for (const name of owners.get(file)!) {
          if (!holds.has(name)) holds.set(name, { file, code: "shared-conflict", owner: page, reason: m.templateShared(file, page) });
        }
      }
    }
    for (const item of plan.items) {
      if (holds.has(item.name)) continue;
      for (const { file, action } of item.files) {
        if (action !== "change" && action !== "add") continue;
        const issue = guard.problem(file, writes.get(file)!);
        if (!issue) continue;
        holds.set(item.name, { file, code: "missing-binding", ...issue });
        break;
      }
    }
  } while (holds.size !== checked.size);
  if (!holds.size) return;

  const kept = new Set<string>();
  for (const item of plan.items) {
    const hold = holds.get(item.name);
    if (!hold) continue;
    const previous = updates.get(item.name)!.previous;
    if (previous) lock.components[item.name] = previous;
    else delete lock.components[item.name];
    const { reason, ...blocker } = hold;
    item.hold = reason;
    item.blocker = blocker;
    const existing = plan.result.skipped.find(s => s.name === item.name && s.file === hold.file);
    if (existing) {
      if (existing.reason !== hold.reason) existing.reason += " " + hold.reason;
    }
    else plan.result.skipped.push({ name: item.name, file: hold.file, reason });
    for (const decision of item.files) {
      kept.add(decision.file);
      writes.delete(decision.file);
      if (decision.action !== "change" && decision.action !== "add") continue;
      decision.action = decision.action === "add" ? "omit" : "keep";
      decision.local = "companion";
      decision.reason = hold.reason;
    }
  }
  plan.result.installed = plan.result.installed.filter(item => !holds.has(item.name));
  // An independent page may have planned only a new header on a shared, unchanged body.
  for (const item of plan.items) {
    if (holds.has(item.name)) continue;
    for (const decision of item.files) {
      if (kept.has(decision.file) && decision.action === "change") decision.action = "keep";
    }
  }
}
