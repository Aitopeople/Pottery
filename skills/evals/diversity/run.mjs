#!/usr/bin/env node
// The diversity benchmark: twelve pages with different jobs, built from an empty project with four versions of
// Pottery. See README.md. Only `run --execute` starts a model.
//
//   node skills/evals/diversity/run.mjs prepare --work <dir> [--base <ref>] [--candidate <ref>|worktree] [--conditions A,B,C,D]
//   node skills/evals/diversity/run.mjs run     --work <dir> [--scenarios 01,04] [--runs 1] [--model opus] [--budget 3] [--use-login] [--execute]
//   node skills/evals/diversity/run.mjs measure --work <dir> [--remeasure]
//   node skills/evals/diversity/run.mjs report  --work <dir>
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ALLOWED, isolatedConfig, LOGIN_FILE, run as start } from "../agent.mjs";
import { redact } from "../lib.mjs";
import { captureProject, chromium } from "./capture.mjs";
import { checkout, CONDITIONS, snapshot } from "./conditions.mjs";
import { describe, sourceUse, summarizeCondition, table } from "./metrics.mjs";
import { answers, promptFor, scenarios } from "./scenarios.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../../..");
const [step, ...args] = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name, fallback) => (flag(name) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const write = (file, value) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof value === "string" ? value : `${JSON.stringify(value, null, 2)}\n`);
};
const log = (...m) => console.log(`[${new Date().toLocaleTimeString()}]`, ...m);

if (!["prepare", "run", "measure", "report"].includes(step) || !opt("work")) throw new Error("Usage: run.mjs prepare|run|measure|report --work <dir outside this checkout>");
const work = resolve(opt("work"));
const inside = (dir) => !relative(dir, work).startsWith("..") && relative(dir, work) !== work;
if (inside(repo) || inside(resolve(tmpdir()))) throw new Error("--work must be outside this checkout and the user's Temp folder.");
const tmp = join(work, "tmp");
mkdirSync(tmp, { recursive: true });
const env = { ...process.env, TEMP: tmp, TMP: tmp, TMPDIR: tmp, POTTERY_LANG: "en" };
const conditions = opt("conditions", "A,B,C,D").split(",");
for (const c of conditions) if (!CONDITIONS[c]) throw new Error(`unknown condition ${c}; use ${Object.keys(CONDITIONS).join(", ")}`);

/** A command that has to work. */
async function must(cmd, cmdArgs, cwd) {
  const res = await start(cmd, cmdArgs, { cwd, env, timeout: 20 * 60 * 1000 });
  if (res.status !== 0) throw new Error(`${cmd} ${cmdArgs.join(" ")} exited ${res.status}: ${(res.stderr + res.stdout).trim().split(/\r?\n/).slice(-6).join(" ")}`);
  return res.stdout;
}

/** Files and size of a folder, for the record AGENTS.md asks of large checks. */
function footprint(dir) {
  let files = 0;
  let bytes = 0;
  for (const entry of existsSync(dir) ? readdirSync(dir, { withFileTypes: true, recursive: true }) : []) {
    if (!entry.isFile()) continue;
    files++;
    bytes += statSync(join(entry.parentPath, entry.name)).size;
  }
  return { files, megabytes: Math.round(bytes / 1e6) };
}
const record = (event) => {
  const file = join(work, "footprint.json");
  write(file, [...(existsSync(file) ? read(file) : []), { event, at: new Date().toISOString(), work: footprint(work) }]);
};

