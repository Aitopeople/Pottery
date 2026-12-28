import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as util from "../util.js";
import { readLock } from "../registry/lock.js";
import { installSkills, skillStatus, updateSkills, type SkillSource } from "./install.js";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function temp(): string {
  const dir = mkdtempSync(join(tmpdir(), "pottery-skill-install-"));
  dirs.push(dir);
  return dir;
}

function write(file: string, content: string) {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, content);
}

function source(version: string, files: Record<string, string>): SkillSource {
  const dir = temp();
  for (const [file, content] of Object.entries(files)) write(join(dir, file), content);
  return { dir, version };
}

const read = (root: string, file: string) => readFileSync(join(root, file), "utf8");

describe("installSkills", () => {
  it("copies every shipped skill into .claude/skills, records hashes and keeps a base copy", () => {
    const root = temp();
    const v1 = source("0.2.0", { "pottery/SKILL.md": "one", "pottery/references/usage.md": "하나", "pottery-motion/SKILL.md": "motion" });
    const result = installSkills(root, v1);
    expect(result.installed.map((i) => i.name)).toEqual(["pottery", "pottery-motion"]);
    expect(read(root, ".claude/skills/pottery/SKILL.md")).toBe("one");
    expect(read(root, ".pottery/base/.claude/skills/pottery/SKILL.md")).toBe("one");
    const lock = readLock(root)!;
    expect(Object.keys(lock.skills!)).toEqual(["pottery", "pottery-motion"]);
    expect(lock.skills!.pottery).toMatchObject({ version: "0.2.0", files: { ".claude/skills/pottery/SKILL.md": expect.any(String), ".claude/skills/pottery/references/usage.md": expect.any(String) } });
    // A lock written for skills alone still has the components shape the rest of Pottery reads.
    expect(lock.components).toEqual({});
  });

  it("installs only the named skills into another folder, and refuses an unknown one", () => {
    const root = temp();
    const v1 = source("0.2.0", { "pottery/SKILL.md": "one", "pottery-motion/SKILL.md": "motion" });
    installSkills(root, v1, { names: ["pottery-motion"], dir: ".agents/skills" });
    expect(existsSync(join(root, ".agents/skills/pottery-motion/SKILL.md"))).toBe(true);
    expect(existsSync(join(root, ".agents/skills/pottery/SKILL.md"))).toBe(false);
    expect(() => installSkills(root, v1, { names: ["pottery-nope"] })).toThrow(/Unknown skill "pottery-nope"/);
  });

  it("never overwrites the project's own file at the same path", () => {
    const root = temp();
    write(join(root, ".claude/skills/pottery/SKILL.md"), "ours");
    const result = installSkills(root, source("0.2.0", { "pottery/SKILL.md": "one" }));
    expect(result.skipped).toEqual([{ name: "pottery", file: ".claude/skills/pottery/SKILL.md", reason: "own-file" }]);
    expect(read(root, ".claude/skills/pottery/SKILL.md")).toBe("ours");
    expect(readLock(root)!.skills).toEqual({});
  });
});

