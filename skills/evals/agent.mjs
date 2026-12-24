// What the eval runners share: starting an agent process with its own config folder, and the tools it may use.
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** Tools every run may use, the same for every configuration: files, and the project's own commands. */
export const ALLOWED = ["Read", "Edit", "Write", "Glob", "Grep", "Bash(pnpm *)", "Bash(npm *)", "Bash(npx *)", "Bash(node *)", "Bash(mkdir *)", "Bash(pottery *)", "Bash(git status*)", "Bash(git diff*)", "Bash(ls *)"];

/** Claude Code's login on Windows and Linux; on macOS it lives in the Keychain, so use ANTHROPIC_API_KEY there. */
export const LOGIN_FILE = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), ".credentials.json");

/** A child process as a promise, so several runs can work at once. */
export function run(cmd, cmdArgs, { cwd, input, env, timeout = 60 * 60 * 1000 } = {}) {
  return new Promise((resolvePromise) => {
    const child = spawn(cmd, cmdArgs, { cwd, env: env ?? process.env, stdio: ["pipe", "pipe", "pipe"], shell: process.platform === "win32" && cmd === "pnpm" });
    let stdout = "";
    let stderr = "";
    child.on("error", (error) => { stderr += error.message; });
    child.stdin.on("error", (error) => { stderr += error.message; });
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    const timer = setTimeout(() => child.kill(), timeout);
    child.on("close", (status) => {
      clearTimeout(timer);
      resolvePromise({ status, stdout, stderr });
    });
    child.stdin.end(input ?? "");
  });
}

/** At most `n` holders at a time; waiters are served in the order they asked. */
export function semaphore(n) {
  let free = n;
  const waiting = [];
  return {
    acquire: () => (free > 0 ? (free--, Promise.resolve()) : new Promise((r) => waiting.push(r))),
    release: () => (waiting.length ? waiting.shift()() : free++),
  };
}

/**
 * An empty config folder for one run (no memory, CLAUDE.md, plugins or skills of yours), with your login
 * file in it when `useLogin` is on. Returns a function that removes the login again; if the run
 * refreshed the token, it is written back to your login first (only when your login has not changed
 * meanwhile), so a rotated refresh token does not log you out.
 */
export function isolatedConfig(dir, { useLogin, onRefresh }) {
  mkdirSync(dir, { recursive: true });
  if (!useLogin) return () => {};
  const copy = join(dir, ".credentials.json");
  copyFileSync(LOGIN_FILE, copy);
  const original = readFileSync(LOGIN_FILE);
  const copied = readFileSync(copy);
  return () => {
    if (!existsSync(copy)) return;
    const after = readFileSync(copy);
    if (!after.equals(copied)) {
      onRefresh?.();
      if (readFileSync(LOGIN_FILE).equals(original)) writeFileSync(LOGIN_FILE, after);
    }
    rmSync(copy, { force: true });
  };
}
