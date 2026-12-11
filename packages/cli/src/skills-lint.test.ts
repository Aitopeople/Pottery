import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { lintSkills } from "@ptry/core";
import { describe, expect, it } from "vitest";

const repo = resolve(import.meta.dirname, "../../..");
const bin = join(repo, "packages/cli/dist/index.js");
const run = (...args: string[]) => execFileSync(process.execPath, [bin, ...args, "--lang", "en"], { encoding: "utf8" });

/** Every command and its long flags, read from the built CLI's help, so the skills are checked against what ships. */
function cliCommands(): Record<string, string[]> {
  const help = run("--help");
  const names = [...help.split("Commands:")[1].split("For more info")[0].matchAll(/^\s{2}([a-z][\w-]*)/gm)].map((m) => m[1]);
  return Object.fromEntries(names.map((name) => [name, [...run(name, "--help").matchAll(/^\s{2}(?:-\w, )?(--[a-z][\w-]*)/gm)].map((m) => m[1])]));
}

describe.runIf(existsSync(bin))("the skills in this repository", () => {
  // Starts the CLI once per command to read its help: about 3 seconds alone, more on a busy machine.
  it("pass the skill format check against the built CLI", { timeout: 30_000 }, () => {
    const commands = cliCommands();
    expect(commands.verify).toContain("--changed");
    expect(commands.init).toContain("--no-skills");
    const { skills, problems } = lintSkills(join(repo, "skills"), { commands });
    expect(problems).toEqual([]);
    expect(skills.map((s) => s.name)).toEqual(expect.arrayContaining(["pottery", "pottery-a11y", "pottery-build", "pottery-copy", "pottery-extend", "pottery-flow", "pottery-immersive", "pottery-motion", "pottery-review", "pottery-shape", "pottery-states", "pottery-variants"]));
  });
});
