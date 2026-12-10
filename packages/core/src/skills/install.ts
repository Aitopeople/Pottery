import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { StampCache } from "../cache.js";
import { BASE_DIR, readLock, writeLock, type Lockfile } from "../registry/lock.js";
import { sha256 } from "../tokens/source.js";
import { toPosix, writeFileAtomic } from "../util.js";
import { readSkillDirs } from "./lint.js";

/** Where `pottery skills add` puts skills unless told otherwise: Claude Code's project skills folder. */
export const DEFAULT_SKILLS_DIR = ".claude/skills";

export interface SkillLockEntry {
  /** The Pottery CLI version the skill came with. */
  version: string;
  /** Project-relative path → sha256 of the file as installed. */
  files: Record<string, string>;
}

export interface SkillSource {
  /** Folder holding one folder per skill, as shipped with the CLI. */
  dir: string;
  version: string;
}

export interface SkillsResult {
  installed: { name: string; files: string[] }[];
  /** Files the team edited (or the project's own files with the same path), left alone. */
  skipped: { name: string; file: string; reason: "edited" | "own-file" }[];
  /** Files a newer version no longer ships, deleted because nobody had edited them. */
  removed: string[];
}

export interface SkillStatus {
  name: string;
  version: string;
  /** Edited since install. */
  modified: string[];
  missing: string[];
  /** The shipped skill differs from what was installed: `pottery skills update` would change it. */
  outdated: boolean;
}

const normalize = (text: string) => text.replace(/\r\n/g, "\n");

function listFiles(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listFiles(join(dir, e.name), base) : [toPosix(relative(base, join(dir, e.name)))]));
}

/** The shipped skills, by name. */
export function availableSkills(source: SkillSource): string[] {
  return readSkillDirs(source.dir);
}

function emptyLock(): Lockfile {
  return { registry: { source: "", version: "" }, components: {} };
}

/** The folder a skill's file was installed into: `.agents/skills/pottery/SKILL.md` → `.agents/skills`. */
const skillDirOf = (rel: string, name: string) => rel.slice(0, rel.lastIndexOf(`/${name}/`));

/** Every folder a skill is installed in, from its files in pottery.lock. */
function skillDirs(files: Record<string, string>, name: string): string[] {
  return [...new Set(Object.keys(files).map((rel) => skillDirOf(rel, name)))];
}

/**
 * Copy skills into the project, the way `pottery add` copies components: each file is recorded in
 * pottery.lock with its hash and the untouched copy goes to .pottery/base/, so a later update replaces
 * only files nobody edited. `names` defaults to every shipped skill.
 *
 * `dir` adds a copy for another agent: a skill already in `.claude/skills` stays there when it is also
 * installed into `.agents/skills`, and pottery.lock lists the files of both.
 */
