#!/usr/bin/env node
// Runs the eval battery: each task × configuration × run in its own git worktree, a Claude Code
// or Codex CLI agent (see README for isolation differences), then the
// score script, then a blind judge per task. Method after Astryx's vibe tests: naive prompts, isolated
// runs, a separate judge, repeated runs, differences claimed only beyond the spread.
//
//   node skills/evals/run.mjs [--tier targeted|screen|confirm] [--tasks 01,05,06] [--configs none,thin,full[,full-no-templates,full-no-effects,full-no-<skill>,full@<commit>]] [--runs n] [--model opus]
//                             [--budget 3] [--concurrency 2] [--out <dir>] [--keep] [--dry-run] [--no-judge]
//                             [--provider claude|codex] [--use-login] [--finish <key.json>] [--serial]
//
// Authentication: an empty config folder has no login, so either ANTHROPIC_API_KEY is set, or
// --use-login copies your Claude Code login file (and only that) into each run's config folder for the
// run's length. Also needs Chromium for Playwright, and a clean working tree: runs start from HEAD (or the commit a configuration names).
import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { agentEnv, ALLOWED, converse, isolatedConfig as isolated, judgeFolder, LOGIN_FILE, run, semaphore, stopLeftovers } from "./agent.mjs";
import { codexAgent, codexTurn, executable } from "./codex.mjs";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readProcess, transcriptLines, VERDICTS } from "./process.mjs";
import { blindLabels, deliveredAnswers, extractJson, JUDGE_DIMENSIONS, parseConfig, parseTask, redact, reportedVerifyErrors, runNumbers, stopState as stopStateOf, summarize, withoutEffects, withoutTemplates } from "./lib.mjs";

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
// `full@<commit>` is the same configuration on another commit: its skills, parts and tools, with this
// checkout's tasks, answers and judge, to compare the design system before and after a change.
const revisions = {};
for (const c of configs) {
  const { name, ref } = parseConfig(c);
  if (!CONFIGS.includes(name)) throw new Error(`unknown configuration ${name}; use ${CONFIGS.join(", ")}, or one of them with @<commit>`);
  try {
    revisions[c] = execFileSync("git", ["rev-parse", "--verify", "--quiet", "--end-of-options", `${ref ?? "HEAD"}^{commit}`], { cwd: repo, encoding: "utf8" }).trim();
  } catch {
    throw new Error(`${c}: no commit ${ref}`);
  }
}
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
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const out = resolve(opt("out", join(here, "results", stamp)));
// A --finish run works in the stopped battery's scratch folder (where its key file is), to score what was left.
let scratch = join(tmpdir(), "pottery-evals", stamp + "-" + randomUUID().slice(0, 8));

// The last two exist only for stories tagged `immersive`: reduced motion's still, and the poster with no WebGL.
const SCREEN_CONDITIONS = ["baseline", "viewport_360_input_touch", "colorScheme_dark", "lang_ko", "lang_pseudo", "motion_reduce", "gpu_none"];

