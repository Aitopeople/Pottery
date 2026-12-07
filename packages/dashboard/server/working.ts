/**
 * Uncommitted changes from git, for the 변경사항 screen's "그 밖에" list: files edited in an editor or by
 * other tools. Read-only; the dashboard never reverts these (that is git's job).
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize, relative, sep } from "node:path";
import { gitRoot, gitShowHead } from "@pottery/core";

export type WorkingStatus = "modified" | "added" | "deleted" | "untracked" | "renamed";

export interface WorkingFile {
  abs: string;
  /** Path relative to the git root: the id the screen uses to ask for the diff. */
  rel: string;
  status: WorkingStatus;
}

const statusOf = (xy: string): WorkingStatus =>
  xy === "??" ? "untracked" : xy.includes("D") ? "deleted" : xy.includes("R") ? "renamed" : xy.includes("A") ? "added" : "modified";

/** Changed files under any of `dirs`, or `available: false` when they are not in a git work tree. */
export function workingChanges(dirs: string[]): { available: boolean; root?: string; files: WorkingFile[] } {
  const root = gitRoot(dirs[0]);
  if (!root) return { available: false, files: [] };
  const scopes = [...new Set(dirs.map((d) => relative(root, d).replace(/\\/g, "/") || "."))].filter((s) => !s.startsWith(".."));
  let out: string;
  try {
    out = execFileSync("git", ["status", "--porcelain=v1", "-z", "--untracked-files=all", "--", ...scopes], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 16 * 1024 * 1024 });
  } catch {
    return { available: false, files: [] };
  }
  const parts = out.split("\0");
  const files: WorkingFile[] = [];
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i];
    if (entry.length < 4) continue;
    const xy = entry.slice(0, 2);
    const rel = entry.slice(3);
    // Renames carry the old path as the next field.
    if (xy.includes("R") || xy.includes("C")) i++;
    files.push({ abs: normalize(join(root, rel)), rel, status: statusOf(xy) });
  }
  return { available: true, root, files };
}

/** Line-diff input sizes beyond this are summarized instead of diffed (the diff is O(n·m)). */
export const MAX_CELLS = 4_000_000;
export const diffable = (before: string, after: string) => before.split("\n").length * after.split("\n").length <= MAX_CELLS;

export function workingContents(file: WorkingFile): { before: string; after: string } | { skipped: "binary" | "large" } {
  // New files have no HEAD version and diff against nothing.
  const before = gitShowHead(file.abs) ?? "";
  if (existsSync(file.abs) && statSync(file.abs).size > 8 * 1024 * 1024) return { skipped: "large" };
  const after = file.status === "deleted" || !existsSync(file.abs) ? "" : readFileSync(file.abs, "utf8");
  if (before.includes("\0") || after.includes("\0")) return { skipped: "binary" };
  if (!diffable(before, after)) return { skipped: "large" };
  return { before, after };
}

/** Path key for comparisons: Windows paths compare case-insensitively (git and cwd may differ in case). */
export const pathKey = (p: string) => (process.platform === "win32" ? normalize(p).toLowerCase() : normalize(p));
export const isUnder = (abs: string, dir: string) => pathKey(abs).startsWith(pathKey(dir) + sep);
export const samePath = (a: string, b: string) => pathKey(a) === pathKey(b);
