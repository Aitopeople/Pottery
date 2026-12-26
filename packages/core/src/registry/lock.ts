import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { StampCache } from "../cache.js";
import { writeJsonPreserving } from "../tokens/source.js";
import { readJson } from "../util.js";
import { lockHash } from "./provenance.js";

export const LOCK_FILE = "pottery.lock";
export const BASE_DIR = ".pottery/base";

export interface LockEntry {
  version: string;
  implementation: string;
  maturity?: string;
  /**
   * A page template (`pottery add list-page`), a catalog effect or a recipe; absent for a component. Recorded
   * the same way otherwise.
   */
  kind?: "template" | "effect" | "recipe";
  /** Explicitly omitted by a minimal install, as distinct from a lost or edited file. */
  examples?: "omitted";
  /** Installed entry points, independent of the currently available registry version. */
  preview?: { page: string; story?: string; toast?: boolean };
  /**
   * Project-relative path → sha256 of the file as installed. A template file's provenance line
   * (registry/provenance.ts) is left out of the hash, so the line's own short hash is this one's start.
   */
  files: Record<string, string>;
}

export interface Lockfile {
  registry: { source: string; version: string };
  /** Components, page templates, effects and recipes (all but components carry `kind`). */
  components: Record<string, LockEntry>;
  /** Agent skills installed by `pottery skills add` or `pottery init` (see skills/install.ts). */
  skills?: Record<string, { version: string; files: Record<string, string> }>;
}

export function readLock(root: string): Lockfile | undefined {
  const file = join(root, LOCK_FILE);
  return existsSync(file) ? readJson<Lockfile>(file) : undefined;
}

export function sortedLock(lock: Lockfile) {
  return { ...lock, components: Object.fromEntries(Object.entries(lock.components).sort(([a], [b]) => a.localeCompare(b))) };
}

export function writeLock(root: string, lock: Lockfile): void {
  writeJsonPreserving(join(root, LOCK_FILE), sortedLock(lock));
}

export interface ComponentStatus {
  name: string;
  entry: LockEntry;
  /** Files whose content (without a provenance line) no longer matches the installed hash. */
  modified: string[];
  missing: string[];
}

// Hashing every installed file on each dashboard state request cost ~70 ms; hash a file again only
// when its stamp changes.
const installedHashes = new StampCache<string>();

export function componentStatus(root: string, lock: Lockfile): ComponentStatus[] {
  return Object.entries(lock.components).map(([name, entry]) => {
    const modified: string[] = [];
    const missing: string[] = [];
    for (const [rel, hash] of Object.entries(entry.files)) {
      const file = join(root, rel);
      if (!existsSync(file)) missing.push(rel);
      else if (installedHashes.get(file, () => lockHash(readFileSync(file, "utf8"))) !== hash) modified.push(rel);
    }
    return { name, entry, modified, missing };
  });
}

/**
 * Files of installed components, effects and recipes: design-system code, which Drift checks as such. A page
 * template's files are left out: once installed the page is the product's own code, checked like any other page.
 */
export function installedFiles(lock: Lockfile | undefined): Set<string> {
  return new Set(Object.values(lock?.components ?? {}).flatMap((c) => (c.kind === "template" ? [] : Object.keys(c.files))));
}
