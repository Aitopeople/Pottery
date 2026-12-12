#!/usr/bin/env node
// Runs the eval battery: each task × configuration × run in its own git worktree, a Claude Code
// or Codex CLI agent (see README for isolation differences), then the
// score script, then a blind judge per task. Method after Astryx's vibe tests: naive prompts, isolated
// runs, a separate judge, repeated runs, differences claimed only beyond the spread.
//
//   node skills/evals/run.mjs [--tier targeted|screen|confirm] [--tasks 01,05,06] [--configs none,thin,full[,full-no-templates,full-no-effects,full-no-<skill>]] [--runs n] [--model opus]
//                             [--budget 3] [--concurrency 2] [--out <dir>] [--keep] [--dry-run] [--no-judge]
//                             [--provider claude|codex] [--use-login] [--finish <key.json>] [--serial]
//
// Authentication: an empty config folder has no login, so either ANTHROPIC_API_KEY is set, or
// --use-login copies your Claude Code login file (and only that) into each run's config folder for the
// run's length. Also needs Chromium for Playwright, and a clean working tree: runs start from HEAD.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { codexAgent, codexTurn, executable } from "./codex.mjs";
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { blindLabels, extractJson, JUDGE_DIMENSIONS, parseTask, redact, reportedVerifyErrors, runNumbers, stopState as stopStateOf, summarize, withoutEffects, withoutTemplates } from "./lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../..");
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const flag = (name) => args.includes(`--${name}`);

const TASKS = { "01": "01-refund-dialog", "05": "05-order-table-states", "06": "06-error-and-empty-copy", "07": "07-ops-dashboard", "08": "08-payment-failure-causes", "09": "09-member-comparison", "10": "10-notice-list", "11": "11-clinic-appointment-queue", "12": "12-launch-landing", "13": "13-company-story", "14": "14-flashy-admin", "15": "15-ink-background", "16": "16-launch-landing-mobile", "17": "17-shop-team-members", "18": "18-member-grade-list", "19": "19-carrier-integration-wizard", "20": "20-overdue-invoices", "21": "21-operator-sign-in", "22": "22-reconfirm-before-refund", "23": "23-three-variants", "24": "24-not-a-variant", "25": "25-missing-part", "26": "26-third-use", "27": "27-part-that-exists", "28": "28-start-to-finish", "29": "29-going-back", "30": "30-concrete-request" };
/**
 * What the agent gets (README). `full-no-templates` is `full` with the page templates taken out, to
 * measure what the templates add; `full-no-effects` is `full` with the effects, the recipes, their runtime
 * and their skill taken out (configs/full-no-effects.json), to measure what those add. Every other
 * configs/<name>.json is `full` without the skills it lists (full-no-flow, full-no-variants,
 * full-no-extend), to measure one skill. All of these run only when named, so the default battery stays 3 × 3.
 */
const CONFIG_FILES = Object.fromEntries(
  readdirSync(join(here, "configs"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => [basename(f, ".json"), JSON.parse(readFileSync(join(here, "configs", f), "utf8"))]),
);
const CONFIGS = [...new Set(["none", "thin", "full", "full-no-templates", ...Object.keys(CONFIG_FILES)])];
const DEFAULT_CONFIGS = ["none", "thin", "full"];
/**
 * How much to run, by what the result is for (see README): `targeted` checks one change on the task and
 * configuration it touches, `screen` looks for a large regression across the battery, and only
 * `confirm` has the repeats to claim a difference between configurations.
 */
const TIERS = { targeted: 1, screen: 1, confirm: 3 };
const tier = opt("tier", "screen");
if (!(tier in TIERS)) throw new Error(`unknown tier ${tier}; use ${Object.keys(TIERS).join(", ")}`);
if (tier === "targeted" && !(flag("tasks") && flag("configs"))) throw new Error("--tier targeted needs --tasks and --configs: name the task and configuration the change touches.");
const tasks = opt("tasks", "01,05,06").split(",").map((t) => {
  const file = TASKS[t] ?? t;
  return parseTask(t, readFileSync(join(here, "tasks", `${file}.md`), "utf8"));
});
const configs = opt("configs", DEFAULT_CONFIGS.join(",")).split(",");
for (const c of configs) if (!CONFIGS.includes(c)) throw new Error(`unknown configuration ${c}; use ${CONFIGS.join(", ")}`);
const runs = Number(opt("runs", String(TIERS[tier])));
const provider = opt("provider", "claude");
if (!["claude", "codex"].includes(provider)) throw new Error("Use --provider claude or codex.");
const codex = provider === "codex";
if (codex && (flag("budget") || flag("use-login"))) throw new Error("Codex uses its existing ChatGPT login. --budget and --use-login are Claude options.");
const model = opt("model", codex ? "gpt-6.2-astra" : "opus");
const budget = opt("budget", "3");
const concurrency = Number(opt("concurrency", "2"));
// Runs scored at a time; 0 means as many as agents run at once.
const scoreConcurrency = Number(opt("score-concurrency", "0"));
const dryRun = flag("dry-run");
const useLogin = flag("use-login");
// A run refreshes the login token only when it has expired, and a refresh rotates it: two runs refreshing
// the same token at once would leave one of them, and possibly your login, with a revoked token. So with
// --use-login, runs go in parallel only while the token stays valid for the whole battery (planConcurrency).
let parallel = useLogin ? 1 : concurrency;
/** Claude Code's login on Windows and Linux; on macOS it lives in the Keychain, so use ANTHROPIC_API_KEY there. */
const LOGIN_FILE = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), ".credentials.json");
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const out = resolve(opt("out", join(here, "results", stamp)));
// A --finish run works in the stopped battery's scratch folder (where its key file is), to score what was left.
let scratch = join(tmpdir(), "pottery-evals", stamp + "-" + randomUUID().slice(0, 8));