describe("updateSkills and skillStatus", () => {
  it("updates untouched files, keeps edited ones, removes dropped ones, and reports what changed", () => {
    const root = temp();
    const v1 = source("0.2.0", { "pottery/SKILL.md": "one", "pottery/references/old.md": "old", "pottery-motion/SKILL.md": "motion" });
    installSkills(root, v1);
    write(join(root, ".claude/skills/pottery-motion/SKILL.md"), "motion, edited by the team");

    const v2 = source("0.3.0", { "pottery/SKILL.md": "two", "pottery/references/new.md": "new", "pottery-motion/SKILL.md": "motion v2" });
    expect(skillStatus(root, v2)).toEqual([
      { name: "pottery", version: "0.2.0", modified: [], missing: [], outdated: true },
      { name: "pottery-motion", version: "0.2.0", modified: [".claude/skills/pottery-motion/SKILL.md"], missing: [], outdated: true },
    ]);

    const result = updateSkills(root, v2);
    expect(read(root, ".claude/skills/pottery/SKILL.md")).toBe("two");
    expect(read(root, ".claude/skills/pottery/references/new.md")).toBe("new");
    expect(existsSync(join(root, ".claude/skills/pottery/references/old.md"))).toBe(false);
    expect(result.removed).toEqual([".claude/skills/pottery/references/old.md"]);
    expect(read(root, ".claude/skills/pottery-motion/SKILL.md")).toBe("motion, edited by the team");
    expect(result.skipped).toEqual([{ name: "pottery-motion", file: ".claude/skills/pottery-motion/SKILL.md", reason: "edited" }]);
    expect(skillStatus(root, v2).find((s) => s.name === "pottery")).toEqual({ name: "pottery", version: "0.3.0", modified: [], missing: [], outdated: false });

    // --overwrite replaces the edited file too.
    updateSkills(root, v2, { overwrite: true });
    expect(read(root, ".claude/skills/pottery-motion/SKILL.md")).toBe("motion v2");
  });

  it("adds a copy for another agent's folder and leaves the first one where it is", () => {
    const root = temp();
    const v1 = source("0.2.0", { "pottery/SKILL.md": "one", "pottery/references/a.md": "a" });
    installSkills(root, v1);
    const result = installSkills(root, v1, { dir: ".agents/skills" });
    expect(result.removed).toEqual([]);
    expect(result.installed.map((i) => ({ name: i.name, files: [...i.files].sort() }))).toEqual([{ name: "pottery", files: [".agents/skills/pottery/SKILL.md", ".agents/skills/pottery/references/a.md"] }]);
    expect(read(root, ".claude/skills/pottery/SKILL.md")).toBe("one");
    expect(read(root, ".agents/skills/pottery/SKILL.md")).toBe("one");
    expect(Object.keys(readLock(root)!.skills!.pottery.files).sort()).toEqual([
      ".agents/skills/pottery/SKILL.md",
      ".agents/skills/pottery/references/a.md",
      ".claude/skills/pottery/SKILL.md",
      ".claude/skills/pottery/references/a.md",
    ]);
    expect(skillStatus(root, v1)).toEqual([{ name: "pottery", version: "0.2.0", modified: [], missing: [], outdated: false }]);
  });

  it("updates a skill in every folder it is installed in, dropping a removed file from each", () => {
    const root = temp();
    const v1 = source("0.2.0", { "pottery/SKILL.md": "one", "pottery/references/old.md": "old" });
    installSkills(root, v1);
    installSkills(root, v1, { dir: ".agents/skills" });
    const v2 = source("0.3.0", { "pottery/SKILL.md": "two" });
    expect(skillStatus(root, v2)[0].outdated).toBe(true);
    const result = updateSkills(root, v2);
    expect(read(root, ".claude/skills/pottery/SKILL.md")).toBe("two");
    expect(read(root, ".agents/skills/pottery/SKILL.md")).toBe("two");
    expect(result.removed.sort()).toEqual([".agents/skills/pottery/references/old.md", ".claude/skills/pottery/references/old.md"]);
    expect(Object.keys(readLock(root)!.skills!.pottery.files).sort()).toEqual([".agents/skills/pottery/SKILL.md", ".claude/skills/pottery/SKILL.md"]);
    expect(skillStatus(root, v2)[0].outdated).toBe(false);
  });

  it("keeps each skill in the folder it was installed into", () => {
    const root = temp();
    installSkills(root, source("0.2.0", { "pottery/SKILL.md": "one" }), { dir: ".agents/skills" });
    updateSkills(root, source("0.3.0", { "pottery/SKILL.md": "two" }));
    expect(read(root, ".agents/skills/pottery/SKILL.md")).toBe("two");
    expect(existsSync(join(root, ".claude/skills/pottery/SKILL.md"))).toBe(false);
  });
});

