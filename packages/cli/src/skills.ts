import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { availableSkills, detectPackageManager, installSkills, skillStatus, updateSkills, writeFileAtomic, type SkillInstallOptions, type SkillSource, type SkillsResult } from "@ptry/core";
import { t } from "./messages.js";

/** Skills ship inside @ptry/cli: the build copies the repository's skills/ folder next to dist/. */
export function skillSource(version: string): SkillSource {
  return { dir: fileURLToPath(new URL("../skills/", import.meta.url)), version };
}

/** How this project runs its own pottery binary. */
export function potteryCommand(root: string): string {
  switch (detectPackageManager(root)?.name) {
    case "npm":
      return "npx pottery";
    case "yarn":
      return "yarn pottery";
    case "bun":
      return "bunx pottery";
    default:
      return "pnpm exec pottery";
  }
}

export const SETTINGS_FILE = ".claude/settings.json";

interface HookCommand {
  type: string;
  command: string;
}
interface Settings {
  hooks?: Record<string, { matcher?: string; hooks: HookCommand[] }[]>;
  [key: string]: unknown;
}

/**
 * Add a Claude Code SessionStart hook that prints `pottery info --json --brief`, so every session (and
 * every one resumed after compaction) starts with the project's facts in context. Merges into the
 * project's settings and leaves everything else in them as it was.
 */
export function installSessionHook(root: string, dryRun = false): "added" | "present" {
  const file = join(root, SETTINGS_FILE);
  let settings: Settings = {};
  if (existsSync(file)) {
    try {
      settings = JSON.parse(readFileSync(file, "utf8")) as Settings;
    } catch {
      throw new Error(t().skills.badSettings(SETTINGS_FILE));
    }
  }
  const sessionStart = ((settings.hooks ??= {}).SessionStart ??= []);
  if (sessionStart.some((entry) => entry.hooks?.some((h) => /pottery\b.*\binfo\b/.test(h.command)))) return "present";
  sessionStart.push({ hooks: [{ type: "command", command: `${potteryCommand(root)} info --json --brief` }] });
  if (dryRun) return "added";
  mkdirSync(dirname(file), { recursive: true });
  writeFileAtomic(file, `${JSON.stringify(settings, null, 2)}\n`);
  return "added";
}

export function printSkillsResult(result: SkillsResult, preview = false): void {
  const m = t().skills;
  for (const s of result.installed) {
    console.log(`  + ${s.name}  (${s.files.length} ${m.files})`);
    if (preview) for (const file of s.files) console.log("    " + file);
  }
  for (const s of result.skipped) console.log(`  ! ${s.file}: ${s.reason === "edited" ? m.edited : m.ownFile}`);
  for (const f of result.removed) console.log(`  - ${f}`);
}

/** `pottery skills [list|add|update] [...names]`. */
export function runSkills(root: string, action: string, names: string[], opts: Omit<SkillInstallOptions, "names"> & { hook?: boolean; json?: boolean }, version: string): void {
  const m = t().skills;
  const source = skillSource(version);
  if (!existsSync(source.dir)) throw new Error(m.notShipped(source.dir));
  if (action === "list") {
    const status = new Map(skillStatus(root, source).map((s) => [s.name, s]));
    const available = availableSkills(source);
    if (opts.json) {
      console.log(JSON.stringify({ available, installed: [...status.values()] }));
      return;
    }
    for (const name of available) {
      const s = status.get(name);
      const state = !s ? m.notInstalled : [s.version, ...(s.outdated ? [m.updateAvailable(version)] : []), ...(s.modified.length ? [m.editedFiles(s.modified.join(", "))] : []), ...(s.missing.length ? [m.missingFiles(s.missing.join(", "))] : [])].join(" · ");
      console.log(`${name.padEnd(28)} ${state}`);
    }
    for (const [name] of status) if (!available.includes(name)) console.log(`${name.padEnd(28)} ${m.noLongerShipped}`);
    return;
  }
  if (action !== "add" && action !== "update") throw new Error(m.badAction(action));
  // Validate a requested hook before installing skills. Preview never creates even the settings folder.
  const planned = opts.hook ? installSessionHook(root, true) : undefined;
  const options = { names, dryRun: opts.dryRun, overwrite: opts.overwrite };
  const result = action === "add"
    ? installSkills(root, source, { ...options, dir: opts.dir })
    : updateSkills(root, source, options);
  const hook = opts.dryRun ? planned : opts.hook ? installSessionHook(root) : undefined;
  if (opts.json) {
    console.log(JSON.stringify({ action, dryRun: !!opts.dryRun, ...result, hook }));
    return;
  }
  if (opts.dryRun) console.log(m.preview);
  if (!result.installed.length && !result.skipped.length && !result.removed.length) console.log(m.upToDate);
  printSkillsResult(result, opts.dryRun);
  if (hook) console.log(hook === "present" ? m.hookPresent(SETTINGS_FILE)
    : opts.dryRun ? m.hookPreview(SETTINGS_FILE) : m.hookAdded(SETTINGS_FILE));
}
