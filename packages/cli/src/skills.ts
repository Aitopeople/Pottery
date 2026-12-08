import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { availableSkills, detectPackageManager, installSkills, skillStatus, updateSkills, type SkillSource, type SkillsResult } from "@ptry/core";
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
export function installSessionHook(root: string): "added" | "present" {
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
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(settings, null, 2)}\n`);
  return "added";
}

export function printSkillsResult(result: SkillsResult): void {
  const m = t().skills;
  for (const s of result.installed) console.log(`  + ${s.name}  (${s.files.length} ${m.files})`);
  for (const s of result.skipped) console.log(`  ! ${s.file}: ${s.reason === "edited" ? m.edited : m.ownFile}`);
  for (const f of result.removed) console.log(`  - ${f}`);
}

/** `pottery skills [list|add|update] [...names]`. */
export function runSkills(root: string, action: string, names: string[], opts: { dir?: string; overwrite?: boolean; hook?: boolean }, version: string): void {
  const m = t().skills;
  const source = skillSource(version);
  if (!existsSync(source.dir)) throw new Error(m.notShipped(source.dir));
  if (action === "list") {
    const status = new Map(skillStatus(root, source).map((s) => [s.name, s]));
    for (const name of availableSkills(source)) {
      const s = status.get(name);
      const state = !s ? m.notInstalled : [s.version, ...(s.outdated ? [m.updateAvailable(version)] : []), ...(s.modified.length ? [m.editedFiles(s.modified.join(", "))] : []), ...(s.missing.length ? [m.missingFiles(s.missing.join(", "))] : [])].join(" · ");
      console.log(`${name.padEnd(28)} ${state}`);
    }
    for (const [name] of status) if (!availableSkills(source).includes(name)) console.log(`${name.padEnd(28)} ${m.noLongerShipped}`);
    return;
  }
  if (action === "add") printSkillsResult(installSkills(root, source, { names, dir: opts.dir, overwrite: opts.overwrite }));
  else if (action === "update") {
    const result = updateSkills(root, source, { names, overwrite: opts.overwrite });
    if (!result.installed.length && !result.skipped.length && !result.removed.length) console.log(m.upToDate);
    printSkillsResult(result);
  } else throw new Error(m.badAction(action));
  if (opts.hook) console.log(installSessionHook(root) === "added" ? m.hookAdded(SETTINGS_FILE) : m.hookPresent(SETTINGS_FILE));
}
