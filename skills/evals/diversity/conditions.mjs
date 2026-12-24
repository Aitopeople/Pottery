import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * The four versions of Pottery a run can get. Each takes these paths from the candidate and everything else from
 * the baseline, so a difference between two neighbors has one cause. D is the candidate as it is.
 */
export const CONDITIONS = {
  A: { name: "before", paths: [] },
  B: { name: "skills only", paths: ["skills"] },
  C: { name: "skills and layout parts", paths: ["skills", "design-system/components", "design-system/FOUNDATIONS.md", "design-system/FOUNDATIONS.ko.md"] },
  D: { name: "everything", paths: undefined },
};

const git = (repo, args, env) => execFileSync("git", args, { cwd: repo, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, env: { ...process.env, ...env } }).trim();

/**
 * A commit of the working tree as it is, made with an index of its own: no branch, no staged file and no stash of
 * yours changes. Local work folders are left out. The same files give the same commit, so `prepare` can go on
 * after it stopped halfway.
 */
export function snapshot(repo) {
  const dir = mkdtempSync(join(tmpdir(), "pottery-index-"));
  const date = git(repo, ["show", "-s", "--format=%cI", "HEAD"]);
  const env = { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date, GIT_INDEX_FILE: join(dir, "index"), GIT_AUTHOR_NAME: "eval", GIT_AUTHOR_EMAIL: "eval@localhost", GIT_COMMITTER_NAME: "eval", GIT_COMMITTER_EMAIL: "eval@localhost" };
  try {
    git(repo, ["read-tree", "HEAD"], env);
    git(repo, ["add", "-A", "--", ".", ":(exclude).pottery"], env);
    return git(repo, ["commit-tree", git(repo, ["write-tree"], env), "-p", "HEAD", "-m", "diversity benchmark: working tree"], env);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** A detached worktree holding one condition, and the files it takes from the candidate. */
export function checkout(repo, dir, condition, { base, candidate }) {
  const { paths } = CONDITIONS[condition];
  git(repo, ["worktree", "add", "--detach", dir, paths ? base : candidate]);
  for (const path of paths ?? []) {
    rmSync(join(dir, path), { recursive: true, force: true });
    git(dir, ["checkout", candidate, "--", path]);
  }
  git(dir, ["add", "-A"]);
  return git(dir, ["diff", "--cached", "--name-only", base]).split(/\r?\n/).filter(Boolean);
}
