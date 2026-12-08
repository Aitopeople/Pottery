/**
 * Small caches for long-lived processes (the dashboard server). The CLI runs once and gains nothing,
 * but pays nothing either: every cache here is keyed by file stamps or git HEAD, never by time.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";

/** `mtime:size`, or "-" for a file that does not exist. Cheap enough to take on every request. */
export function fileStamp(file: string): string {
  try {
    const s = statSync(file);
    return `${s.mtimeMs}:${s.size}`;
  } catch {
    return "-";
  }
}

/** Value computed from a file, recomputed only when the file's stamp changes. */
export class StampCache<T> {
  private readonly entries = new Map<string, { stamp: string; value: T }>();

  get(file: string, compute: () => T): T {
    const stamp = fileStamp(file);
    const hit = this.entries.get(file);
    if (hit && hit.stamp === stamp) return hit.value;
    const value = compute();
    this.entries.set(file, { stamp, value });
    return value;
  }

  /** Drop entries for files not in `keep` (deleted or out of scope), so the map does not grow forever. */
  prune(keep: Set<string>): void {
    for (const file of this.entries.keys()) if (!keep.has(file)) this.entries.delete(file);
  }
}

function findGitDir(start: string): string | undefined {
  for (let dir = resolve(start); ; dir = dirname(dir)) {
    const dotGit = join(dir, ".git");
    if (existsSync(dotGit)) {
      try {
        if (statSync(dotGit).isDirectory()) return dotGit;
        // A worktree or submodule: `.git` is a file pointing at the real git dir.
        const m = /^gitdir:\s*(.+)\s*$/m.exec(readFileSync(dotGit, "utf8"));
        if (m) return isAbsolute(m[1]) ? m[1] : resolve(dir, m[1]);
      } catch {
        return undefined;
      }
    }
    if (dirname(dir) === dir) return undefined;
  }
}

/**
 * The commit HEAD points at, read from the git files directly (no process spawn), or undefined when
 * there is no repository or the layout is not one this understands. Used as a cache key only: when it
 * cannot be read, callers simply skip caching.
 */
export function gitHeadId(dir: string): string | undefined {
  try {
    const gitDir = findGitDir(dir);
    if (!gitDir) return undefined;
    const head = readFileSync(join(gitDir, "HEAD"), "utf8").trim();
    const ref = /^ref:\s*(.+)$/.exec(head)?.[1];
    if (!ref) return /^[0-9a-f]{40,64}$/.test(head) ? head : undefined;
    // Worktrees keep refs in the common dir.
    const common = existsSync(join(gitDir, "commondir")) ? resolve(gitDir, readFileSync(join(gitDir, "commondir"), "utf8").trim()) : gitDir;
    for (const base of [gitDir, common]) {
      const loose = join(base, ref);
      if (existsSync(loose)) return `${ref}@${readFileSync(loose, "utf8").trim()}`;
    }
    const packed = join(common, "packed-refs");
    if (existsSync(packed)) {
      for (const line of readFileSync(packed, "utf8").split("\n")) {
        const [sha, name] = line.split(" ");
        if (name?.trim() === ref) return `${ref}@${sha}`;
      }
    }
    // A branch with no commits yet: stable until the first commit lands, which writes the loose ref.
    return `${ref}@unborn`;
  } catch {
    return undefined;
  }
}
