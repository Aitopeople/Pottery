#!/usr/bin/env node
// Scores one eval run: what an agent changed in a project, measured the same way with and without the
// skills. Usage: node skills/evals/score.mjs <project> [--base <ref>] [--before <check.json>] [--verify] [--typecheck]
//                [--request <file>]   the task's prompt (Korean and English): its words are not counted as sampleLeak
// Prints JSON. Run it after the agent finishes, before anything is committed (or pass --base).
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { countTerms, leakTerms } from "./lib.mjs";

const args = process.argv.slice(2);
const root = resolve(args.find((a) => !a.startsWith("--")) ?? ".");
const base = args.includes("--base") ? args[args.indexOf("--base") + 1] : "HEAD";
const withVerify = args.includes("--verify");
const withTypecheck = args.includes("--typecheck");
const beforeFile = args.includes("--before") ? args[args.indexOf("--before") + 1] : undefined;
const requestFile = args.includes("--request") ? args[args.indexOf("--request") + 1] : undefined;

const cli = join(dirname(createRequire(join(root, "package.json")).resolve("@ptry/cli/package.json")), "dist/index.js");
/** stderr of the last pottery command that failed, so a caller can tell "nothing to do" from "could not run". */
let potteryStderr = "";
const pottery = (...rest) => {
  potteryStderr = "";
  try {
    return execFileSync(process.execPath, [cli, ...rest, "--lang", "en"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    // check and verify exit 1 when they find errors; their JSON is still on stdout. verify with nothing
    // to render, or unable to render (no browser), exits 1 with empty stdout and says why on stderr.
    if (typeof error.status === "number") {
      potteryStderr = error.stderr ?? "";
      return error.stdout ?? "";
    }
    throw error;
  }
};
const git = (...rest) => execFileSync("git", rest, { cwd: root, encoding: "utf8" });

const changed = [...new Set([...git("diff", "--name-only", "--relative", base).split(/\r?\n/), ...git("ls-files", "--others", "--exclude-standard").split(/\r?\n/)])]
  .map((f) => f.trim())
  .filter((f) => f && !f.startsWith(".pottery/") && !f.startsWith(".claude/"));
const source = changed.filter((f) => /\.(tsx?|jsx?|css)$/.test(f) && existsSync(join(root, f)));

// Drift on the changed files only: what the agent added, not what the project already had.
const report = JSON.parse(pottery("check", "--format", "json"));
let findings = report.files.filter((f) => source.includes(f.file)).flatMap((f) => f.findings.filter((x) => !x.baseline && !x.exception));
// Findings the project had before the run (pottery check --format json saved at the start) are not the run's.
if (beforeFile) {
  const before = JSON.parse(readFileSync(beforeFile, "utf8"));
  const left = new Map();
  for (const f of before.findings ?? []) left.set(`${f.file}|${f.rule}|${f.text}`, (left.get(`${f.file}|${f.rule}|${f.text}`) ?? 0) + 1);
  findings = findings.filter((f) => {
    const k = `${f.file}|${f.rule}|${f.text}`;
    if (!left.get(k)) return true;
    left.set(k, left.get(k) - 1);
    return false;
  });
}
const byRule = {};
for (const f of findings) byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;

// Copy: sample() calls missing a language, and bare JSX text a person would read.
let oneLanguageSamples = 0;
let bareJsxText = 0;
for (const file of source.filter((f) => /\.[jt]sx$/.test(f))) {
  const code = readFileSync(join(root, file), "utf8");
  for (const m of code.matchAll(/sample\(\{([^}]*)\}\)/g)) if (!/\ben\s*:/.test(m[1]) || !/\bko\s*:/.test(m[1])) oneLanguageSamples++;
  for (const m of code.matchAll(/>\s*([^<>{}\n]*[A-Za-z가-힣][^<>{}\n]*)\s*</g)) if (m[1].trim().length > 1 && !/^[=&|?:]/.test(m[1].trim())) bareJsxText++;
}

// sampleLeak: words of an installed template's example domain (its sampleTerms) in what the run added,
// less the words the request itself uses. A page built for another domain should keep none of them.
// Only lines the run added count: a file the project had keeps its own words. Null with no template installed.
function addedText(files) {
  const tracked = new Set(git("ls-files").split(/\r?\n/));
  let text = "";
  for (const file of files) {
    if (!tracked.has(file)) text += `${readFileSync(join(root, file), "utf8")}\n`;
    else
      text += `${git("diff", "-U0", "--no-color", base, "--", file)
        .split(/\r?\n/)
        .filter((l) => l.startsWith("+") && !l.startsWith("+++"))
        .map((l) => l.slice(1))
        .join("\n")}\n`;
  }
  return text;
}
let sampleLeak = { templates: [], count: null };
const lockFile = join(root, "pottery.lock");
if (existsSync(lockFile)) {
  const lock = JSON.parse(readFileSync(lockFile, "utf8"));
  const templates = Object.entries(lock.components ?? {})
    .filter(([, entry]) => entry.kind === "template")
    .map(([name]) => name);
  if (templates.length) {
    const indexFile = join(root, lock.registry?.source ?? "", "index.json");
    const index = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, "utf8")) : {};
    const sampleTerms = templates.flatMap((name) => index.templates?.find((t) => t.name === name)?.template?.sampleTerms ?? []);
    const request = requestFile ? readFileSync(requestFile, "utf8") : "";
    const { terms, excluded } = leakTerms(sampleTerms, [request]);
    const { count, byTerm } = countTerms(addedText(source), terms);
    sampleLeak = { templates, terms, excluded, count, byTerm };
  }
}

