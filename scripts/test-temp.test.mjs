import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, it, onTestFinished } from "vitest";
import { cleanTemp, testRun } from "./test-temp.mjs";

// Under Vitest tmpdir() is already private to this run. Use it for the
// simulated controller too, so these cases cannot create legacy Temp files.
function abandoned() {
  const program = 'import { testRun } from "./test-temp.mjs"; console.log(testRun("system").dir)';
  const dir = execFileSync(process.execPath, ["--input-type=module", "-e", program], {
    cwd: import.meta.dirname, encoding: "utf8", windowsHide: true,
  }).trim();
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

it("cleans up after a stopped controller without touching live or unmarked siblings", () => {
  const live = testRun("system");
  onTestFinished(() => live.close());
  const unknown = mkdtempSync(join(dirname(live.dir), "run-"));
  onTestFinished(() => rmSync(unknown, { recursive: true }));
  const stale = abandoned();
  writeFileSync(join(stale, "artifact"), "test");
  cleanTemp();
  expect(existsSync(stale)).toBe(false);
  expect(existsSync(live.dir)).toBe(true);
  expect(existsSync(unknown)).toBe(true);
}, 30000);

it("keeps a worker still running after its controller exits", () => {
  const dir = abandoned();
  writeFileSync(join(dir, "worker-" + process.pid), "");
  cleanTemp();
  expect(existsSync(dir)).toBe(true);
});

it("leaves links and Git data alone even under a marked directory", () => {
  const dir = abandoned();
  const other = mkdtempSync(join(tmpdir(), "pottery-link-"));
  onTestFinished(() => rmSync(other, { recursive: true, force: true }));
  mkdirSync(join(other, "original"));
  symlinkSync(other, join(dir, "link"), "junction");
  const git = abandoned();
  mkdirSync(join(git, ".git"));
  cleanTemp();
  expect(existsSync(join(dir, "link"))).toBe(true);
  expect(existsSync(join(other, "original"))).toBe(true);
  expect(existsSync(join(git, ".git"))).toBe(true);
});
