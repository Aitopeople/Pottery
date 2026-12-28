import { createHash, randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { release } from "node:os";
import type { ResolvedConfig } from "@ptry/core";
import type { VerifyRun } from "./verify.js";

const hash = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const key = (target: string, condition: string) => JSON.stringify([target, condition]);

/** The caller's revision covers inputs outside the project (services, linked packages, fixtures).
 * Hash the project as a whole so a change cannot be hidden by an incomplete import graph. */
export function verificationFingerprint(config: Pick<ResolvedConfig, "root" | "systemDir">, settings: unknown, engines: string[]) {
  const digest = createHash("sha256");
  const add = (value: unknown) => digest.update(JSON.stringify(value) + "\n");
  add([config.root, config.systemDir, settings, process.version, process.platform, process.arch, release(),
    // Vite sets the default on the first preview in a CLI process.
    Intl.DateTimeFormat().resolvedOptions().timeZone, process.env.NODE_ENV ?? "development",
    Object.entries(process.env).filter(([name]) => /^(VITE_|POTTERY_|PLAYWRIGHT_|LANG$|TZ$)/.test(name)).sort()]);
  const file = (path: string) => add([path, hash(readFileSync(path))]);
  const visited = new Set<string>();
  function tree(dir: string) {
    if (visited.has(dir)) return;
    visited.add(dir);
    for (const item of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if ([".git", "node_modules"].includes(item.name)) continue;
      if (dir === join(project, ".pottery") && ["cache", "verify", "work", "case-review.json"].includes(item.name)) continue;
      const path = join(dir, item.name);
      if (item.isDirectory()) tree(path);
      else if (item.isFile()) file(path);
      else throw new Error("Untracked input: " + path);
    }
  }
  const project = resolve(config.root);
  tree(project);
  tree(resolve(config.systemDir));
  const require = createRequire(import.meta.url);
  tree(dirname(require.resolve("@ptry/core")));
  file(require.resolve("axe-core/axe.min.js"));
  tree(dirname(fileURLToPath(import.meta.url)));
  for (const runtime of ["../../runtime/", "../runtime/"]) {
    const path = fileURLToPath(new URL(runtime, import.meta.url));
    if (existsSync(path)) tree(path);
  }
  for (let dir = resolve(config.root); ; dir = dirname(dir)) {
    for (const name of ["pnpm-lock.yaml", "package-lock.json", "yarn.lock", "pnpm-workspace.yaml",
      "node_modules/.modules.yaml", "node_modules/.pnpm/lock.yaml"]) {
      const path = join(dir, name);
      if (existsSync(path)) file(path);
    }
    if (dir === dirname(dir)) break;
  }
  for (const path of engines) {
    const stat = statSync(path);
    add([path, stat.size, stat.mtimeMs]);
  }
  return digest.digest("hex");
}

interface RecordRow {
  fingerprint: string;
  conditionSpec?: string;
  checks?: string;
  run: VerifyRun;
  tags: string[];
  png?: string;
  recordedAt: number;
}

/** Completion records are appended only after screenshot capture. Partial tails are ignored.
 * Never load a path supplied by a report. Reconstruct the expected path from the current job. */
export function verificationHistory(root: string, previous: string, revision?: string, fingerprint?: string,
  conditionSpecs?: Map<string, string>, checks?: Map<string, string>) {
  const dir = revision ? ".pottery/cache/" + (conditionSpecs ? "verify-development/" : "verify-runs/") + hash(revision).slice(0, 20) : undefined;
  const output = dir ? dir + "/" + randomUUID() : previous;
  const journal = dir && join(root, dir, "completed.jsonl");
  const retained = new Map<string, RecordRow>();
  const failures = new Set<string>();
  const failedTargets = new Set<string>();
  function note(run: VerifyRun) {
    if (!run.findings.some(f => f.severity === "error")) return;
    failures.add(key(run.target, run.condition));
    failedTargets.add(run.target);
  }
  const retry = new Set<string>();
  let previousTime = 0;
  const prior = join(root, previous, "report.json");
  if (existsSync(prior)) {
    try {
      previousTime = statSync(prior).mtimeMs;
      for (const run of JSON.parse(readFileSync(prior, "utf8")).runs) {
        note(run);
        if (run.findings.length || run.observations?.length || run.caseResults?.some((r: { status: string }) => r.status !== "passed"))
          retry.add(key(run.target, run.condition));
      }
    }
    catch { /* A missing or partial report can never skip work. */ }
  }
  if (journal && existsSync(journal)) {
    for (const line of readFileSync(journal, "utf8").split("\n")) {
      if (!line) continue;
      try {
        const row: RecordRow = JSON.parse(line);
        if (row.fingerprint === fingerprint && "invalid" in row) {
          retained.clear();
          continue;
        }
        if (!Array.isArray(row.run?.findings)) continue;
        note(row.run);
        retained.set(key(row.run.target, row.run.condition), row);
      } catch { /* A cancelled append has no usable result. */ }
    }
  }
  return {
    output,
    priority(target: string, condition: string, first: boolean) {
      if (failures.has(key(target, condition))) return 0;
      return first && failedTargets.has(target) ? 1 : 2;
    },
    lookup(target: string, condition: string, suffix: string, required: { id: string; caseId: string }[] = []) {
      const row = retained.get(key(target, condition));
      if (conditionSpecs && (!row?.conditionSpec || row.conditionSpec !== conditionSpecs.get(condition))) return;
      if (row?.checks !== checks?.get(target)) return;
      const results = row?.run.caseResults ?? [];
      if (!Array.isArray(results) || results.some(c => c?.status !== "passed" || !c.actual || !Number.isFinite(Date.parse(c.at)))) return;
      if (required.some(check => !results.some(c => c.caseId === check.caseId && c.checkId === check.id))) return;
      if (row && retry.has(key(target, condition)) && !(row.recordedAt > previousTime)) return;
      if (!dir || !fingerprint || row?.fingerprint !== fingerprint || !row.png || !row.run?.screenshot || typeof row.run.screenshot !== "string" ||
          row.run.findings.length || row.run.observations?.length || !Array.isArray(row.tags) || row.tags.includes("immersive")) return;
      const id = row.run.screenshot.slice(dir.length + 1).split("/")[0];
      if (!/^[a-f0-9-]{36}$/.test(id)) return;
      const path = dir + "/" + id + "/" + suffix;
      if (row.run.screenshot !== path) return;
      try {
        if (hash(readFileSync(join(root, path))) !== row.png) return;
        return { run: { ...row.run, reused: true as const }, tags: row.tags };
      } catch { return; }
    },
    invalidate() {
      if (journal) appendFileSync(journal, "\n" + JSON.stringify({ fingerprint, invalid: true }) + "\n");
    },
    record(run: VerifyRun, tags: string[]) {
      if (!journal || !fingerprint) return;
      const png = !run.findings.length && !run.observations?.length && !tags.includes("immersive") ? hash(readFileSync(join(root, run.screenshot))) : undefined;
      mkdirSync(dirname(journal), { recursive: true });
      appendFileSync(journal, "\n" + JSON.stringify({ fingerprint, conditionSpec: conditionSpecs?.get(run.condition), checks: checks?.get(run.target),
        run, tags, png, recordedAt: Date.now() }) + "\n");
    },
  };
}