export function installSkills(root: string, source: SkillSource, options: { names?: string[]; dir?: string; overwrite?: boolean } = {}): SkillsResult {
  const available = availableSkills(source);
  const names = options.names?.length ? options.names : available;
  for (const name of names) if (!available.includes(name)) throw new Error(`Unknown skill "${name}". Available: ${available.join(", ")}`);
  const target = toPosix(options.dir ?? DEFAULT_SKILLS_DIR).replace(/\/$/, "");
  const lock = readLock(root) ?? emptyLock();
  const skills = (lock.skills ??= {});
  const result: SkillsResult = { installed: [], skipped: [], removed: [] };

  for (const name of names) {
    const previous = skills[name];
    const here = (rel: string) => rel.startsWith(`${target}/${name}/`);
    // Copies in other folders are not this call's to touch: they stay on disk and in the lock.
    const files: Record<string, string> = Object.fromEntries(Object.entries(previous?.files ?? {}).filter(([rel]) => !here(rel)));
    const written: string[] = [];
    for (const file of listFiles(join(source.dir, name))) {
      const rel = `${target}/${name}/${file}`;
      const content = normalize(readFileSync(join(source.dir, name, file), "utf8"));
      const abs = join(root, rel);
      const lockedHash = previous?.files[rel];
      if (existsSync(abs) && !options.overwrite) {
        const current = sha256(normalize(readFileSync(abs, "utf8")));
        if (current !== sha256(content) && current !== lockedHash) {
          if (lockedHash === undefined) result.skipped.push({ name, file: rel, reason: "own-file" });
          else {
            result.skipped.push({ name, file: rel, reason: "edited" });
            files[rel] = lockedHash;
          }
          continue;
        }
      }
      mkdirSync(dirname(abs), { recursive: true });
      writeFileAtomic(abs, content);
      const base = join(root, BASE_DIR, rel);
      mkdirSync(dirname(base), { recursive: true });
      writeFileAtomic(base, content);
      files[rel] = sha256(content);
      if (lockedHash !== files[rel]) written.push(rel);
    }
    // A file the new version dropped from this folder goes too, unless someone edited it.
    for (const [rel, hash] of Object.entries(previous?.files ?? {})) {
      if (rel in files) continue;
      const abs = join(root, rel);
      if (existsSync(abs) && sha256(normalize(readFileSync(abs, "utf8"))) !== hash) {
        result.skipped.push({ name, file: rel, reason: "edited" });
        files[rel] = hash;
        continue;
      }
      rmSync(abs, { force: true });
      rmSync(join(root, BASE_DIR, rel), { force: true });
      result.removed.push(rel);
    }
    if (!previous && !Object.keys(files).length) continue;
    skills[name] = { version: source.version, files };
    if (written.length) result.installed.push({ name, files: written });
  }
  lock.skills = Object.fromEntries(Object.entries(skills).sort(([a], [b]) => a.localeCompare(b)));
  writeLock(root, lock);
  return result;
}

/** Installed skills, from pottery.lock. */
export function installedSkills(lock: Lockfile | undefined): string[] {
  return Object.keys(lock?.skills ?? {});
}

/** Update every installed skill to the shipped version; edited files stay as they are. */
export function updateSkills(root: string, source: SkillSource, options: { names?: string[]; overwrite?: boolean } = {}): SkillsResult {
  const lock = readLock(root);
  const installed = installedSkills(lock);
  const names = options.names?.length ? options.names : installed;
  const result: SkillsResult = { installed: [], skipped: [], removed: [] };
  if (!names.length) return result;
  // Each skill is updated in every folder it was installed into.
  const byDir = new Map<string, string[]>();
  for (const name of names) {
    const dirs = skillDirs(lock?.skills?.[name]?.files ?? {}, name);
    for (const dir of dirs.length ? dirs : [DEFAULT_SKILLS_DIR]) byDir.set(dir, [...(byDir.get(dir) ?? []), name]);
  }
  for (const [dir, group] of byDir) {
    const r = installSkills(root, source, { names: group, dir, overwrite: options.overwrite });
    result.installed.push(...r.installed);
    result.skipped.push(...r.skipped);
    result.removed.push(...r.removed);
  }
  return result;
}

const hashes = new StampCache<string>();
const hashOf = (file: string) => hashes.get(file, () => sha256(normalize(readFileSync(file, "utf8"))));

export function skillStatus(root: string, source: SkillSource): SkillStatus[] {
  const lock = readLock(root);
  const available = new Set(availableSkills(source));
  return Object.entries(lock?.skills ?? {}).map(([name, entry]) => {
    const modified: string[] = [];
    const missing: string[] = [];
    let outdated = !available.has(name);
    const shipped = available.has(name) ? listFiles(join(source.dir, name)) : [];
    for (const [rel, hash] of Object.entries(entry.files)) {
      const abs = join(root, rel);
      if (!existsSync(abs)) missing.push(rel);
      else if (hashOf(abs) !== hash) modified.push(rel);
      const file = rel.slice(rel.lastIndexOf(`/${name}/`) + name.length + 2);
      const ship = join(source.dir, name, file);
      if (!existsSync(ship) || sha256(normalize(readFileSync(ship, "utf8"))) !== hash) outdated = true;
    }
    // Every folder it is installed in holds one copy of what ships.
    if (shipped.length * skillDirs(entry.files, name).length !== Object.keys(entry.files).length) outdated = true;
    return { name, version: entry.version, modified, missing, outdated };
  });
}
