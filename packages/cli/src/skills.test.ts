import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setLocale } from "@ptry/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installSessionHook, potteryCommand, runSkills, SETTINGS_FILE } from "./skills.js";

const dirs: string[] = [];
beforeEach(() => setLocale("en"));
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function project(files: Record<string, string> = {}): string {
  const root = mkdtempSync(join(tmpdir(), "pottery-cli-skills-"));
  dirs.push(root);
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(join(root, file, ".."), { recursive: true });
    writeFileSync(join(root, file), content);
  }
  return root;
}

const settings = (root: string) => JSON.parse(readFileSync(join(root, SETTINGS_FILE), "utf8"));

it("reports a machine-readable plan and a matching install without changing hooks during preview", () => {
  const root = project();
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  const result = (dryRun: boolean) => {
    log.mockClear();
    runSkills(root, "add", ["pottery"], { dryRun, json: true, hook: true, dir: ".agents/skills" }, "0.7.1");
    expect(log).toHaveBeenCalledOnce();
    return JSON.parse(log.mock.calls[0][0]);
  };
  try {
    const before = result(true);
    expect(before).toMatchObject({ action: "add", dryRun: true, hook: "added" });
    expect(before.installed[0].files).toContain(".agents/skills/pottery/SKILL.md");
    expect(before.installed.flatMap((item: { files: string[] }) => item.files).filter((file: string) => file.endsWith(".ko.md"))).toEqual([]);
    expect(readdirSync(root)).toEqual([]);
    expect(result(false)).toEqual({ ...before, dryRun: false });
    expect(existsSync(join(root, SETTINGS_FILE))).toBe(true);
    log.mockClear();
    runSkills(root, "list", [], { json: true }, "0.7.1");
    const status = JSON.parse(log.mock.calls[0][0]);
    expect(status.installed).toEqual([{ name: "pottery", version: "0.7.1", modified: [], missing: [], outdated: false }]);
    expect(status.available).toContain("pottery-a11y");
  } finally {
    log.mockRestore();
  }
});

describe("installSessionHook", () => {
  it("adds a SessionStart hook that prints the brief info, once", () => {
    const root = project({ "pnpm-lock.yaml": "" });
    expect(installSessionHook(root)).toBe("added");
    expect(settings(root)).toEqual({ hooks: { SessionStart: [{ hooks: [{ type: "command", command: "pnpm exec pottery info --json --brief" }] }] } });
    expect(installSessionHook(root)).toBe("present");
    expect(settings(root).hooks.SessionStart).toHaveLength(1);
  });

  it("merges into existing settings and keeps the rest", () => {
    const existing = { permissions: { allow: ["Bash(pnpm test)"] }, hooks: { SessionStart: [{ matcher: "startup", hooks: [{ type: "command", command: "echo hi" }] }], Stop: [] } };
    const root = project({ "package-lock.json": "{}", [SETTINGS_FILE]: JSON.stringify(existing) });
    installSessionHook(root);
    expect(settings(root)).toEqual({
      permissions: { allow: ["Bash(pnpm test)"] },
      hooks: { SessionStart: [existing.hooks.SessionStart[0], { hooks: [{ type: "command", command: "npx pottery info --json --brief" }] }], Stop: [] },
    });
  });

  it("refuses to rewrite settings that are not valid JSON", () => {
    const root = project({ [SETTINGS_FILE]: "{ broken" });
    expect(() => installSessionHook(root)).toThrow(/not valid JSON/);
    expect(readFileSync(join(root, SETTINGS_FILE), "utf8")).toBe("{ broken");
  });
});

describe("potteryCommand", () => {
  it("runs the project's own binary through its package manager", () => {
    expect(potteryCommand(project({ "yarn.lock": "" }))).toBe("yarn pottery");
    expect(potteryCommand(project({ "bun.lock": "" }))).toBe("bunx pottery");
  });
});