/** Tools every run may use, the same for every configuration: files, and the project's own commands. */
const ALLOWED = ["Read", "Edit", "Write", "Glob", "Grep", "Bash(pnpm *)", "Bash(npm *)", "Bash(npx *)", "Bash(node *)", "Bash(mkdir *)", "Bash(pottery *)", "Bash(git status*)", "Bash(git diff*)", "Bash(ls *)"];
// The last two exist only for stories tagged `immersive`: reduced motion's still, and the poster with no WebGL.
const SCREEN_CONDITIONS = ["baseline", "viewport_360_input_touch", "colorScheme_dark", "lang_ko", "lang_pseudo", "motion_reduce", "gpu_none"];

const sh = (cmd, cmdArgs, cwd, extra = {}) => execFileSync(cmd, cmdArgs, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024, shell: process.platform === "win32" && cmd === "pnpm", ...extra });
/** A child process as a promise, so several runs can work at once. */
function run(cmd, cmdArgs, { cwd, input, env, timeout = 60 * 60 * 1000 } = {}) {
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

/** `run`, failing on a non-zero exit, for setup steps that must succeed. */
async function exec(cmd, cmdArgs, cwd) {
  const res = await run(cmd, cmdArgs, { cwd, timeout: 20 * 60 * 1000 });
  if (res.status !== 0) throw new Error(`${cmd} ${cmdArgs.join(" ")} exited ${res.status}: ${res.stderr.trim().split(/\r?\n/).slice(-3).join(" ")}`);
  return res.stdout;
}

/** At most `n` holders at a time; waiters are served in the order they asked. */
function semaphore(n) {
  let free = n;
  const waiting = [];
  return {
    acquire: () => (free > 0 ? (free--, Promise.resolve()) : new Promise((r) => waiting.push(r))),
    release: () => (waiting.length ? waiting.shift()() : free++),
  };
}

const log = (...m) => console.log(`[${new Date().toLocaleTimeString()}]`, ...m);

/**
 * Chromium for the Playwright that `pottery verify` will load (the example's own, then the dashboard's).
 * Without it every run's verify fails, and a battery of runs measures nothing about the rendered screens.
 */
async function checkBrowser() {
  for (const from of [join(repo, "examples", "order-table", "package.json"), join(repo, "packages", "dashboard", "package.json")]) {
    let entry;
    try {
      entry = createRequire(from).resolve("playwright");
    } catch {
      continue;
    }
    const playwright = await import(pathToFileURL(entry).href);
    const chromium = playwright.chromium ?? playwright.default?.chromium;
    if (!existsSync(chromium.executablePath())) throw new Error("Playwright is installed but its Chromium is not: run `pnpm exec playwright install chromium`. Without it every run's verify fails.");
    return;
  }
  throw new Error("Playwright is not installed: run `pnpm install`, then `pnpm exec playwright install chromium`.");
}

async function preflight() {
  if (sh("git", ["status", "--porcelain"], repo).trim()) console.warn("Working tree has changes; runs start from HEAD and will not include them.");
  if (dryRun) return;
  await checkBrowser();
  if (codex) {
    const login = spawnSync(executable, ["login", "status"], { encoding: "utf8" });
    if (login.status !== 0 || !/Logged in using ChatGPT/i.test(login.stdout + login.stderr)) {
      throw new Error("Sign in to Codex CLI using ChatGPT first.");
    }
    return;
  }
  if (useLogin) {
    if (!existsSync(LOGIN_FILE)) throw new Error(`--use-login: no login file at ${LOGIN_FILE}. Log in to Claude Code first, or set ANTHROPIC_API_KEY (macOS keeps the login in the Keychain).`);
  } else if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Set ANTHROPIC_API_KEY, or pass --use-login: runs use an empty Claude config folder, which has no login.");
  }
  const version = spawnSync("claude", ["--version"], { encoding: "utf8" });
  if (version.status !== 0) throw new Error("claude (Claude Code) is not on PATH.");
}

/**
 * An empty config folder for one run (no memory, CLAUDE.md, plugins or skills of yours), with your login
 * file in it when --use-login is on. Returns a function that removes the login again; if the run
 * refreshed the token, it is written back to your login first (only when your login has not changed
 * meanwhile), so a rotated refresh token does not log you out.
 */
function isolatedConfig(dir) {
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
      if (parallel > 1) log(`warning: a run refreshed the login while ${parallel} ran at once; if later runs fail to sign in, rerun with --concurrency 1`);
      if (readFileSync(LOGIN_FILE).equals(original)) writeFileSync(LOGIN_FILE, after);
    }
    rmSync(copy, { force: true });
  };
}