const sh = (cmd, cmdArgs, cwd, extra = {}) => execFileSync(cmd, cmdArgs, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024, shell: process.platform === "win32" && cmd === "pnpm", ...extra });
/** `run`, failing on a non-zero exit, for setup steps that must succeed. */
async function exec(cmd, cmdArgs, cwd) {
  const res = await run(cmd, cmdArgs, { cwd, timeout: 20 * 60 * 1000 });
  if (res.status !== 0) throw new Error(`${cmd} ${cmdArgs.join(" ")} exited ${res.status}: ${res.stderr.trim().split(/\r?\n/).slice(-3).join(" ")}`);
  return res.stdout;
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

const isolatedConfig = (dir) => isolated(dir, {
  useLogin,
  onRefresh: () => { if (parallel > 1) log(`warning: a run refreshed the login while ${parallel} ran at once; if later runs fail to sign in, rerun with --concurrency 1`); },
});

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
    await run("claude", ["-p", "--output-format", "json", "--model", "haiku", "--max-budget-usd", "0.05", "--strict-mcp-config"], { cwd: scratch, input: "Reply with OK.", env: agentEnv(dir), timeout: 2 * 60 * 1000 });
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

/** A worktree at the configuration's commit with dependencies, a build, the configuration's skills and the task's setup committed as the starting point. */
// Asynchronous, so a run can be prepared while another run's agent works.
async function prepare(job, wt) {
  sh("git", ["worktree", "add", "--detach", wt, revisions[job.config]], repo);
  // The example is a consumer project. Keep repository contributor instructions
  // out of every configuration, including the no-skills control. Claude Code reads
  // CLAUDE.md from the folders above the project, so both names go.
  for (const file of ["AGENTS.md", "CLAUDE.md"]) rmSync(join(wt, file), { force: true });
  // The battery's own requirements and the record of what changed are not for the agent to read.
  for (const path of ["skills/evals", "docs", "CHANGELOG.md"]) rmSync(join(wt, path), { recursive: true, force: true });
  const config = parseConfig(job.config).name;
  await exec("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], wt);
  // Build the same registry in every worktree before applying configuration exclusions.
  await exec("pnpm", ["build"], wt);
  const project = join(wt, "examples", "order-table");
  const skills = join(project, codex ? ".agents" : ".claude", "skills");
  if (config === "thin") cpSync(join(here, "configs", "thin"), skills, { recursive: true });
  if (config === "full" || config.startsWith("full-no-")) cpSync(join(wt, "packages", "cli", "skills"), skills, { recursive: true, filter: (src) => !src.endsWith("README.md") });
  if (config === "full-no-templates") {
    const removed = removeTemplates(wt);
    log(`${job.label}: took out ${removed.length ? `the templates (${removed.join(", ")})` : "no templates: there are none at HEAD, so this run is the same as full"}`);
  }
  const configFile = CONFIG_FILES[config];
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
  sh("git", ["-c", "user.name=eval", "-c", "user.email=eval@localhost", "commit", "-q", "--allow-empty", "-m", "Start"], wt);
  // A start with no history: Claude Code tells the agent the recent commits, which differ between
  // commits under comparison and say what was changed.
  const start = sh("git", ["-c", "user.name=eval", "-c", "user.email=eval@localhost", "commit-tree", "HEAD^{tree}", "-m", "Start"], wt).trim();
  sh("git", ["reset", "-q", "--soft", start], wt);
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
  return [...new Set([...lines(sh("git", ["-c", "core.quotepath=false", "diff", "--name-only", "--relative", "HEAD"], project)), ...lines(sh("git", ["-c", "core.quotepath=false", "ls-files", "--others", "--exclude-standard"], project))])].sort();
}

/** What the project looks like when a run ends a turn (lib.mjs, stopState), read from its files. */
const stopState = (project) => stopStateOf(changedFiles(project), (file) => (existsSync(join(project, file)) ? readFileSync(join(project, file), "utf8") : ""));

/** Tools a task asks for beyond the shared list. `Agent` (subagents) was `Task` before Claude Code 2.1.63; both are allowed. */
const taskTools = (task) => task.runner.tools.flatMap((tool) => (tool === "Agent" ? ["Agent", "Task"] : [tool]));

async function runAgent(job, project) {
  if (codex) return codexAgent({ run, model, project, task: job.task, dryRun, stopState });
  const configDir = join(scratch, `${job.label}-config`);
  const cliArgs = ["-p", "--output-format", "json", "--permission-mode", "acceptEdits", "--model", model, "--strict-mcp-config", "--allowedTools", [...ALLOWED, ...taskTools(job.task)].join(","), "--disallowedTools", "WebFetch,WebSearch"];
  if (dryRun) return { dry: true, command: `claude ${cliArgs.join(" ")} --max-budget-usd ${budget}`, cwd: project, answers: job.task.ordered ? job.task.answers.length : undefined, runner: job.task.runner };
  const parse = (res) => {
    try {
      return JSON.parse(res.stdout);
    } catch {
      return { is_error: true, result: `no JSON from claude (exit ${res.status}): ${(res.stderr || res.stdout || "").slice(0, 2000)}` };
    }
  };
  const env = agentEnv(configDir);
  const release = isolatedConfig(configDir);
  try {
    const agent = await converse({
      task: job.task,
      budget: Number(budget),
      send: async (input, session, left) => parse(await run("claude", [...cliArgs, "--max-budget-usd", left.toFixed(4), ...(session ? ["--resume", session] : [])], { cwd: project, input, env })),
      stop: () => stopState(project),
      onReply: (text) => log(`${job.label}: the run ended a turn; sending ${text}`),
    });
    return { ...agent, end: stopState(project), runner: job.task.runner };
  } finally {
    release();
  }
}

const answersFor = (task, label) => deliveredAnswers(task, JSON.parse(readFileSync(join(out, label, "agent.json"), "utf8")));

async function score(job, project, before) {
  // The request's own words are not a leak of a template's example domain (sampleLeak).
  const request = join(scratch, `${job.label}-request.txt`);
  writeFileSync(request, [job.task.prompt, job.task.promptEn, ...answersFor(job.task, job.label)].filter(Boolean).join("\n"));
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
  let keep = flag("keep");
  try {
    prepared = await stage(preparing, () => (log(`${job.label}: preparing`), prepare(job, wt)));
    agent = await stage(agents, async () => {
      log(`${job.label}: running the agent`);
      try {
        return await runAgent(job, prepared.project);
      } finally {
        const stopped = dryRun ? 0 : await stopLeftovers(wt);
        if (stopped) log(`${job.label}: stopped ${stopped} processes it left running`);
      }
    });
    if (agent.is_error) throw new Error(agent.result || "agent failed");
    const { result, before, ...rest } = agent;
    writeFileSync(join(dest, "agent.json"), `${JSON.stringify(rest, null, 2)}\n`);
    writeFileSync(join(dest, "final.md"), `${redact(result)}\n`);
    // An answered run keeps what the agent said before each answer, redacted the same way:
    // final-before-answer.md, then final-before-answer-2.md and so on.
    (before ?? []).forEach((text, i) => writeFileSync(join(dest, i ? `final-before-answer-${i + 1}.md` : "final-before-answer.md"), `${redact(text)}\n`));
    if (agent.dry) return;
    if (!codex) saveProcess(job.label, dest);
    if (!serial) {
      ahead.release();
      held = false;
    }
    // A paid run that cannot be scored keeps its worktree, for --finish.
    const kept = keep;
    keep = true;
    await stage(scoring, () => scoreRun(job, wt, prepared, result, dest));
    keep = kept;
  } catch (error) {
    // One run that fails to prepare or score is logged and left out; the others go on.
    process.exitCode = 1;
    log(`${job.label}: failed (${error.message.split("\n")[0]})`);
  } finally {
    if (held) ahead.release();
    if (!keep) await cleanUp(job.label, wt);
    else if (!flag("keep")) log(`${job.label}: kept ${wt}; score it again with --finish ${keyFile}`);
  }
}

/** In what order the run designed (process.mjs), read before its transcript is deleted. Never stops a paid run. */
function saveProcess(label, dest) {
  try {
    const result = readProcess(transcriptLines(join(scratch, `${label}-config`, "projects")));
    writeFileSync(join(dest, "process.json"), `${JSON.stringify(result, null, 2)}\n`);
    log(`${label}: ${VERDICTS[result.verdict].en}`);
  } catch (error) {
    log(`${label}: could not read how it designed (${error.message.split("\n")[0]})`);
  }
}

/** Scores a run whose agent has finished: metrics (with what it reported about verify), its diff and screenshots. */
async function scoreRun(job, wt, prepared, finalText, dest) {
  log(`${job.label}: scoring`);
  // First what no later failure may lose: the diff, and the run's notes as it left them (the brief, the
  // variants record with the screenshots it kept of each variant, an extension decision, the review).
  writeFileSync(join(dest, "diff.patch"), diff(wt));
  const work = join(prepared.project, ".pottery", "work");
  if (existsSync(work)) cpSync(work, join(dest, "work"), { recursive: true });
  const metrics = await score(job, prepared.project, prepared.before);
  if (metrics.error) throw new Error(metrics.error);
  // What the agent told the person about verify, next to what verify found.
  if (metrics.verify) metrics.verify.reported = reportedVerifyErrors(finalText);
  writeFileSync(join(dest, "metrics.json"), `${JSON.stringify(metrics, null, 2)}\n`);
  copyScreens(prepared.project, dest);
  copyFilmstrips(prepared.project, dest, metrics.verify?.filmstrips);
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

/** One JSON file a run left in the results, or undefined. */
const read = (label, file) => {
  const path = join(out, label, file);
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
};

const skillNames = readdirSync(join(repo, "skills"), { withFileTypes: true }).filter((e) => e.isDirectory() && e.name.startsWith("pottery-")).map((e) => e.name);

async function judge(task, labels) {
  const prompt = [
    readFileSync(join(here, "judge.md"), "utf8"),
    `## The task\n\nPrompt the runs were given:\n\n> ${task.prompt}\n\n(${task.promptEn})\n\nRequirements:\n\n${task.requirements.map((r) => `- ${r}`).join("\n")}${task.answers.length ? (task.ordered ? `\n\nAnswers the person gives, in order, one each time a run ended a turn:\n\n${task.answers.map((a, i) => `${i + 1}. > ${a.replace(/\n/g, "\n   > ")}`).join("\n")}` : `\n\nAnswers the person gives if asked (sent once to a run that stopped to ask):\n\n> ${task.answers[0].replace(/\n/g, "\n> ")}`) : ""}${task.choice ? `\n\nWhat the person says, once, to a run that stopped to show variants:\n\n> ${task.choice.replace(/\n/g, "\n> ")}` : ""}`,
    `## The runs\n\n${labels.map((l) => `- ${l}: ${answersFor(task, l).length} scripted answers received${read(l, "agent.json")?.choiceSent ? ", and the choice between its variants" : ""}`).join("\n")}`,
    "Score the delivered result against the same requirements. Distinguish an unasked business question from a requirement explicitly supplied and then ignored.",
  ].join("\n\n");
  const entries = Object.values(JSON.parse(readFileSync(keyFile, "utf8")));
  // Runs from several commits were checked by different rules, so their Drift does not compare.
  const folder = judgeFolder({ out, labels, skills: skillNames, drift: new Set(entries.map((k) => k.commit)).size === 1 });
  let reply;
  try {
    reply = codex ? await codexTurn(run, model, folder, prompt, { judging: true }) : await claudeJudge(task, prompt, folder);
  } finally {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 1000 });
  }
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

async function claudeJudge(task, prompt, cwd) {
  const configDir = join(scratch, `judge-${task.id}-config`);
  const release = isolatedConfig(configDir);
  let res;
  try {
    res = await run("claude", ["-p", "--output-format", "json", "--model", model, "--max-budget-usd", budget, "--strict-mcp-config", "--allowedTools", "Read,Glob,Grep"], { cwd, input: prompt, env: agentEnv(configDir) });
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
          if (!flag("keep")) await cleanUp(job.label, wt);
        } catch (error) {
          process.exitCode = 1;
          log(`${job.label}: failed (${error.message.split("\n")[0]}); kept ${wt}`);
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
  writeFileSync(keyFile, JSON.stringify(Object.fromEntries(plan.map((j) => [j.label, { task: j.task.id, config: j.config, commit: revisions[j.config], run: j.run }])), null, 2));
  log(`${tier}: ${plan.length} runs (${tasks.length} tasks × ${configs.length} configurations × ${runs}), ${configs.map((c) => `${c} on ${revisions[c].slice(0, 8)}`).join(", ")}, ${provider} ${model} → ${out}, scratch key: ${keyFile}`);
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
const commits = [...new Set(Object.values(key).map((k) => `${k.config} ${k.commit?.slice(0, 8) ?? "(not recorded)"}`))].join(", ");
const judging = dryRun ? "Dry run." : flag("no-judge") ? "No judge." : `Judged ${Object.keys(judged).length} of ${plan.length} runs.`;
const summary = `# Eval ${basename(out)}\n\n${tierLine}Commits: ${commits}. Model ${model}, up to ${most} runs per task and configuration. ${billing} ${judging} Judge dimensions: ${JUDGE_DIMENSIONS.join(", ")} (0-10, higher is better). Mean ± sd over runs.${partial}\n\n${summarize(rows)}`;
writeFileSync(join(out, "summary.md"), summary);
log(`done: ${join(out, "summary.md")}`);
