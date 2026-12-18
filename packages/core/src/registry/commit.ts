import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { coreMessages } from "../i18n/index.js";
import { FileChangedError, IncompleteRollbackError, type FileChange } from "../file-changes.js";
import { toPosix } from "../util.js";
import { formatJsonPreserving } from "../tokens/source.js";
import { commitRecoverable } from "./recovery.js";
import { BASE_DIR, LOCK_FILE, sortedLock, type Lockfile } from "./lock.js";

const readOptional = (path: string) => existsSync(path) ? readFileSync(path, "utf8") : undefined;

/** Include unchanged inputs and the lock in the same read set as files we intend to write. */
export function installSnapshot(root: string) {
  const expected = new Map<string, string | undefined>();
  function snapshot(path: string) {
    if (!expected.has(path)) expected.set(path, readOptional(path));
    return expected.get(path);
  }
  snapshot(join(root, LOCK_FILE));
  return { expected, snapshot };
}

/** Stage mirrored source/base pairs. An explicit undefined removes a previously managed file. */
export function commitInstall(
  root: string,
  expected: Map<string, string | undefined>,
  writes: ReadonlyMap<string, string | undefined>,
  lock: Lockfile,
  lockChanged: boolean,
  scope: "components" | "skills" | "copy",
  copies: readonly FileChange[] = [],
) {
  const changes = new Map<string, string | undefined>();
  for (const [rel, content] of writes) {
    for (const abs of [join(root, rel), join(root, BASE_DIR, rel)]) {
      if (!expected.has(abs)) expected.set(abs, readOptional(abs));
      const before = expected.get(abs);
      // Skill hashes normalize CRLF. Keep either copy's own line endings if it already matches.
      if (scope === "skills" && before?.replace(/\r\n/g, "\n") === content) continue;
      if (before !== content) changes.set(abs, content);
    }
  }
  const files = Array.from(expected, ([abs, before]) => ({ abs, before, after: changes.has(abs) ? changes.get(abs) : before }));
  try {
    // A project-owned copy participates in rollback, but has neither a base nor a lock entry.
    const lockFile = files.find(f => f.abs === join(root, LOCK_FILE));
    if (!lockFile || changes.has(lockFile.abs)) throw new Error("Invalid installation lock target");
    if (lockChanged) lockFile.after = formatJsonPreserving(lockFile.before, sortedLock(lock));
    // Commit the lock last. A crash before the completion marker still has a recoverable lock image.
    commitRecoverable(root, [...files.filter(f => f !== lockFile), ...copies, lockFile], scope);
  } catch (error) {
    const m = coreMessages().install;
    const cause = error instanceof IncompleteRollbackError ? error.cause : error;
    const failed = error instanceof IncompleteRollbackError ? error.paths.map(path => toPosix(relative(root, path))) : [];
    const detail = cause instanceof FileChangedError ? m.changedDuringInstall(toPosix(relative(root, cause.path)))
      : cause instanceof Error ? cause.message : String(cause);
    throw new Error(m.installFailed(detail, failed.join(", "), scope), { cause: error });
  }
}
