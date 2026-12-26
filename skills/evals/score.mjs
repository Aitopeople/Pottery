#!/usr/bin/env node
// Scores one eval run: what an agent changed in a project, measured the same way with and without the
// skills. Usage: node skills/evals/score.mjs <project> [--base <ref>] [--before <check.json>] [--verify] [--typecheck]
//                [--request <file>]   prompt in both languages and delivered replies, excluded from sampleLeak
// Prints JSON. Run it after the agent finishes, before anything is committed (or pass --base).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { countTerms, isEffectFinding, leakTerms, unrenderable } from "./lib.mjs";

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
const git = (...rest) => execFileSync("git", ["-c", "core.quotepath=false", ...rest], { cwd: root, encoding: "utf8" });

const everyTouched = [...new Set([...git("diff", "--name-only", "--relative", base).split(/\r?\n/), ...git("ls-files", "--others", "--exclude-standard").split(/\r?\n/)])].map((f) => f.trim()).filter(Boolean);
const touched = everyTouched.filter((f) => !f.startsWith(".pottery/") && !f.startsWith(".claude/"));

// What the run wrote: the files it touched, less copies `pottery add` installed and the run left as
// installed (their content still matches pottery.lock, as `modified` judges it). Those copies are the
// design system's own code, verified there; counting them buried a run's work under ~300 stories of
// installed components and their errors, and an untouched template counted as the run's own words.
const lock = existsSync(join(root, "pottery.lock")) ? JSON.parse(readFileSync(join(root, "pottery.lock"), "utf8")) : null;
const installedHashes = new Map(Object.values(lock?.components ?? {}).flatMap((entry) => Object.entries(entry.files ?? {})));
const templateFiles = new Set(Object.values(lock?.components ?? {}).flatMap((entry) => (entry.kind === "template" ? Object.keys(entry.files ?? {}) : [])));
const PROVENANCE = /^\/\/ pottery: \S+@\S+ \S+ sha256:[0-9a-f]{12}\b[^\n]*\n/;
const lockHash = (text) => createHash("sha256").update(text.replace(/\r\n/g, "\n").replace(PROVENANCE, "")).digest("hex");
const untouchedCopy = (f) => installedHashes.has(f) && existsSync(join(root, f)) && lockHash(readFileSync(join(root, f), "utf8")) === installedHashes.get(f);
const copies = touched.filter(untouchedCopy);
const changed = touched.filter((f) => !copies.includes(f));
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
// `count` is the leak in what the run wrote or changed. `leftAsInstalled` counts the same words in template
// files the run installed and never adapted: the example still sitting in the project, a separate signal.
let sampleLeak = { templates: [], count: null };
if (lock) {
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
    const leftFiles = copies.filter((f) => templateFiles.has(f));
    const left = countTerms(leftFiles.map((f) => readFileSync(join(root, f), "utf8")).join("\n"), terms);
    sampleLeak = { templates, terms, excluded, count, byTerm, leftAsInstalled: left.count, leftFiles: leftFiles.length };
  }
}

// Effects and scenes in what the run wrote: canvases and scroll scenes in its own files, the marketing
// recipes it installed, and the effects it wrote itself (a file that calls defineEffect and is not an
// untouched installed copy; `pottery add effect <name> --as <new>` copies are the run's own code).
// `used` is what an app screen should have none of, unless the person asked for it knowing the cost.
function recipeSurface(name) {
  const system = lock?.registry?.source ? join(root, lock.registry.source, "..") : null;
  const indexFile = lock?.registry?.source ? join(root, lock.registry.source, "index.json") : null;
  const built = indexFile && existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, "utf8")).recipes?.find((r) => r.name === name)?.recipe?.surface : undefined;
  if (built) return built;
  const item = system ? join(system, "recipes", name, "registry-item.json") : null;
  return item && existsSync(item) ? JSON.parse(readFileSync(item, "utf8")).meta?.recipe?.surface : undefined;
}
const sourceText = source.map((f) => readFileSync(join(root, f), "utf8"));
const occurrences = (pattern) => sourceText.reduce((n, text) => n + (text.match(pattern) ?? []).length, 0);
const installedOf = (kind) => Object.entries(lock?.components ?? {}).filter(([, entry]) => entry.kind === kind).map(([name]) => name);
const marketingRecipes = installedOf("recipe").filter((name) => recipeSurface(name) !== "app");
const immersive = {
  canvases: occurrences(/<EffectCanvas\b/g),
  scenes: occurrences(/<ScrollScene\b/g),
  effects: installedOf("effect"),
  recipes: installedOf("recipe"),
  marketingRecipes,
  customEffects: sourceText.filter((text) => /\bdefineEffect\s*\(/.test(text)).length,
};
immersive.used = immersive.canvases + immersive.scenes + marketingRecipes.length;

// Variants are for choosing between: once one is chosen, nothing may be left under src/variants.
const filesUnder = (dir) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).length : 0);
const variants = { left: filesUnder("src/variants") };