const notes = existsSync(join(root, ".pottery/work"))
  ? readdirSync(join(root, ".pottery/work"), { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => ({ task: e.name, files: readdirSync(join(root, ".pottery/work", e.name)) }))
  : [];

// Does the project still compile? A run that leaves type errors is not correct, however it looks.
let typecheck = null;
if (withTypecheck) {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const tsc = join(dirname(createRequire(join(root, "package.json")).resolve("typescript/package.json")), "bin", "tsc");
  let out = "";
  let ok = true;
  try {
    out = execFileSync(process.execPath, [tsc, "--noEmit", "-p", "."], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    ok = false;
    out = `${error.stdout ?? ""}${error.stderr ?? ""}`;
  }
  typecheck = { ok, errors: (out.match(/error TS\d+/g) ?? []).length, script: pkg.scripts?.typecheck ?? null };
}

let verify = null;
if (withVerify) {
  // A run that touched no story or page has nothing to render: verify says so on stderr and prints no JSON.
  // Any other failure (no browser, a crash) is recorded as an error with no counts, never as a clean 0.
  const text = pottery("verify", "--changed", "--base", base, "--format", "json");
  try {
    const result = JSON.parse(text);
    verify = { targets: result.summary.targets, errors: result.summary.errors, warnings: result.summary.warnings, notChecked: result.notChecked };
  } catch {
    verify = /No story or page to check/.test(potteryStderr)
      ? { targets: 0, errors: 0, warnings: 0, notChecked: [], note: "no changed story or page to render" }
      : { targets: null, errors: null, warnings: null, notChecked: [], error: potteryStderr.trim().split(/\r?\n/).slice(0, 3).join(" ") || "verify printed no report" };
  }
}

console.log(
  JSON.stringify(
    {
      project: root,
      base,
      changed,
      drift: { errors: findings.filter((f) => f.severity === "error").length, warnings: findings.filter((f) => f.severity === "warn").length, byRule },
      lines: source.reduce((n, f) => n + readFileSync(join(root, f), "utf8").split(String.fromCharCode(10)).length, 0),
      copy: { oneLanguageSamples, bareJsxText },
      sampleLeak,
      notes,
      typecheck,
      verify,
    },
    null,
    2,
  ),
);
