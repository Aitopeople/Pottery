// A read-only, single-turn instrument. Unlike run.mjs it never gives workers the repository.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { codexArgs, executable, parseTurn } from "../codex.mjs";
import { cases, makePrompt } from "./tasks.mjs";

const hash = text => createHash("sha256").update(text).digest("hex");
export const batch = (keys, runs) => Array.from({ length: runs }, (_, i) =>
  keys.flatMap((key, j) => ((i + j) % 2 ? ["B", "A"] : ["A", "B"]).map(side => ({ key, run: i + 1, side })))).flat();

// Include the same sections, including any added rules. Do not choose rules based on outcomes.
export function readRules(dir, names = ["pottery", "pottery-build", "pottery-states", "pottery-a11y", "pottery-copy", "pottery-motion"], lang = "en") {
  const [file, section] = lang === "ko" ? ["SKILL.ko.md", "규칙"] : ["SKILL.md", "Rules"];
  return names.map(name => {
    const source = readFileSync(join(dir, name, file), "utf8").replaceAll("\r", "");
    const body = source.split("\n## " + section + "\n")[1]?.split("\n## ")[0];
    if (!body?.includes("**")) throw Error("Missing rules in " + name);
    return name + "\n" + body.trim();
  });
}

export function runIsolated(model, input, probe = true) {
  // Empty repository for the CLI's trusted-source check. No project or parent skill files.
  const cwd = mkdtempSync(join(tmpdir(), "pottery-probe-"));
  try {
    const init = spawnSync("git", ["init", "-q"], { cwd, windowsHide: true });
    if (init.status !== 0) throw Error("Could not initialize an empty evaluation directory");
    return runOne(model, input, cwd, 240000, probe);
  } finally {
    rmSync(cwd, { recursive: true, force: true, maxRetries: 3, retryDelay: 120 });
  }
}

export function runOne(model, input, cwd, timeout, probe = true) {
  const start = Date.now();
  const response = spawnSync(executable, codexArgs(model, { probe }), {
    cwd, input, encoding: "utf8", timeout, maxBuffer: 16 * 1024 ** 2, windowsHide: true,
  });
  const stats = { model, effort: "high", timeout, prompt: hash(input), bytes: Buffer.byteLength(input), ms: Date.now() - start };
  try {
    if (response.error) throw response.error;
    const { result, usage } = parseTurn(response);
    stats.usage = usage;
    const events = response.stdout.split("\n").filter(line => line.startsWith("{")).map(line => JSON.parse(line));
    const items = events.filter(e => e.type === "item.completed").map(e => e.item);
    // The CLI emits non-fatal diagnostics (such as disabled features) as items too.
    stats.diagnostics = items.filter(item => item.type === "error").map(item => item.message?.slice(0, 280));
    const tools = items.filter(item => !["agent_message", "reasoning", "error"].includes(item.type));
    stats.tools = tools.map(item => item.type);
    if (tools.length) throw Error("Tool calls are outside this probe");
    const code = result.trim().replace(/^\x60{3}(?:typescript|tsx|jsx)?\s*\n([\s\S]*?)\n\x60{3}$/i, "$1");
    return { stats, code };
  } catch (error) {
    return { stats: { ...stats, error: error.message.slice(-400) } };
  }
}

function main(args) {
  const [baseline, output, ...flags] = args;
  if (!baseline || !output) throw Error("Pass baseline skills folder and fresh output folder. Add --execute to use the logged-in CLI.");
  const dir = resolve(output);
  if (existsSync(dir)) throw Error("Use a fresh directory. Never replace an earlier trial.");
  mkdirSync(dir, { recursive: true });
  const model = flags.find(s => s.startsWith("--model="))?.slice(8) || "gpt-6.2-astra";
  const execute = flags.includes("--execute");
  const pilot = !flags.includes("--full");
  const keys = flags.find(s => s.startsWith("--tasks="))?.slice(8).split(",") ?? (pilot ? ["peers", "panel"] : Object.keys(cases));
  if (keys.some(k => !Object.hasOwn(cases, k)) || new Set(keys).size !== keys.length) throw Error("Expected distinct known tasks");
  const plan = batch(keys, pilot ? 1 : 3);
  const rules = { A: readRules(resolve(baseline)), B: readRules(fileURLToPath(new URL("../../", import.meta.url))) };
  writeFileSync(join(dir, "plan.json"), JSON.stringify({ model, pilot, execute, plan,
    inputs: Object.fromEntries(Object.entries(rules).map(([s, r]) => [s, hash(r.join("\n"))])) }, null, 2));
  for (const { key, run, side } of plan) {
    const name = [key, run, side].join("-");
    const input = makePrompt(key, rules[side]);
    if (!execute) { console.log(name, Buffer.byteLength(input)); continue; }
    const { code, stats } = runIsolated(model, input);
    if (code) stats.source = hash(code + "\n");
    writeFileSync(join(dir, name + ".json"), JSON.stringify({ key, run, side, ...stats }, null, 2));
    if (code) writeFileSync(join(dir, name + ".tsx"), code + "\n");
    console.log(name, stats.ms, stats.usage, stats.error ?? "");
    if (stats.error) {
      process.exitCode = 1;
      if (pilot || !stats.usage) break;
    }
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main(process.argv.slice(2));
