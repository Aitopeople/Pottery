import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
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

it.each(["SKILL.md", "SKILL.ko.md"])("keeps component lookup independent of page examples in %s", file => {
  const read = (skill: string) => readFileSync(join(repo, "skills", skill, file), "utf8");
  const start = read("pottery");
  const build = read("pottery-build");
  expect(start).toContain("pottery find --kind component ");
  expect(start).toContain("pottery info <name> --json --brief --spec");
  expect(build.match(/^.*pottery find --kind template .*$/gm)).toEqual([expect.stringContaining("**B5**")]);
  expect(build).not.toMatch(/`pottery build\b|`list-page`|`matched`/);
  for (const skill of ["pottery-build", "pottery-extend", "pottery-review"]) {
    expect(read(skill)).toContain("P13");
  }
});

it("keeps local edits, page work and the full skill set within their reading budgets", () => {
  // Count English entry files including discovery metadata, excluding on-demand references.
  const { skills } = lintSkills(join(repo, "skills"), { commands: {} });
  const words = (name: string) => readFileSync(join(repo, "skills", name, "SKILL.md"), "utf8").trim().split(/\s+/).length;
  const page = ["pottery", "pottery-direction", "pottery-build", "pottery-states"];
  expect(words("pottery")).toBeLessThanOrEqual(550);
  expect(page.reduce((sum, name) => sum + words(name), 0)).toBeLessThanOrEqual(1_650);
  expect(skills.reduce((sum, { name }) => sum + words(name), 0)).toBeLessThanOrEqual(5_500);
});

it.each(["SKILL.md", "SKILL.ko.md"])("links consumer review and pause behavior to their owning rules in %s", file => {
  const rule = (skill: string, id: string) => readFileSync(join(repo, "skills", skill, file), "utf8")
    .split("\n").find(line => line.startsWith(`- **${id}**`));
  expect(rule("pottery-extend", "E6")).toMatch(/dashboard|대시보드/);
  expect(readFileSync(join(repo, "skills/pottery-extend", file), "utf8")).not.toContain(".pottery/extensions.md");
  expect(rule("pottery-review", "R11")).toContain("pottery-extend` E6");
  expect(rule("pottery-immersive", "I6")).toContain("pottery-motion` M9");
});

/** A page's frame is the project's choice: no skill may make one of these a requirement again. */
it.each(["SKILL.md", "SKILL.ko.md"])("leaves the page's composition open in %s", file => {
  const read = (skill: string) => readFileSync(join(repo, "skills", skill, file), "utf8");
  expect(read("pottery")).toContain("pottery-direction");
  expect(read("pottery-build")).toMatch(/\*\*B3\*\*.*(Semantic HTML|시맨틱 HTML)/);
  expect(read("pottery-build")).toMatch(/\*\*B5\*\*.*(optional examples|선택해서 보는 예시)/);
  expect(read("pottery-review")).toMatch(/PageShell.*(is not a defect|결함이 아니)/);
});

describe.runIf(existsSync(bin))("the skills in this repository", () => {
  const context = (input: string) => execFileSync(process.execPath, [join(repo, "packages/cli/skills/pottery/scripts/context.mjs")], { input, encoding: "utf8" });

  it("keeps the example's checks and component inventory in a small fraction of its brief", () => {
    const raw = execFileSync(process.execPath, [bin, "info", "--json", "--brief"], { cwd: join(repo, "examples/order-table"), encoding: "utf8" });
    const info = JSON.parse(raw);
    const result = context(raw);
    const summary = JSON.parse(result);
    expect(summary).toMatchObject({ config: info.config, copy: info.copy, rules: { verify: info.rules.verify, rawHtml: info.rules.rawHtml } });
    expect(summary.components.installed).toEqual(info.components.installed.map(({ name }: { name: string }) => name));
    expect(result.length).toBeLessThan(raw.length / 4);
  });

  it("keeps team edits, missing files and version warnings, and passes unfamiliar schemas through", () => {
    const edited = { name: "button", modified: ["버튼.tsx"] };
    const missing = { name: "toast", missing: ["toast.tsx"] };
    const stale = { name: "pottery", outdated: true };
    const info = { schema: 1, brief: true, config: null, skills: [stale, { name: "current" }], rules: { verify: ["pnpm test"] },
      components: { installed: [edited, missing], available: [edited, { name: "stack" }] } };
    expect(JSON.parse(context(JSON.stringify(info)))).toMatchObject({
      config: null, skills: [stale], components: { attention: [edited, missing], availableToAdd: ["stack"] },
    });
    const future = { schema: 2, brief: true, extra: "keep" };
    expect(JSON.parse(context(JSON.stringify(future)))).toEqual(future);
  });

  // Starts the CLI once per command to read its help: about 3 seconds alone, more on a busy machine.
  it("pass the skill format check against the built CLI", { timeout: 30_000 }, () => {
    const commands = cliCommands();
    expect(commands.verify).toContain("--changed");
    expect(commands.verify).toContain("--stress");
    expect(commands.init).toContain("--no-skills");
    const { skills, problems } = lintSkills(join(repo, "skills"), { commands });
    expect(problems).toEqual([]);
    expect(skills.map((s) => s.name)).toEqual(expect.arrayContaining(["pottery", "pottery-a11y", "pottery-build", "pottery-copy", "pottery-direction", "pottery-extend", "pottery-flow", "pottery-immersive", "pottery-motion", "pottery-review", "pottery-shape", "pottery-states", "pottery-variants"]));
  });
});
