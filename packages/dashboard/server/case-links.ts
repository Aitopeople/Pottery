import { existsSync, readFileSync } from "node:fs";
import { join, posix, resolve, sep } from "node:path";
import { readContract, readLock, readRegistryIndex, readRegistryItem, sha256, type LockEntry, type ResolvedConfig, type VerificationCase, type VerificationCheck } from "@ptry/core";
import { verificationFingerprint } from "./verify-history.js";

/** A shared input revision for the whole selection. Unknown inputs never inherit a pass. */
export function evidenceStamp(config: Pick<ResolvedConfig, "root" | "systemDir">) {
  try { return verificationFingerprint(config, { purpose: "case-view" }, []); }
  catch { return undefined; }
}

/** A history record belongs to the tested code, flow and expectation. */
export function caseSource(root: string, entry: LockEntry | undefined, row: VerificationCase, stamp?: string) {
  if (!entry) return;
  const paths = Object.keys(entry.files).sort();
  const files = [];
  for (const path of paths) {
    const file = resolve(root, path);
    if (!file.startsWith(resolve(root) + sep) || !existsSync(file)) return;
    files.push([path, sha256(readFileSync(file, "utf8"))]);
  }
  return sha256(JSON.stringify([entry.version, entry.implementation, files, row, stamp]));
}

export interface CaseLink {
  source?: string;
  id: string;
  kind: string;
  targets: string[];
  expected: string;
  checks?: VerificationCheck[];
  localTargets?: string[];
}

/** Fixture-specific counts, wording and geometry only apply to the installed example.
 * Keep the user's changed composition runnable under ordinary accessibility checks. */
export function localFixture(root: string, file: string, digest: string) {
  const path = resolve(root, file);
  if (!path.startsWith(resolve(root) + sep) || !existsSync(path)) return true;
  const content = readFileSync(path, "utf8");
  return sha256(content) !== digest && sha256(content.replace(/\r\n/g, "\n")) !== digest;
}

export function installedTargets(files: string[], targets: string[]) {
  return targets.flatMap(target => {
    const [name, symbol] = target.split("::");
    return files.filter(path => posix.basename(path) === name).map(path => path + "::" + symbol);
  });
}

/** Only the installed owner's exact file can witness a registry case. Local previews stay runnable. */
export function caseLinks(config: ResolvedConfig, selected: string[], sourceFiles: string[] = [],
  options?: { plan?: boolean; stamp?: string | null; caseId?: string }): CaseLink[] {
  const lock = readLock(config.root);
  const registry = config.components.registry;
  if (!lock || !existsSync(join(registry, "index.json"))) return [];
  const index = readRegistryIndex(registry);
  const wanted = new Set(selected);
  const changed = new Set(sourceFiles);
  const links: CaseLink[] = [];
  let stamp = options?.stamp;
  for (const item of [...index.items, ...index.recipes ?? [], ...index.effects ?? []]) {
    if (options?.caseId && !options.caseId.startsWith(item.name + ".")) continue;
    const entry = lock.components[item.name];
    if (!entry || !Object.hasOwn(item.implementations, entry.implementation)) continue;
    const files = Object.keys(entry.files);
    const relevant = files.filter(file => /\.stories\.[jt]sx$/.test(file) && selected.some(id => id.startsWith(file + "::")));
    // Changed helpers can have named tests and no public previews.
    if (!relevant.length && !files.some(file => changed.has(file))) continue;
    const built = readRegistryItem(registry, index.version, entry.implementation, item.name);
    const contract = readContract(built.meta.pottery.contract);
    if (!contract) continue;
    if (stamp === undefined) stamp = options?.plan ? null : evidenceStamp(config) ?? null;
    const bind = (targets: string[]) => installedTargets(relevant, targets).filter(id => wanted.has(id));
    const local = relevant.filter(file => localFixture(config.root, file, entry.files[file]));
    for (const row of contract.verificationCases) {
      if (options?.caseId && options.caseId !== row.id) continue;
      const e = row.evidence;
      const targets = e.kind === "unit" ? [] : bind(e.targets);
      const checks = row.checks?.map(check => ({ ...check, targets: bind(check.targets) }));
      const localTargets = targets.filter(t => local.some(f => t.startsWith(f + "::")));
      if (targets.length || e.kind === "unit" || !e.targets.length || (!relevant.length && checks?.some(c => c.method === "unit")))
        links.push({ id: row.id, kind: e.kind, targets, expected: row.expected, checks,
          ...(localTargets.length && { localTargets }),
          source: stamp ? caseSource(config.root, entry, row, stamp) : undefined });
    }
  }
  return links;
}
