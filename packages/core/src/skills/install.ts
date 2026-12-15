import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { StampCache } from "../cache.js";
import { commitInstall, installSnapshot } from "../registry/commit.js";
import { readLock, type Lockfile } from "../registry/lock.js";
import { sha256 } from "../tokens/source.js";
import { toPosix } from "../util.js";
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

export interface SkillInstallOptions {
  names?: string[];
  dir?: string;
  overwrite?: boolean;
  /** Inspect this attempt only. Always read again before installing. */
  dryRun?: boolean;
}

type UpdateOptions = Omit<SkillInstallOptions, "dir">;

/** Install a copy without taking ownership of other agents' folders. */
export function installSkills(root: string, source: SkillSource, options: SkillInstallOptions = {}): SkillsResult {
  return applySkills(root, source, options, false);
}

export function installedSkills(lock: Lockfile | undefined): string[] {
  return Object.keys(lock?.skills ?? {});
}

/** Update all installed copies as one transaction, keeping local edits. */
export function updateSkills(root: string, source: SkillSource, options: UpdateOptions = {}): SkillsResult {
  return applySkills(root, source, options, true);
}

function applySkills(root: string, source: SkillSource, options: SkillInstallOptions, update: boolean): SkillsResult {
  const { expected, snapshot } = installSnapshot(root);
  const lock = readLock(root) ?? emptyLock();
  const original = JSON.stringify(lock);
  const result: SkillsResult = { installed: [], skipped: [], removed: [] };
  const available = availableSkills(source);
  const names = new Set(options.names?.length ? options.names : update ? installedSkills(lock) : available);
  if (!names.size) return result;
  for (const name of names) if (!available.includes(name)) throw new Error(`Unknown skill "${name}". Available: ${available.join(", ")}`);
  const skills = (lock.skills ??= {});
  const target = toPosix(options.dir ?? DEFAULT_SKILLS_DIR).replace(/\/+$/, "");
  const writes = new Map<string, string | undefined>();

  for (const name of names) {
    const previous = skills[name]?.files ?? {};
    const installed = skillDirs(previous, name);
    const folders = update && installed.length ? installed : [target];
    const files = { ...previous };
    const shipped = listFiles(join(source.dir, name)).map(file => {
      const content = normalize(readFileSync(join(source.dir, name, file), "utf8"));
      return { file, content, hash: sha256(content) };
    });
    for (const folder of folders) {
      const written: string[] = [];
      const prefix = `${folder}/${name}/`;
      const obsolete = new Set(Object.keys(previous).filter(path => path.startsWith(prefix)));
      for (const { file, content, hash } of shipped) {
        const rel = prefix + file;
        obsolete.delete(rel);
        const before = snapshot(join(root, rel));
        const current = before === undefined ? undefined : sha256(normalize(before));
        const locked = previous[rel];
        if (current !== undefined && current !== hash && current !== locked && !options.overwrite) {
          result.skipped.push({ name, file: rel, reason: locked === undefined ? "own-file" : "edited" });
          continue;
        }
        writes.set(rel, content);
        files[rel] = hash;
        if (locked !== hash || current !== hash) written.push(rel);
      }
      for (const rel of obsolete) {
        const before = snapshot(join(root, rel));
        if (before !== undefined && sha256(normalize(before)) !== previous[rel]) {
          result.skipped.push({ name, file: rel, reason: "edited" });
          continue;
        }
        writes.set(rel, undefined);
        delete files[rel];
        result.removed.push(rel);
      }
      if (written.length) result.installed.push({ name, files: written });
    }
    if (skills[name] || Object.keys(files).length) skills[name] = { version: source.version, files };
  }
  lock.skills = Object.fromEntries(Object.entries(skills).sort(([a], [b]) => a.localeCompare(b)));
  if (!options.dryRun) commitInstall(root, expected, writes, lock, original !== JSON.stringify(lock), "skills");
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