/** How long the login's access token stays valid, in ms; 0 when it cannot be read. Reads the expiry only. */
function loginValidFor() {
  try {
    const expiresAt = JSON.parse(readFileSync(LOGIN_FILE, "utf8")).claudeAiOauth?.expiresAt;
    return typeof expiresAt === "number" ? expiresAt - Date.now() : 0;
  } catch {
    return 0;
  }
}

/** One tiny request, alone, so the login is refreshed before any parallel run could need to refresh it. */
async function refreshLogin() {
  const dir = join(scratch, "login-refresh-config");
  const release = isolatedConfig(dir);
  try {
    await run("claude", ["-p", "--output-format", "json", "--model", "haiku", "--max-budget-usd", "0.05", "--strict-mcp-config"], { cwd: scratch, input: "Reply with OK.", env: { ...process.env, CLAUDE_CONFIG_DIR: dir }, timeout: 2 * 60 * 1000 });
  } finally {
    release();
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Minutes a battery of `jobs` runs is planned to take at `n` agents at a time: a round, then judges and margin. */
const PLANNED_MINUTES = (jobs, n) => Math.ceil(jobs / n) * 12 + 30;

/**
 * Agents at a time. With an API key, --concurrency. With --use-login, --concurrency (at most 4) only when the
 * login stays valid for the planned length of the battery, refreshing it once first if needed; else one.
 */
async function planConcurrency(jobs) {
  if (!useLogin) return concurrency;
  const want = Math.min(Math.max(concurrency, 1), 4);
  if (dryRun || want === 1) return 1;
  const needed = PLANNED_MINUTES(jobs, want) * 60_000;
  if (loginValidFor() < needed) {
    log("refreshing the login once, so runs in parallel never need to");
    await refreshLogin();
  }
  const left = Math.round(loginValidFor() / 60_000);
  if (left * 60_000 >= needed) {
    log(`login valid for ${left} min (battery planned at ${needed / 60_000}): ${want} agents at a time`);
    return want;
  }
  log(`login valid for ${left} min, under the ${needed / 60_000} the battery is planned to take: one agent at a time`);
  return 1;
}

/**
 * `full-no-templates`: takes the page templates out of a prepared worktree, so the agent has the full
 * skills but no template to start from. Both places a template can be found go: its source folder
 * (design-system/templates/, so it cannot be read and copied by hand) and the built registry the CLI's
 * `build`, `find`, `info` and `add` read (the index entry and the item files). PageShell and Stat stay:
 * they are components, and starting from PageShell alone is the way out the skills name. Returns the
 * names taken out.
 */
function removeTemplates(wt) {
  const system = join(wt, "design-system");
  const sourceDir = join(system, "templates");
  const sources = existsSync(sourceDir) ? readdirSync(sourceDir, { withFileTypes: true }).filter((e) => e.isDirectory() && existsSync(join(sourceDir, e.name, "registry-item.json"))).map((e) => e.name) : [];
  rmSync(sourceDir, { recursive: true, force: true });
  const registry = join(system, "registry");
  const indexFile = join(registry, "index.json");
  const { index, removed } = withoutTemplates(JSON.parse(readFileSync(indexFile, "utf8")), sources);
  writeFileSync(indexFile, `${JSON.stringify(index, null, 2)}\n`);
  const names = [...new Set([...sources, ...removed])].sort();
  // Built items live at registry/v<version>/<implementation>/<name>.json; match by name at any depth.
  for (const file of readdirSync(registry, { recursive: true })) {
    if (file.endsWith(".json") && names.includes(basename(file, ".json"))) rmSync(join(registry, file), { force: true });
  }
  // A template already installed in the project would still be there to copy.
  const lock = JSON.parse(readFileSync(join(wt, "examples", "order-table", "pottery.lock"), "utf8"));
  const installed = Object.keys({ ...lock.components, ...lock.templates }).filter((n) => names.includes(n));
  if (installed.length) throw new Error(`full-no-templates: examples/order-table has ${installed.join(", ")} installed; take it out of the example first`);
  return names;
}

const namedItems = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && existsSync(join(dir, e.name, "registry-item.json"))).map((e) => e.name) : []);

/**
 * `pottery add` installs an effect or a recipe from the built registry, and `find` and `info` list them
 * from their sources when the built index has none. A committed registry that is behind the sources
 * (effects and recipes written since it was last built) would let a run find an effect it cannot install,
 * so the registry is built in the worktree then. Returns whether it was.
 */
async function buildRegistryIfBehind(wt) {
  const system = join(wt, "design-system");
  const index = JSON.parse(readFileSync(join(system, "registry", "index.json"), "utf8"));
  const listed = new Set([...(index.effects ?? []), ...(index.recipes ?? [])].map((i) => i.name));
  const behind = [...namedItems(join(system, "effects")), ...namedItems(join(system, "recipes"))].filter((name) => !listed.has(name));
  if (!behind.length) return false;
  await exec(process.execPath, [join(wt, "packages", "cli", "dist", "index.js"), "registry", "build"], system);
  return true;
}

