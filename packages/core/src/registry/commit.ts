import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { coreMessages } from "../i18n/index.js";
import { commitFileChanges, FileChangedError, IncompleteRollbackError } from "../file-changes.js";
import { toPosix } from "../util.js";
import { BASE_DIR, LOCK_FILE, writeLock, type Lockfile } from "./lock.js";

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
  scope: "components" | "skills",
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
    commitFileChanges(files, () => { if (lockChanged) writeLock(root, lock); });
  } catch (error) {
    const m = coreMessages().install;
    const cause = error instanceof IncompleteRollbackError ? error.cause : error;
    const failed = error instanceof IncompleteRollbackError ? error.paths.map(path => toPosix(relative(root, path))) : [];
    const detail = cause instanceof FileChangedError ? m.changedDuringInstall(toPosix(relative(root, cause.path)))
      : cause instanceof Error ? cause.message : String(cause);
    throw new Error(m.installFailed(detail, failed.join(", "), scope), { cause: error });
  }
}
