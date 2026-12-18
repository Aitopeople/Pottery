import { existsSync, readFileSync, renameSync, symlinkSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { removeTemp, temp, write } from "../../test/template-system.js";
import * as util from "../util.js";
import { commitRecoverable, installRecovery, restoreInstall } from "./recovery.js";

afterEach(() => { vi.restoreAllMocks(); removeTemp(); });

function fixture() {
  const root = temp("pottery-recovery-");
  const a = join(root, "src/a.ts"), b = join(root, "src/b.ts"), lock = join(root, "pottery.lock");
  const cache = join(root, ".pottery/cache/install");
  const read = (p: string) => readFileSync(p, "utf8");
  write(a, "old\r\n");
  const files = [
    { abs: a, before: read(a), after: "new" },
    { abs: b, before: undefined, after: "" },
    { abs: lock, before: undefined, after: "{}" },
  ];
  const run = () => commitRecoverable(root, files, "components");
  const inspect = () => installRecovery(root)!;
  return { root, a, b, lock, cache, run, read, inspect };
}

it("restores prior bytes and absence once, without reporting contents or reverting later team work", () => {
  const { root, a, b, lock, run, read, inspect } = fixture();
  expect(inspect()).toBeUndefined();
  run();
  const report = inspect();
  expect(JSON.stringify(report)).not.toContain("old");
  expect(report.files.map(f => f.action)).toEqual(["restore", "remove", "remove"]);
  write(join(root, "pottery/theme.json"), "team");
  restoreInstall(root, report.id);
  expect(read(a)).toBe("old\r\n");
  expect([b, lock].some(existsSync)).toBe(false);
  expect(read(join(root, "pottery/theme.json"))).toBe("team");
  expect(inspect()).toBeUndefined();
  expect(() => restoreInstall(root, report.id)).toThrow();
});

it("holds the complete unit when a later edit or deletion overlaps", () => {
  const { root, a, b, lock, run, read, inspect } = fixture();
  run();
  const id = inspect().id;
  write(a, "editor");
  unlinkSync(b);
  expect(inspect().conflicts).toEqual(["src/a.ts", "src/b.ts"]);
  expect(() => restoreInstall(root, id)).toThrow();
  expect(read(a)).toBe("editor");
  expect(read(lock)).toBe("{}");
});

it.each(["pending.json", "restoring.json"])("resumes %s after a process exit and rejects an earlier preview", mode => {
  const { root, a, b, lock, cache, run, read, inspect } = fixture();
  run();
  const original = inspect().id;
  renameSync(join(cache, "latest.json"), join(cache, mode));
  unlinkSync(lock);
  const partial = inspect();
  expect(partial.files.at(-1)?.action).toBe("unchanged");
  expect(() => restoreInstall(root, original)).toThrow();
  expect(run).toThrow();
  unlinkSync(b);
  expect(() => restoreInstall(root, partial.id)).toThrow();
  restoreInstall(root, inspect().id);
  expect(read(a)).toBe("old\r\n");
  expect(inspect()).toBeUndefined();
});

it("does not mistake an active installation for a recoverable crash", () => {
  const { run, inspect } = fixture();
  const atomic = util.writeFileAtomic;
  let checked = false;
  vi.spyOn(util, "writeFileAtomic").mockImplementation((path, body, guard) => {
    if (path.endsWith("a.ts")) {
      expect(inspect).toThrow();
      expect(run).toThrow();
      checked = true;
    }
    atomic(path, body, guard);
  });
  run();
  expect(checked).toBe(true);
  expect(inspect().state).toBe("completed");
});

it("serializes reclamation of a dead writer", () => {
  const { cache, run, inspect } = fixture();
  write(join(cache, "writer"), "2147483646");
  write(join(cache, "writer.reap-2147483646"), "another worker");
  expect(run).toThrow();
  unlinkSync(join(cache, "writer.reap-2147483646"));
  run();
  expect(inspect().state).toBe("completed");
});

it("refuses paths redirected to another directory, including during rollback", () => {
  const { root, run, inspect } = fixture();
  run();
  const id = inspect().id;
  renameSync(join(root, "src"), join(root, "old"));
  symlinkSync(join(root, "old"), join(root, "src"), "junction");
  try {
    expect(() => restoreInstall(root, id)).toThrow();
  } finally { unlinkSync(join(root, "src")); }
});

it("checks for concurrent edits again immediately before publishing the temp file", () => {
  const { a, run, read, inspect } = fixture();
  const atomic = util.writeFileAtomic;
  vi.spyOn(util, "writeFileAtomic").mockImplementation((path, body, guard) => {
    if (path === a) write(a, "editor");
    atomic(path, body, guard);
  });
  expect(run).toThrow();
  expect(read(a)).toBe("editor");
  expect(inspect()).toBeUndefined();
});