describe("skill installation evidence and recovery", () => {
  const file = "pottery/SKILL.md";
  const cwd = ".agents/skills";
  const dir = ".claude/skills";

  it("predicts all folders, additions, removals and skips without touching the checkout", () => {
    const root = temp();
    const v1 = source("0.7.0", { [file]: "one", "pottery/references/old.md": "old" });
    const v2 = source("0.7.1", { [file]: "two", "pottery/references/new.md": "new" });
    const first = installSkills(root, v1, { dryRun: true });
    expect(existsSync(join(root, dir))).toBe(false);
    expect(readLock(root)).toBeUndefined();
    expect(installSkills(root, v1)).toEqual(first);
    installSkills(root, v1, { dir: cwd });
    write(join(root, cwd, file), "keep this");
    const before = read(root, "pottery.lock");
    const preview = updateSkills(root, v2, { dryRun: true });
    expect(preview.skipped).toEqual([{ name: "pottery", file: cwd + "/" + file, reason: "edited" }]);
    expect(preview.installed).toHaveLength(2);
    expect(preview.removed).toHaveLength(2);
    expect(read(root, "pottery.lock")).toBe(before);
    expect(read(root, dir + "/" + file)).toBe("one");
    expect(read(root, cwd + "/pottery/references/old.md")).toBe("old");
    expect(updateSkills(root, v2)).toEqual(preview);
    expect(read(root, cwd + "/" + file)).toBe("keep this");
    expect(updateSkills(root, v2).installed).toEqual([]);
  });

  it("does not touch unchanged files or the lock, and counts a missing or overwritten file as restored", () => {
    const root = temp();
    const v1 = source("0.7.1", { [file]: "same\n" });
    installSkills(root, v1);
    const path = join(root, dir, file);
    // Line ending changes do not turn an otherwise identical copy into a replacement.
    write(path, "same\r\n");
    const spy = vi.spyOn(util, "writeFileAtomic");
    try {
      expect(updateSkills(root, v1).installed).toEqual([]);
      expect(spy).not.toHaveBeenCalled();
      rmSync(path);
      expect(updateSkills(root, v1).installed[0]?.files).toEqual([dir + "/" + file]);
      expect(readFileSync(path, "utf8")).toBe("same\n");
      write(path, "user");
      expect(updateSkills(root, v1, { overwrite: true }).installed[0]?.files).toEqual([dir + "/" + file]);
    } finally {
      spy.mockRestore();
    }
  });

  it("rolls back the earlier folder and obsolete file if the second folder fails", () => {
    const root = temp();
    const old = "pottery/references/old.md";
    const v1 = source("0.7.0", { [file]: "old", [old]: "keep" });
    const v2 = source("0.7.1", { [file]: "new" });
    installSkills(root, v1);
    installSkills(root, v1, { dir: cwd });
    const before = read(root, "pottery.lock");
    const atomic = util.writeFileAtomic;
    const spy = vi.spyOn(util, "writeFileAtomic").mockImplementation((dest, content) => {
      if (dest === join(root, cwd, file)) throw Error("disk full");
      atomic(dest, content);
    });
    try {
      expect(() => updateSkills(root, v2)).toThrow(/disk full/);
      for (const prefix of [dir, cwd]) for (const base of ["", ".pottery/base/"]) {
        expect(read(root, base + prefix + "/" + file)).toBe("old");
        expect(read(root, base + prefix + "/" + old)).toBe("keep");
      }
      expect(read(root, "pottery.lock")).toBe(before);
    } finally {
      spy.mockRestore();
    }
  });

  it("checks the whole read set for concurrent edits and leaves them untouched", () => {
    const root = temp();
    const version = source("0.7.1", { [file]: "main", "pottery/references/more.md": "ref" });
    const next = join(root, dir, "pottery/references/more.md");
    const atomic = util.writeFileAtomic;
    const spy = vi.spyOn(util, "writeFileAtomic").mockImplementation((dest, content) => {
      atomic(dest, content);
      if (dest === join(root, dir, file)) write(next, "inserted by editor");
    });
    try {
      expect(() => installSkills(root, version)).toThrow();
      expect(readFileSync(next, "utf8")).toBe("inserted by editor");
      expect(existsSync(join(root, dir, file))).toBe(false);
      expect(existsSync(join(root, ".pottery/base", dir, file))).toBe(false);
      expect(readLock(root)).toBeUndefined();
    } finally {
      spy.mockRestore();
    }
  });
});
