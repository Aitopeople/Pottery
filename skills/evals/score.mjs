#!/usr/bin/env node
// Scores one eval run: what an agent changed in a project, measured the same way with and without the
// skills. Usage: node skills/evals/score.mjs <project> [--base <ref>] [--verify]
// Prints JSON. Run it after the agent finishes, before anything is committed (or pass --base).
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const args = process.argv.slice(2);
const root = resolve(args.find((a) => !a.startsWith("--")) ?? ".");
const base = args.includes("--base") ? args[args.indexOf("--base") + 1] : "HEAD";
const withVerify = args.includes("--verify");

const cli = join(dirname(createRequire(join(root, "package.json")).resolve("@ptry/cli/package.json")), "dist/index.js");
const pottery = (...rest) => {
  try {
    return execFileSync(process.execPath, [cli, ...rest, "--lang", "en"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    // check and verify exit 1 when they find errors; their JSON is still on stdout.
    if (error.stdout) return error.stdout;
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
const findings = report.files.filter((f) => source.includes(f.file)).flatMap((f) => f.findings.filter((x) => !x.baseline && !x.exception));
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

const notes = existsSync(join(root, ".pottery/work"))
  ? readdirSync(join(root, ".pottery/work"), { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => ({ task: e.name, files: readdirSync(join(root, ".pottery/work", e.name)) }))
  : [];

let verify = null;
if (withVerify) {
  const result = JSON.parse(pottery("verify", "--changed", "--base", base, "--format", "json"));
  verify = { targets: result.summary.targets, errors: result.summary.errors, warnings: result.summary.warnings, notChecked: result.notChecked };
}

console.log(
  JSON.stringify(
    {
      project: root,
      base,
      changed,
      drift: { errors: findings.filter((f) => f.severity === "error").length, warnings: findings.filter((f) => f.severity === "warn").length, byRule },
      copy: { oneLanguageSamples, bareJsxText },
      notes,
      verify,
    },
    null,
    2,
  ),
);