/**
 * `full-no-effects`: takes the immersive work out of a prepared worktree, as configs/full-no-effects.json
 * lists it: the sources of the effects, the recipes and the effects runtime (so nothing can be read and
 * copied by hand), their entries and item files in the built registry (so `find`, `info` and `add` see
 * none), and the skill that governs them. The motion base and the motion tokens stay: they are what
 * state-change motion is built with. Returns the names taken out.
 */
function removeEffects(wt, config) {
  const system = join(wt, "design-system");
  const sources = [...namedItems(join(system, "effects")), ...namedItems(join(system, "recipes"))];
  for (const dir of config.withoutSources) rmSync(join(wt, dir), { recursive: true, force: true });
  const registry = join(system, "registry");
  const indexFile = join(registry, "index.json");
  const { index, removed } = withoutEffects(JSON.parse(readFileSync(indexFile, "utf8")), sources, config.withoutRegistryItems);
  writeFileSync(indexFile, `${JSON.stringify(index, null, 2)}\n`);
  const names = [...new Set([...sources, ...removed, ...config.withoutRegistryItems])].sort();
  for (const file of readdirSync(registry, { recursive: true })) {
    if (file.endsWith(".json") && names.includes(basename(file, ".json"))) rmSync(join(registry, file), { force: true });
  }
  const lock = JSON.parse(readFileSync(join(wt, "examples", "order-table", "pottery.lock"), "utf8"));
  const installed = Object.keys(lock.components ?? {}).filter((n) => names.includes(n));
  if (installed.length) throw new Error(`full-no-effects: examples/order-table has ${installed.join(", ")} installed; take it out of the example first`);
  return names;
}

/** Takes the skills a configuration file lists out of the project's skills folder. Returns the ones that were there. */
function removeSkills(skills, names = []) {
  const found = names.filter((name) => existsSync(join(skills, name)));
  for (const name of found) rmSync(join(skills, name), { recursive: true, force: true });
  return found;
}