/** Builds and packs one version, then makes the empty project its runs start from. The packed files are all a run can see of it. */
async function prepare(condition, refs) {
  const dir = join(work, condition);
  if (existsSync(join(dir, "condition.json"))) return log(`${condition}: ready`);
  const source = join(dir, "source");
  const starter = join(dir, "starter");
  // In the project, because a lockfile records a packed file by its path from there and runs copy the project.
  const packs = join(starter, "vendor");
  log(`${condition}: ${CONDITIONS[condition].name}`);
  mkdirSync(packs, { recursive: true });
  const changed = checkout(repo, source, condition, refs);
  try {
    await must("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], source);
    await must("pnpm", ["build"], source);
    await must("pnpm", ["--filter", "./packages/*", "--filter", "./design-system", "pack", "--pack-destination", packs], source);
  } finally {
    await must("git", ["-c", "core.longpaths=true", "worktree", "remove", "--force", source], repo).catch((error) => log(`left behind: ${source} (${error.message.split("\n")[0]})`));
  }
  cpSync(join(here, "starter"), starter, { recursive: true });
  renameSync(join(starter, "gitignore"), join(starter, ".gitignore"));
  const tarball = (id) => `file:./vendor/${readdirSync(packs).find((f) => new RegExp(`^ptry-${id}-\\d.*\\.tgz$`).test(f))}`;
  write(join(starter, "pnpm-workspace.yaml"), `overrides:\n${["core", "cli", "dashboard", "design-system"].map((id) => `  "@ptry/${id}": ${JSON.stringify(tarball(id))}`).join("\n")}\nstrictDepBuilds: false\n`);
  await must("pnpm", ["install", "--prefer-offline"], starter);
  const cli = join(starter, "node_modules/@ptry/cli/dist/index.js");
  const said = await must(process.execPath, [cli, "init", "--package", "@ptry/design-system", "--components", "button"], starter);
  const missing = /pnpm add (.+)/.exec(said)?.[1];
  if (missing) await must("pnpm", ["add", "--prefer-offline", ...missing.trim().split(/\s+/)], starter);
  await must(process.execPath, [cli, "check"], starter);
  // Runs install from the lockfile; copying node_modules would break its links.
  rmSync(join(starter, "node_modules"), { recursive: true, force: true });
  write(join(dir, "condition.json"), { condition, name: CONDITIONS[condition].name, ...refs, changed });
  record(`prepared ${condition}`);
}

const project = (label) => join(work, "runs", label, "project");
const keyFile = join(work, "key.json");
const key = () => (existsSync(keyFile) ? read(keyFile) : {});
const same = (a, b) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
/** Whether the page is still the starter's empty one, or gone. */
const isBlank = (label) => {
  const file = join(project(label), "src/pages/home.tsx");
  return !existsSync(file) || same(readFileSync(file, "utf8"), readFileSync(join(here, "starter/src/pages/home.tsx"), "utf8"));
};

/** One page: a fresh project and a fresh config folder, the prompt, and the scripted answers when it stops before building. */
async function build(label, scenario, condition) {
  const dir = join(work, "runs", label);
  cpSync(join(work, condition, "starter"), project(label), { recursive: true });
  await must("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], project(label));
  for (const git of [["init", "-q"], ["add", "-A"], ["-c", "user.name=eval", "-c", "user.email=eval@localhost", "commit", "-qm", "start"]]) await must("git", git, project(label));
  const config = join(tmp, `config-${label}`);
  const release = isolatedConfig(config, { useLogin: flag("use-login") });
  const turns = [];
  try {
    const left = () => budget - turns.reduce((sum, t) => sum + (t.total_cost_usd ?? 0), 0);
    const ask = async (input, resume) => {
      const res = await start("claude", ["-p", "--output-format", "json", "--permission-mode", "acceptEdits", "--model", model, "--max-budget-usd", left().toFixed(2), "--strict-mcp-config", "--allowedTools", ALLOWED.join(","), "--disallowedTools", "WebFetch,WebSearch", ...(resume ? ["--resume", resume] : [])], { cwd: project(label), input, env: { ...env, CLAUDE_CONFIG_DIR: config } });
      try {
        turns.push(JSON.parse(res.stdout));
      } catch {
        turns.push({ is_error: true, result: `no JSON from claude (exit ${res.status}): ${(res.stderr || res.stdout).slice(0, 2000)}` });
      }
    };
    await ask(promptFor(scenario));
    for (const answer of answers(scenario)) {
      const last = turns.at(-1);
      if (last.is_error || !last.session_id || !isBlank(label) || left() < 0.05) break;
      await ask(answer, last.session_id);
    }
  } finally {
    release();
    rmSync(config, { recursive: true, force: true, maxRetries: 5, retryDelay: 1000 });
  }
  const last = turns.at(-1);
  write(join(dir, "agent.json"), { model, budget, stops: turns.length - 1, error: Boolean(last.is_error), cost: turns.reduce((sum, t) => sum + (t.total_cost_usd ?? 0), 0), turns: turns.reduce((sum, t) => sum + (t.num_turns ?? 0), 0), minutes: Math.round(turns.reduce((sum, t) => sum + (t.duration_ms ?? 0), 0) / 60_000) });
  write(join(dir, "said.md"), `${turns.map((t) => redact(String(t.result ?? ""))).join("\n\n---\n\n")}\n`);
}

/** The run's own source: what it wrote or changed under src, without the components `pottery add` copied. */
function ownFiles(dir) {
  const list = (gitArgs) => execFileSync("git", gitArgs, { cwd: dir, encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
  const files = [...list(["diff", "--name-only", "HEAD"]), ...list(["ls-files", "--others", "--exclude-standard"])];
  return Object.fromEntries(files.filter((f) => /^src\/.*\.tsx?$/.test(f) && !/^src\/(components\/ui|lib)\//.test(f) && existsSync(join(dir, f))).map((f) => [f, readFileSync(join(dir, f), "utf8")]));
}

/** A tool's output without colors or stack lines. */
const plain = (text) => text.replace(/\x1b\[[0-9;]*m/g, "").split(/\r?\n/).filter((line) => !/^\s+at /.test(line)).join("\n").trim();

const json = (text) => { try { return JSON.parse(text); } catch { return undefined; } };

/** What a class may do to a component comes from the run's own design system, which differs by condition, so these two are not compared. */
const NOT_COMPARED = new Set(["layout-only-classname", "no-reach-in-selectors"]);

/** Builds, opens and checks one finished run. Every condition is judged by this checkout's `check`. */
async function measure(browser, label) {
  const dir = join(work, "runs", label);
  const at = project(label);
  const agent = read(join(dir, "agent.json"));
  const lock = json(existsSync(join(at, "pottery.lock")) ? readFileSync(join(at, "pottery.lock"), "utf8") : "{}");
  const result = { stops: agent.stops, ok: false, source: sourceUse(ownFiles(at), lock) };
  const vite = await start("pnpm", ["exec", "vite", "build"], { cwd: at, env });
  if (vite.status === 0 && !isBlank(label)) {
    const windows = await captureProject(browser, at, join(dir, "screens"));
    const errors = Object.values(windows).flatMap((w) => w.errors);
    if (windows.desktop.tree.children?.length) result.ok = !errors.length;
    if (result.ok) result.page = describe(windows.desktop);
    result.errors = errors;
  } else result.errors = [vite.status === 0 ? "the page was never built" : plain(vite.stderr + vite.stdout).slice(0, 900)];
  const cli = join(at, "node_modules/@ptry/cli/dist/index.js");
  const judge = join(repo, "packages/cli/dist/index.js");
  const check = json((await start(process.execPath, [judge, "check", "--format", "json"], { cwd: at, env })).stdout);
  const found = check?.files?.filter((f) => !/^src\/(components\/ui|lib)\//.test(f.file)).flatMap((f) => f.findings.filter((x) => !x.exception && !x.baseline && !NOT_COMPARED.has(x.rule)));
  if (found) result.check = { errors: found.filter((f) => f.severity === "error").length, warnings: found.filter((f) => f.severity !== "error").length, rules: [...new Set(found.map((f) => f.rule))] };
  if (result.ok) {
    const verify = await start(process.execPath, [cli, "verify", "src/pages/home.tsx", "--format", "json"], { cwd: at, env });
    const report = json(verify.stdout);
    result.verify = { failed: verify.status !== 0, summary: report?.summary ?? (verify.stderr || verify.stdout).slice(-600) };
  }
  write(join(dir, "result.json"), result);
  log(`${label}: ${result.ok ? "measured" : `no page (${result.errors[0]?.split("\n")[0]})`}`);
}

/** Pictures side by side by scenario, labels only. The key is a separate file, for after the scores are written. */
function reviewSheet(labels, keys) {
  const cell = (label) => `<figure><img src="runs/${label}/screens/desktop.png" alt="${label}, desktop"><img class="phone" src="runs/${label}/screens/phone.png" alt="${label}, phone"><figcaption>${label} · <a href="runs/${label}/screens/desktop-full.png">whole page</a> · <a href="runs/${label}/screens/desktop-dark.png">dark</a></figcaption></figure>`;
  const parts = scenarios.filter((s) => labels.some((l) => keys[l].scenario === s.id)).map((s) => `<section><h2>${s.id} ${s.ko}</h2><p>${s.job}</p><div>${labels.filter((l) => keys[l].scenario === s.id).sort().map(cell).join("")}</div></section>`);
  return `<!doctype html><meta charset="utf-8"><title>Pages by job</title><style>body{font:15px/1.5 system-ui;margin:32px;background:#fff;color:#111}section{margin-bottom:56px}div{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:24px}figure{margin:0;display:grid;grid-template-columns:4fr 1fr;gap:8px;align-items:start}img{width:100%;border:1px solid #ccc}figcaption{grid-column:1/-1}</style>${parts.join("")}`;
}

const CRITERIA = ["does its job", "finish", "hierarchy", "suits its content", "use of space", "consistent system", "right parts", "accessible", "holds on a phone"];

const model = opt("model", "opus");
const budget = Number(opt("budget", "3"));

if (step === "prepare") {
  const git = (...gitArgs) => execFileSync("git", gitArgs, { cwd: repo, encoding: "utf8" }).trim();
  const wanted = opt("candidate", "HEAD");
  const candidate = wanted === "worktree" ? snapshot(repo) : git("rev-parse", wanted);
  if (wanted === "HEAD" && git("status", "--porcelain")) console.warn("Uncommitted changes are not included; pass --candidate worktree to include them.");
  const base = git("rev-parse", opt("base", "HEAD"));
  if (base === candidate) throw new Error("--base and --candidate are the same version.");
  record("before");
  for (const condition of conditions) await prepare(condition, { base, candidate });
}

if (step === "run") {
  const chosen = opt("scenarios", scenarios.map((s) => s.id).join(",")).split(",").map((id) => scenarios.find((s) => s.id === id) ?? (() => { throw new Error(`unknown scenario ${id}`); })());
  const count = Number(opt("runs", "1"));
  const jobs = chosen.flatMap((scenario) => conditions.flatMap((condition) => Array.from({ length: count }, (_, i) => ({ scenario, condition, run: i + 1 }))));
  for (const c of conditions) if (!existsSync(join(work, c, "condition.json"))) throw new Error(`condition ${c} is not prepared`);
  const versions = conditions.map((c) => read(join(work, c, "condition.json")));
  if (new Set(versions.map((v) => `${v.base} ${v.candidate}`)).size > 1) throw new Error("The conditions were prepared from different versions.");
  log(`${jobs.length} runs (${chosen.length} pages × ${conditions.length} conditions × ${count}), ${model}, at most $${budget} each: $${jobs.length * budget} in all`);
  if (!flag("execute")) {
    for (const s of chosen) console.log(`  ${s.id} ${promptFor(s)}`);
    log("Nothing was run. Add --execute to start the model.");
  } else {
    if (flag("use-login") ? !existsSync(LOGIN_FILE) : !process.env.ANTHROPIC_API_KEY) throw new Error("Set ANTHROPIC_API_KEY, or pass --use-login with a Claude Code login file.");
    // One at a time, shuffled, so load and time of day do not line up with a condition.
    for (const job of jobs.map((j) => [Math.random(), j]).sort((a, b) => a[0] - b[0]).map(([, j]) => j)) {
      const label = `page-${randomBytes(3).toString("hex")}`;
      write(keyFile, { ...key(), [label]: { scenario: job.scenario.id, condition: job.condition, run: job.run, model, budget } });
      log(`${label}: building`);
      try {
        await build(label, job.scenario, job.condition);
      } catch (error) {
        process.exitCode = 1;
        write(join(work, "runs", label, "agent.json"), { model, budget, stops: 0, error: true, failed: error.message.slice(0, 600) });
        log(`${label}: failed (${error.message.split("\n")[0]})`);
      }
    }
    record("runs finished");
  }
}

if (step === "measure") {
  const browser = await (await chromium()).launch();
  try {
    for (const label of Object.keys(key())) {
      const dir = join(work, "runs", label);
      if (!existsSync(join(dir, "agent.json")) || (existsSync(join(dir, "result.json")) && !flag("remeasure"))) continue;
      if (!existsSync(project(label))) write(join(dir, "result.json"), { stops: 0, ok: false, errors: ["the project was never made"] });
      else {
        try {
          await measure(browser, label);
        } catch (error) {
          // One page that does not open is that run's failure, not the end of the others.
          write(join(dir, "result.json"), { stops: read(join(dir, "agent.json")).stops, ok: false, errors: [error.message.slice(0, 900)] });
          log(`${label}: could not be measured (${error.message.split("\n")[0]})`);
        }
      }
    }
  } finally {
    await browser.close();
  }
  record("measured");
}

if (step === "report") {
  const keys = key();
  const labels = Object.keys(keys).filter((l) => existsSync(join(work, "runs", l, "result.json")));
  if (!labels.length) throw new Error("Nothing is measured yet, so there is nothing to report.");
  const byCondition = {};
  for (const c of Object.keys(CONDITIONS)) {
    const runs = labels.filter((l) => keys[l].condition === c).map((l) => ({ ...keys[l], ...read(join(work, "runs", l, "result.json")) }));
    if (runs.length) byCondition[c] = summarizeCondition(runs);
  }
  const conditionsRun = Object.keys(byCondition).map((c) => read(join(work, c, "condition.json")));
  const missing = Object.keys(keys).length - labels.length;
  write(join(work, "summary.json"), byCondition);
  write(join(work, "summary.md"), `# Pages by job\n\n${labels.length} runs measured${missing ? `, ${missing} not measured` : ""}. Model ${[...new Set(labels.map((l) => keys[l].model))].join(", ")}. Baseline \`${conditionsRun[0].base.slice(0, 8)}\`, candidate \`${conditionsRun[0].candidate.slice(0, 8)}\`.\n\n${conditionsRun.map((c) => `- **${c.condition}**: ${c.name}, ${c.changed.length} files differ from the baseline`).join("\n")}\n\n${table(byCondition)}\n\nNumbers near each other with one run per cell are not a difference. Read them next to the filled-in review.\n`);
  write(join(work, "review.html"), reviewSheet(labels.filter((l) => existsSync(join(work, "runs", l, "screens"))), keys));
  if (!existsSync(join(work, "review.csv"))) write(join(work, "review.csv"), `scenario,page,${CRITERIA.join(",")},note\n${labels.sort((a, b) => keys[a].scenario.localeCompare(keys[b].scenario) || a.localeCompare(b)).map((l) => `${keys[l].scenario},${l},${CRITERIA.map(() => "").join(",")},`).join("\n")}\n`);
  log(`wrote summary.md, summary.json, review.html and review.csv in ${work}`);
}
