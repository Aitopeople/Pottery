// What the eval runners share: starting an agent process with its own config folder, and the tools it may use.
import { spawn } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { judgeMetrics, nextReply, redact, redactDiff } from "./lib.mjs";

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

/**
 * The environment for a Claude Code process of its own. Started from inside another Claude Code session,
 * the runner would hand on that session's settings (its effort, ids, sockets, the account's email), so its
 * variables go; the ones that choose a provider, a login or a shell stay.
 */
export function agentEnv(configDir, env = process.env) {
  const kept = Object.entries(env).filter(([name]) => !/^CLAUDE/i.test(name) || /^CLAUDE_CODE_(?:USE_|SKIP_|OAUTH_TOKEN$|GIT_BASH_PATH$|MAX_OUTPUT_TOKENS$)/i.test(name));
  return { ...Object.fromEntries(kept), CLAUDE_CONFIG_DIR: configDir };
}

/**
 * Stops what a finished run left running in its worktree, such as a dev server: the next run would find
 * the port taken, or look at this run's page. Only processes with the worktree's path, which is unique to
 * the run, in their command line. Returns how many it stopped.
 */
export async function stopLeftovers(dir) {
  if (process.platform === "win32") {
    // The path goes in by the environment, so this command's own line does not match.
    const script = "$n = 0; Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine.IndexOf($env:LEFT_IN, [StringComparison]::OrdinalIgnoreCase) -ge 0 } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -Confirm:$false -ErrorAction SilentlyContinue; $n++ }; $n";
    const res = await run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], { env: { ...process.env, LEFT_IN: dir }, timeout: 60_000 });
    return Number(res.stdout.trim()) || 0;
  }
  const { stdout } = await run("ps", ["-A", "-ww", "-o", "pid=,args="], { timeout: 60_000 });
  const pids = stdout.split("\n").filter((line) => line.includes(dir)).map((line) => Number.parseInt(line, 10)).filter((pid) => pid && pid !== process.pid);
  for (const pid of pids) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // It ended by itself.
    }
  }
  return pids.length;
}

/**
 * One run's turns with Claude Code. Every time it ends a turn it may get one reply in the same session
 * (lib.mjs, nextReply), until none is due or the budget, which covers all turns together, is spent. A
 * resumed session reports its cost so far, not the turn's, so the last total is what the run spent. Every
 * configuration gets the same words by the same rule, and what the project looked like before each reply
 * is kept in `stops` (the gates). Claude Code counts `--max-budget-usd` from zero again in a resumed
 * session, so `send` gets what is left of the budget with every turn. It returns Claude Code's JSON result.
 */
export async function converse({ task, budget, send, stop, onReply = () => {} }) {
  const turns = [await send(task.prompt, undefined, budget)];
  const stops = [];
  let sent = { answers: 0, choice: false };
  let unsaid = false;
  const spent = () => Math.max(...turns.map((t) => t.total_cost_usd ?? 0));
  const sum = (k) => turns.reduce((n, t) => n + (t[k] ?? 0), 0);
  for (;;) {
    const last = turns[turns.length - 1];
    if (last.is_error || !last.session_id) break;
    const now = stop();
    const reply = nextReply(task, sent, now.changed);
    if (!reply) break;
    if (budget - spent() < 0.05) {
      unsaid = true;
      break;
    }
    stops.push(now);
    onReply([reply.sent.answers > sent.answers && `answer ${reply.sent.answers} of ${task.answers.length}`, reply.sent.choice && !sent.choice && "the choice between its variants"].filter(Boolean).join(" and "));
    sent = reply.sent;
    turns.push(await send(reply.text, last.session_id, budget - spent()));
  }
  const last = turns[turns.length - 1];
  // A run that spent its budget is a result, not a failure: leaving it out would drop only the expensive runs.
  const over = last.subtype === "error_max_budget_usd";
  const subagents = (k) => turns.reduce((n, t) => n + (t.subagent_stats?.[k] ?? 0), 0);
  return {
    ...last,
    ...(over && { is_error: false, result: last.result || "(The run reached its budget before it finished.)" }),
    capped: over || unsaid,
    answered: stops.length > 0,
    answersSent: sent.answers,
    choiceSent: sent.choice,
    before: turns.slice(0, -1).map((t) => t.result),
    stops,
    subagents: { spawned: subagents("spawned"), completed: subagents("completed") },
    total_cost_usd: spent(),
    num_turns: sum("num_turns"),
    duration_ms: sum("duration_ms"),
  };
}

/** A patch without the design process's own records (see judgeFolder). */
const withoutRecords = (patch) => patch.split(/^(?=diff --git )/m).filter((part) => !/^diff --git .*\.pottery\/work\/.*\/(?:design|critique)\.md"?$/m.test(part)).join("");

/**
 * The runs as the judge gets them, copied to a folder of their own outside this repository: inside it,
 * Claude Code would tell the judge the recent commits. It holds no cost or stop records, no path to the
 * key and no name of a skill, and Drift only when `drift` says every run was checked by the same rules.
 */
export function judgeFolder({ out, labels, skills, drift }) {
  const dir = mkdtempSync(join(tmpdir(), "judge-"));
  for (const label of labels) {
    const to = join(dir, label);
    mkdirSync(to);
    for (const name of readdirSync(join(out, label))) {
      const [source, target] = [join(out, label, name), join(to, name)];
      // The records of the design process name the side that has them, and carry a verdict of their own.
      if (["screens", "filmstrips", "work"].includes(name)) cpSync(source, target, { recursive: true, filter: (file) => !(name === "work" && /[\\/](?:design|critique)\.md$/.test(file)) });
      else if (/^final.*\.md$/.test(name)) copyFileSync(source, target);
      else if (name === "diff.patch") writeFileSync(target, redactDiff(withoutRecords(readFileSync(source, "utf8")), skills));
      else if (name === "metrics.json") writeFileSync(target, `${JSON.stringify(judgeMetrics(JSON.parse(readFileSync(source, "utf8")), drift), null, 2)}\n`);
    }
    const work = join(to, "work");
    if (existsSync(work)) for (const file of readdirSync(work, { recursive: true })) if (/\.(?:md|json|txt)$/.test(file)) writeFileSync(join(work, file), redact(readFileSync(join(work, file), "utf8")));
  }
  return dir;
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