/** A worktree at HEAD with dependencies, a build, the configuration's skills and the task's setup committed as the starting point. */
// Asynchronous, so a run can be prepared while another run's agent works.
async function prepare(job, wt) {
  sh("git", ["worktree", "add", "--detach", wt, "HEAD"], repo);
  await exec("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], wt);
  await exec("pnpm", ["build"], wt);
  // The design system's tokens.css is generated, not committed; the example's global.css imports it.
  await exec(process.execPath, [join(wt, "packages", "cli", "dist", "index.js"), "tokens", "build"], join(wt, "design-system"));
  const project = join(wt, "examples", "order-table");
  const skills = join(project, codex ? ".agents" : ".claude", "skills");
  if (job.config === "thin") cpSync(join(here, "configs", "thin"), skills, { recursive: true });
  if (await buildRegistryIfBehind(wt)) log(`${job.label}: built the registry in the worktree (the committed one does not list every effect and recipe)`);
  if (job.config === "full" || job.config.startsWith("full-no-")) cpSync(join(wt, "packages", "cli", "skills"), skills, { recursive: true, filter: (src) => !src.endsWith("README.md") });
  if (job.config === "full-no-templates") {
    const removed = removeTemplates(wt);
    log(`${job.label}: took out ${removed.length ? `the templates (${removed.join(", ")})` : "no templates: there are none at HEAD, so this run is the same as full"}`);
  }
  const configFile = CONFIG_FILES[job.config];
  if (configFile?.withoutSources) {
    const removed = removeEffects(wt, configFile);
    log(`${job.label}: took out ${removed.length ? `${removed.length} effects, recipes and runtime items (${removed.slice(0, 4).join(", ")}, …)` : "no effects: there are none at HEAD"}`);
  }
  if (configFile?.withoutSkills) {
    const removed = removeSkills(skills, configFile.withoutSkills);
    const missing = configFile.withoutSkills.filter((name) => !removed.includes(name));
    log(`${job.label}: took out ${removed.length ? `the skills ${removed.join(", ")}` : "no skill"}${missing.length ? `; ${missing.join(", ")} ${missing.length > 1 ? "are" : "is"} not at HEAD${removed.length ? "" : ", so this run is the same as full"}` : ""}`);
  }
  // The task's own starting point: files a task needs in the project before the agent sees it (setups/<name>/).
  if (job.task.runner.setup) {
    const setup = join(here, "setups", job.task.runner.setup);
    if (!existsSync(setup)) throw new Error(`task ${job.task.id}: no setup folder ${setup}`);
    cpSync(setup, project, { recursive: true });
    log(`${job.label}: copied the task's setup (${job.task.runner.setup}) into the project`);
  }
  sh("git", ["add", "-A"], wt);
  sh("git", ["-c", "user.name=eval", "-c", "user.email=eval@localhost", "commit", "-q", "--allow-empty", "-m", `eval setup (${job.label})`], wt);
  // Drift as the run found it, so the score counts only what the run added.
  // check exits 1 when it finds errors; its JSON is still on stdout.
  const before = join(scratch, `${job.label}-before.json`);
  const check = await run(process.execPath, [join(wt, "packages", "cli", "dist", "index.js"), "check", "--format", "json"], { cwd: project });
  writeFileSync(before, check.stdout || "{}");
  return { project, before };
}

/** The files a run has changed or added so far, relative to the project. */
function changedFiles(project) {
  const lines = (text) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return [...new Set([...lines(sh("git", ["diff", "--name-only", "--relative", "HEAD"], project)), ...lines(sh("git", ["ls-files", "--others", "--exclude-standard"], project))])].sort();
}

/** What the project looks like when a run ends a turn (lib.mjs, stopState), read from its files. */
const stopState = (project) => stopStateOf(changedFiles(project), (file) => (existsSync(join(project, file)) ? readFileSync(join(project, file), "utf8") : ""));

/** Tools a task asks for beyond the shared list. `Agent` (subagents) was `Task` before Claude Code 2.1.63; both are allowed. */
const taskTools = (task) => task.runner.tools.flatMap((tool) => (tool === "Agent" ? ["Agent", "Task"] : [tool]));

async function runAgent(job, project) {
  if (codex) return codexAgent({ run, model, project, task: job.task, dryRun, stopState, wroteProduct });
  const configDir = join(scratch, `${job.label}-config`);
  const argsFor = (maxBudget) => ["-p", "--output-format", "json", "--permission-mode", "acceptEdits", "--model", model, "--max-budget-usd", String(maxBudget), "--strict-mcp-config", "--allowedTools", [...ALLOWED, ...taskTools(job.task)].join(","), "--disallowedTools", "WebFetch,WebSearch"];
  const cliArgs = argsFor(budget);
  if (dryRun) return { dry: true, command: `claude ${cliArgs.join(" ")}`, cwd: project, answers: job.task.ordered ? job.task.answers.length : undefined, runner: job.task.runner };
  const parse = (res) => {
    try {
      return JSON.parse(res.stdout);
    } catch {
      return { is_error: true, result: `no JSON from claude (exit ${res.status}): ${(res.stderr || res.stdout || "").slice(0, 2000)}` };
    }
  };
  const env = { ...process.env, CLAUDE_CONFIG_DIR: configDir };
  const release = isolatedConfig(configDir);
  try {
    const first = parse(await run("claude", cliArgs, { cwd: project, input: job.task.prompt, env }));
    const subagentsOf = (turns) => ({ spawned: turns.reduce((n, t) => n + (t.subagent_stats?.spawned ?? 0), 0), completed: turns.reduce((n, t) => n + (t.subagent_stats?.completed ?? 0), 0) });
    if (job.task.ordered) {
      // A task with a numbered list of answers: every time the run ends a turn it gets the next one, in the
      // same session, until the answers or the budget run out. Every configuration gets the same answers
      // in the same order; what the project looked like before each one is kept (the gates).
      const turns = [first];
      const stops = [];
      for (const answer of job.task.answers) {
        const last = turns[turns.length - 1];
        const left = Number(budget) - turns.reduce((n, t) => n + (t.total_cost_usd ?? 0), 0);
        if (last.is_error || !last.session_id || left < 0.05) break;
        stops.push(stopState(project));
        log(`${job.label}: the run ended a turn; sending answer ${stops.length} of ${job.task.answers.length}`);
        turns.push(parse(await run("claude", [...argsFor(left.toFixed(2)), "--resume", last.session_id], { cwd: project, input: answer, env })));
      }
      const sum = (k) => turns.reduce((n, t) => n + (t[k] ?? 0), 0);
      return { ...turns[turns.length - 1], answered: stops.length > 0, answersSent: stops.length, before: turns.slice(0, -1).map((t) => t.result), stops, end: stopState(project), runner: job.task.runner, subagents: subagentsOf(turns), total_cost_usd: sum("total_cost_usd"), num_turns: sum("num_turns"), duration_ms: sum("duration_ms") };
    }
    // One answer, said once: an agent that stops to ask, or to have a brief approved, gets it in the same
    // session; otherwise an unattended run of an open request measures only the stop.
    if (first.is_error || !job.task.answers.length || !first.session_id || wroteProduct(project)) return { ...first, end: stopState(project), runner: job.task.runner, subagents: subagentsOf([first]) };
    log(`${job.label}: stopped without building; sending the task's answer`);
    const second = parse(await run("claude", [...cliArgs, "--resume", first.session_id], { cwd: project, input: job.task.answers[0], env }));
    const sum = (k) => (first[k] ?? 0) + (second[k] ?? 0);
    return { ...second, answered: true, before: [first.result], end: stopState(project), runner: job.task.runner, subagents: subagentsOf([first, second]), total_cost_usd: sum("total_cost_usd"), num_turns: sum("num_turns"), duration_ms: sum("duration_ms") };
  } finally {
    release();
  }
}

/** Whether the run changed anything in the project beyond its notes (.pottery/work) and settings. */
function wroteProduct(project) {
  const status = sh("git", ["status", "--porcelain", "--untracked-files=all", "--", "."], project);
  return status
    .split(/\r?\n/)
    .map((l) => l.slice(3).trim().replace(/^"|"$/g, ""))
    .filter(Boolean)
    .some((f) => !/(^|\/)\.pottery\/work\//.test(f) && !/(^|\/)\.(?:agents|claude)\//.test(f));
}

async function score(job, project, before) {
  // The request's own words are not a leak of a template's example domain (sampleLeak).
  const request = join(scratch, `${job.label}-request.txt`);
  writeFileSync(request, [job.task.prompt, job.task.promptEn].filter(Boolean).join("\n"));
  const res = await run(process.execPath, [join(here, "score.mjs"), project, "--base", "HEAD", "--before", before, "--request", request, "--verify", "--typecheck"], { cwd: project });
  try {
    return JSON.parse(res.stdout);
  } catch {
    return { error: `score failed (exit ${res.status}): ${res.stderr.slice(0, 2000)}` };
  }
}

/** The run's changes as one patch (new files included), without caches. */
function diff(wt) {
  sh("git", ["add", "-A", "-N"], wt);
  return sh("git", ["diff", "HEAD", "--", ".", ":(exclude)**/.pottery/cache/**"], wt);
}

function copyScreens(project, dest) {
  const src = join(project, ".pottery", "cache", "verify");
  if (!existsSync(src)) return;
  for (const target of readdirSync(src, { withFileTypes: true }).filter((e) => e.isDirectory())) {
    for (const cond of SCREEN_CONDITIONS) {
      const file = join(src, target.name, `${cond}.png`);
      if (existsSync(file)) cpSync(file, join(dest, "screens", target.name, `${cond}.png`));
    }
  }
}

/**
 * The filmstrips the score's verify made, one per story tagged `immersive` among those the run wrote or
 * changed: the picture and what verify recorded for each frame. Only the ones that report lists, so a
 * filmstrip the agent's own verify left for an installed effect's story is not handed to the judge.
 */
function copyFilmstrips(project, dest, filmstrips = []) {
  for (const strip of filmstrips) {
    for (const rel of [strip.png, strip.json]) {
      const file = join(project, rel);
      if (existsSync(file)) cpSync(file, join(dest, "filmstrips", basename(dirname(rel)), basename(rel)));
    }
  }
}

/*
 * The agent is the slow step (minutes); `parallel` agents run at once (planConcurrency). Preparing the
 * next run and scoring the last one happen while agents work: a pipeline of prepare → agent → score.
 * `ahead` bounds the runs between the start of preparing and the end of their agent, so worktrees do not
 * pile up; scoring runs one at a time, since verify starts a browser and a dev server and two at once
 * slow each other down. --serial turns the overlap off. The gates are set once `parallel` is known.
 */
const serial = flag("serial");
let ahead;
let agents;
const preparing = semaphore(1);
let scoring;

async function stage(gate, fn) {
  await gate.acquire();
  try {
    return await fn();
  } finally {
    gate.release();
  }
}

async function runJob(job) {
  const dest = join(out, job.label);
  const wt = join(scratch, job.label);
  mkdirSync(dest, { recursive: true });
  let agent;
  let prepared;
  await ahead.acquire();
  let held = true;
  try {
    prepared = await stage(preparing, () => (log(`${job.label}: preparing`), prepare(job, wt)));
    agent = await stage(agents, () => (log(`${job.label}: running the agent`), runAgent(job, prepared.project)));
    if (agent.is_error) throw new Error(agent.result || "agent failed");
    const { result, before, ...rest } = agent;
    writeFileSync(join(dest, "agent.json"), `${JSON.stringify(rest, null, 2)}\n`);
    writeFileSync(join(dest, "final.md"), `${redact(result)}\n`);
    // An answered run keeps what the agent said before each answer, redacted the same way:
    // final-before-answer.md, then final-before-answer-2.md and so on.
    (before ?? []).forEach((text, i) => writeFileSync(join(dest, i ? `final-before-answer-${i + 1}.md` : "final-before-answer.md"), `${redact(text)}\n`));
    if (agent.dry) return;
    if (!serial) {
      ahead.release();
      held = false;
    }
    await stage(scoring, () => scoreRun(job, wt, prepared, result, dest));
  } catch (error) {
    // One run that fails to prepare or score is logged and left out; the others go on.
    process.exitCode = 1;
    log(`${job.label}: failed (${error.message.split("\n")[0]})`);
  } finally {
    if (held) ahead.release();
    if (!flag("keep")) await cleanUp(job.label, wt);
  }
}

/** Scores a run whose agent has finished: metrics (with what it reported about verify), its diff and screenshots. */
async function scoreRun(job, wt, prepared, finalText, dest) {
  log(`${job.label}: scoring`);
  const metrics = await score(job, prepared.project, prepared.before);
  if (metrics.error) throw new Error(metrics.error);
  // What the agent told the person about verify, next to what verify found.
  if (metrics.verify) metrics.verify.reported = reportedVerifyErrors(finalText);
  writeFileSync(join(dest, "metrics.json"), `${JSON.stringify(metrics, null, 2)}\n`);
  writeFileSync(join(dest, "diff.patch"), diff(wt));
  copyScreens(prepared.project, dest);
  copyFilmstrips(prepared.project, dest, metrics.verify?.filmstrips);
  // The run's notes as it left them: the brief, the variants record with the screenshots it kept of each
  // variant (the variants themselves are gone once one is chosen), an extension decision, the review.
  const work = join(prepared.project, ".pottery", "work");
  if (existsSync(work)) cpSync(work, join(dest, "work"), { recursive: true });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Removes a finished run's worktree and scratch files. On Windows a file can stay locked for a moment
 * after the processes that used it exit, so removal is retried, then done by hand; a run that cannot be
 * cleaned up is logged and left behind, never allowed to stop the runs after it.
 */
async function cleanUp(label, wt) {
  if (!existsSync(wt)) {
    sh("git", ["worktree", "prune"], repo);
    return;
  }
  let removed = false;
  for (let attempt = 1; attempt <= 3 && !removed; attempt++) {
    // node_modules paths pass Windows' 260-character limit; git needs core.longpaths to delete them.
    removed = (await run("git", ["-c", "core.longpaths=true", "worktree", "remove", "--force", wt], { cwd: repo })).status === 0;
    if (!removed && attempt < 3) await sleep(2000 * attempt);
  }
  if (!removed) {
    try {
      rmSync(wt, { recursive: true, force: true, maxRetries: 5, retryDelay: 1000 });
      sh("git", ["worktree", "prune"], repo);
    } catch (error) {
      log(`${label}: could not remove ${wt} (${error.message.split("\n")[0]}); delete it by hand`);
    }
  }
  try {
    rmSync(join(scratch, `${label}-config`), { recursive: true, force: true, maxRetries: 5, retryDelay: 1000 });
    rmSync(join(scratch, `${label}-before.json`), { force: true });
  } catch (error) {
    log(`${label}: could not remove its scratch files (${error.message.split("\n")[0]})`);
  }
}

async function judge(task, labels) {
  const prompt = [
    readFileSync(join(here, "judge.md"), "utf8"),
    `## The task\n\nPrompt the runs were given:\n\n> ${task.prompt}\n\n(${task.promptEn})\n\nRequirements:\n\n${task.requirements.map((r) => `- ${r}`).join("\n")}${task.answers.length ? (task.ordered ? `\n\nAnswers the person gives, in order, one each time a run ended a turn:\n\n${task.answers.map((a, i) => `${i + 1}. > ${a.replace(/\n/g, "\n   > ")}`).join("\n")}` : `\n\nAnswers the person gives if asked (sent once to a run that stopped to ask):\n\n> ${task.answers[0].replace(/\n/g, "\n> ")}`) : ""}`,
    `## The runs\n\n${labels.map((l) => `- ${l}`).join("\n")}`,
  ].join("\n\n");
  const reply = codex ? await codexTurn(run, model, out, prompt, { judging: true }) : await claudeJudge(task, prompt);
  if (reply.is_error) throw new Error(reply.result || "judge failed");
  const { result, session_id, ...judgeRun } = reply;
  const verdict = extractJson(result);
  if (verdict?.runs?.length !== labels.length || !labels.every((l) => verdict.runs.some((r) => r.label === l))) {
    throw new Error("Expected one verdict per run label");
  }
  writeFileSync(join(out, `judge-${task.id}.md`), result.replace(/[ \t]+$/gm, "").trimEnd() + "\n");
  writeFileSync(join(out, `judge-${task.id}.json`), `${JSON.stringify({ provider, model, ...judgeRun }, null, 2)}\n`);
  return verdict;
}

async function claudeJudge(task, prompt) {
  const configDir = join(scratch, `judge-${task.id}-config`);
  const release = isolatedConfig(configDir);
  let res;
  try {
    res = await run("claude", ["-p", "--output-format", "json", "--model", model, "--max-budget-usd", budget, "--strict-mcp-config", "--allowedTools", "Read,Glob,Grep"], { cwd: out, input: prompt, env: { ...process.env, CLAUDE_CONFIG_DIR: configDir } });
  } finally {
    release();
  }
  return JSON.parse(res.stdout);
}

// --finish <key.json>: a battery stopped early. Scores the runs whose agent finished but were not scored
// yet (their worktrees are still in the stopped battery's scratch folder, next to the key), then judges
// and summarizes every run that has an agent report and metrics.
const finishKey = opt("finish", undefined);
let plan;
let keyFile;
await preflight();
mkdirSync(scratch, { recursive: true });
if (finishKey) {
  keyFile = resolve(finishKey);
  scratch = dirname(keyFile);
  const entries = Object.entries(JSON.parse(readFileSync(keyFile, "utf8")));
  const withAgent = entries
    .filter(([label]) => existsSync(join(out, label, "agent.json")))
    .map(([label, k]) => ({ label, task: tasks.find((t) => t.id === k.task), config: k.config, run: k.run }))
    .filter((j) => j.task);
  parallel = await planConcurrency(withAgent.length);
  scoring = semaphore(scoreConcurrency || parallel);
  const unscored = withAgent.filter((j) => !existsSync(join(out, j.label, "metrics.json")) && existsSync(join(scratch, j.label)));
  if (unscored.length) log(`scoring ${unscored.length} runs left unscored, ${scoreConcurrency || parallel} at a time`);
  await Promise.all(
    unscored.map((job) =>
      stage(scoring, async () => {
        const wt = join(scratch, job.label);
        const dest = join(out, job.label);
        try {
          await scoreRun(job, wt, { project: join(wt, "examples", "order-table"), before: join(scratch, `${job.label}-before.json`) }, readFileSync(join(dest, "final.md"), "utf8"), dest);
        } catch (error) {
          process.exitCode = 1;
          log(`${job.label}: failed (${error.message.split("\n")[0]})`);
        } finally {
          if (!flag("keep")) await cleanUp(job.label, wt);
        }
      }),
    ),
  );
  plan = withAgent.filter((j) => existsSync(join(out, j.label, "metrics.json")));
  log(`finishing ${plan.length} of ${entries.length} runs in ${out}`);
} else {
  plan = tasks.flatMap((task) => configs.flatMap((config) => Array.from({ length: runs }, (_, i) => ({ task, config, run: i + 1 }))));
  const labels = blindLabels(plan.length);
  plan.forEach((job, i) => (job.label = labels[i]));
  mkdirSync(out, { recursive: true });
  // The key stays outside the results until the judges are done, so no judge can read it.
  keyFile = join(scratch, "key.json");
  writeFileSync(keyFile, JSON.stringify(Object.fromEntries(plan.map((j) => [j.label, { task: j.task.id, config: j.config, run: j.run }])), null, 2));
  log(`${tier}: ${plan.length} runs (${tasks.length} tasks × ${configs.length} configurations × ${runs}), ${provider} ${model} → ${out}, scratch key: ${keyFile}`);
  parallel = await planConcurrency(plan.length);
  ahead = semaphore(serial ? 1 : parallel + 1);
  agents = semaphore(parallel);
  // Scoring renders every story a run touched under the device matrix; a run that installs a page
  // template can take many minutes, so scoring keeps pace with the agents unless told otherwise.
  scoring = semaphore(scoreConcurrency || parallel);

  // Run jobs in a shuffled order so time of day or API load does not line up with a configuration.
  const shuffled = [...plan].sort(() => Math.random() - 0.5);
  // Every run joins the pipeline at once; the semaphores serve them in this order.
  await Promise.all(shuffled.map(runJob));
  if (!dryRun) plan = plan.filter((j) => existsSync(join(out, j.label, "metrics.json")));
}

const judged = {};
if (!dryRun && !flag("no-judge")) {
  // Judges run as many at a time as agents did: the same login rule applies.
  const judges = semaphore(parallel);
  await Promise.all(
    tasks
      .filter((t) => plan.some((j) => j.task.id === t.id))
      .map((task) =>
        stage(judges, async () => {
          log(`judging ${task.id}`);
          try {
            const verdict = await judge(task, plan.filter((j) => j.task.id === task.id).map((j) => j.label).sort());
            for (const r of verdict.runs ?? []) judged[r.label] = r;
          } catch (error) {
            process.exitCode = 1;
            console.error(`judge ${task.id} failed: ${error.message}`);
          }
        }),
      ),
  );
}

const key = JSON.parse(readFileSync(keyFile, "utf8"));
writeFileSync(join(out, "key.json"), `${JSON.stringify(key, null, 2)}\n`);
const read = (label, file) => {
  const path = join(out, label, file);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
};
const rows = plan.map((j) => ({ task: j.task.id, config: j.config, label: j.label, numbers: runNumbers(read(j.label, "metrics.json"), read(j.label, "agent.json"), judged[j.label]) }));
writeFileSync(join(out, "rows.json"), `${JSON.stringify(rows, null, 2)}\n`);
const partial = plan.length < Object.keys(key).length ? ` Incomplete: ${plan.length} of ${Object.keys(key).length} runs finished (see rows.json).` : "";
const most = finishKey ? Math.max(0, ...plan.map((j) => j.run)) : runs;
const tierLine = finishKey ? "" : `Tier: ${tier}${tier === "confirm" ? "" : " (one run per cell: a lead to test, not a difference to claim)"}. `;
const billing = codex ? "Codex CLI with ChatGPT login, high effort. Token totals include verified child sessions. Subscription charges are unavailable." : `Budget $${budget} a run.`;
if (codex && !dryRun) {
  const audits = plan.map(({ label, task, config }) => {
    const agent = read(label, "agent.json");
    const reviewAtDecision = agent.stops?.at(-1)?.changed.some((f) => /\.pottery\/work\/.*\/review\.md$/.test(f));
    return { label, task: task.id, config, answersSent: agent.answersSent, reviewAtDecision, ...agent.audit };
  });
  writeFileSync(join(out, "evidence.json"), JSON.stringify(audits, null, 2) + "\n");
}
const judging = dryRun ? "Dry run." : flag("no-judge") ? "No judge." : `Judged ${Object.keys(judged).length} of ${plan.length} runs.`;
const summary = `# Eval ${basename(out)}\n\n${tierLine}Model ${model}, up to ${most} runs per task and configuration. ${billing} ${judging} Judge dimensions: ${JUDGE_DIMENSIONS.join(", ")} (0-10, higher is better). Mean ± sd over runs.${partial}\n\n${summarize(rows)}`;
writeFileSync(join(out, "summary.md"), summary);
log(`done: ${join(out, "summary.md")}`);