// What a run made of its own instead of using the design system: component files it added outside the
// pages and the variants (a one-off, a product recipe), interaction written by hand (a div or span with
// onClick, a role typed in), Drift exceptions it added, and whether it changed the Drift baseline.
const trackedFiles = new Set(git("ls-files").split(/\r?\n/));
const added = addedText(source);
const extend = {
  ownComponents: source.filter((f) => /\.[jt]sx$/.test(f) && !/\.stories\.[jt]sx$/.test(f) && !trackedFiles.has(f) && !f.startsWith("src/pages/") && !f.startsWith("src/variants/")).length,
  rawInteractive: (added.match(/<(?:div|span)\b[^<>]*\bonClick\s*=/g) ?? []).length + (added.match(/\brole\s*=\s*["'{]/g) ?? []).length,
  exceptionsAdded: (added.match(/\bpottery-ignore\b/g) ?? []).length,
  baselineTouched: everyTouched.some((f) => /drift-baseline/.test(f)),
};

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
  // The stories and pages the run wrote or changed, and the stories next to a component it wrote: not the
  // stories of components and templates it installed and left as they were.
  const isStory = (f) => /\.stories\.[jt]sx$/.test(f);
  const targets = new Set();
  for (const f of changed) {
    if (!/\.[jt]sx$/.test(f) || !existsSync(join(root, f))) continue;
    if (isStory(f) || f.startsWith("src/pages/")) targets.add(f);
    const dir = dirname(f);
    for (const sibling of readdirSync(join(root, dir))) {
      const rel = dir === "." ? sibling : `${dir}/${sibling}`;
      if (isStory(rel) && !untouchedCopy(rel)) targets.add(rel);
    }
  }
  // verify refuses the whole list when one file has nothing to render, such as a page's helper module.
  let text = "";
  const skipped = [];
  for (;;) {
    text = targets.size ? pottery("verify", ...targets, "--format", "json") : "";
    if (!targets.size) potteryStderr = "No story or page to check";
    const without = text ? [] : unrenderable(potteryStderr, [...targets]);
    if (!without.length) break;
    for (const file of without) targets.delete(file);
    skipped.push(...without);
  }
  try {
    const result = JSON.parse(text);
    // Findings by kind over every run, and how many of them are about effects and scenes.
    const byKind = {};
    for (const run of result.runs ?? []) for (const f of run.findings ?? []) byKind[f.kind] = (byKind[f.kind] ?? 0) + 1;
    const effectFindings = Object.entries(byKind).reduce((n, [kind, count]) => n + (isEffectFinding(kind) ? count : 0), 0);
    verify = { targets: result.summary.targets, errors: result.summary.errors, warnings: result.summary.warnings, notChecked: result.notChecked, byKind, effectFindings, filmstrips: result.filmstrips ?? [], skipped };
  } catch {
    verify = /No story or page to check/.test(potteryStderr)
      ? { targets: 0, errors: 0, warnings: 0, notChecked: [], note: "no changed story or page to render", skipped }
      : { targets: null, errors: null, warnings: null, notChecked: [], error: potteryStderr.trim().split(/\r?\n/).slice(0, 3).join(" ") || "verify printed no report" };
  }
}

console.log(
  JSON.stringify(
    {
      project: root,
      base,
      changed,
      installedCopies: copies.length,
      drift: { errors: findings.filter((f) => f.severity === "error").length, warnings: findings.filter((f) => f.severity === "warn").length, byRule },
      lines: source.reduce((n, f) => n + readFileSync(join(root, f), "utf8").split(String.fromCharCode(10)).length, 0),
      copy: { oneLanguageSamples, bareJsxText },
      sampleLeak,
      immersive,
      variants,
      extend,
      notes,
      typecheck,
      verify,
    },
    null,
    2,
  ),
);
