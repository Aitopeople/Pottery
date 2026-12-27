import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { fileStamp, gitHeadId, StampCache } from "./cache.js";
import { resolveConfig } from "./config.js";
import { CheckSession, runCheckWith } from "./drift/engine.js";
import { withLocale } from "./i18n/index.js";
import { resolveRules } from "./drift/rules.js";

const systemDir = resolve(import.meta.dirname, "../../../design-system");
const dirs: string[] = [];
const tempDir = () => {
  const dir = mkdtempSync(join(tmpdir(), "pottery-cache-"));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** Write a file and move its mtime, so two writes within one clock tick still get different stamps. */
let tick = 1;
const write = (file: string, text: string) => {
  writeFileSync(file, text);
  const t = new Date(Date.now() + tick++ * 1000);
  utimesSync(file, t, t);
};

describe("StampCache", () => {
  it("recomputes only when the file changes", () => {
    const file = join(tempDir(), "a.txt");
    write(file, "one");
    const cache = new StampCache<string>();
    let calls = 0;
    const read = () => `${++calls}`;
    expect(cache.get(file, read)).toBe("1");
    expect(cache.get(file, read)).toBe("1");
    write(file, "two");
    expect(cache.get(file, read)).toBe("2");
    expect(fileStamp(join(file, "missing"))).toBe("-");
  });
});

describe("gitHeadId", () => {
  it("reads the same commit git reports, without spawning git", () => {
    const sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: import.meta.dirname, encoding: "utf8" }).trim();
    expect(gitHeadId(import.meta.dirname)).toMatch(new RegExp(`${sha}$`));
    expect(gitHeadId(tmpdir())).toBeUndefined();
  });
});

describe("CheckSession", () => {
  const project = () => {
    const root = tempDir();
    mkdirSync(join(root, "src"));
    const file = join(root, "src", "a.tsx");
    write(file, 'export const A = () => <div className="p-[13px]" />;\n');
    const config = resolveConfig(root, { system: { source: systemDir }, drift: { include: ["src/**/*.{ts,tsx,css}"] } });
    return { root, file, config };
  };

  it("gives the same report warm as cold, and re-checks a file after it changes", async () => {
    const { file, config } = project();
    const session = new CheckSession();
    const env = await session.environment(config);
    const cold = runCheckWith(env, undefined, session);
    expect(cold.findings.map((f) => f.rule)).toEqual(["arbitrary-value"]);
    expect(await session.environment(config)).toBe(env);
    expect(runCheckWith(env, undefined, session)).toEqual(cold);

    write(file, 'export const A = () => <div className="p-md" />;\n');
    expect(runCheckWith(await session.environment(config), undefined, session).findings).toEqual([]);
  });

  it("checks only the active Tailwind theme when a team keeps the product scale", async () => {
    const { root, file, config } = project();
    config.styles.global = "src/global.css";
    const session = new CheckSession();
    const env = await session.environment(config);
    const global = join(root, "src/global.css");
    const colors = join(root, "src/colors.css");
    const tw = join(root, "node_modules/tailwindcss");
    mkdirSync(tw, { recursive: true });
    write(join(tw, "theme.css"), "@theme default { --spacing: .25rem; --text-sm: .875rem; --color-teal-800: teal; }");
    write(global, '@import "tailwindcss" source("../"); @import "./colors.css";');
    write(colors, "@theme inline { --color-card: var(--card); } :root { --card: white; --color-plain: red; }");
    write(join(root, "src/unused.css"), "@theme { --color-unused: red; }");
    write(file, '<div className="text-sm -mt-2 gap-1.5 hover:bg-teal-800/50 bg-card bg-plain bg-unused bg-typo gap-1.2 w-sm p-[13px]" />');
    const check = (rules = env.rules) => runCheckWith({ ...env, rules }, ["src/a.tsx"], session).findings.map(f => f.text);
    const strict = check();
    // bg-card is the product's own @theme name; Tailwind's defaults are not.
    expect(strict).toHaveLength(10);
    const all = strict.toSpliced(strict.indexOf("bg-plain"), 0, "bg-card");
    const mixed = resolveRules({ tailwind: { themeReset: false } });
    const invalid = ["bg-plain", "bg-unused", "bg-typo", "gap-1.2", "w-sm", "p-[13px]"];
    expect(check(mixed)).toEqual(invalid);
    expect(check()).toEqual(strict);
    write(colors, ":root { --color-card: white; --card: white; --color-plain: red; }");
    expect(check(mixed)).toEqual(["bg-card", ...invalid]);
    write(colors, "@theme { --color-*: initial; --color-card: white; }");
    expect(check(mixed)).toEqual(["hover:bg-teal-800/50", ...invalid]);
    write(colors, "@theme { --spacing-*: initial; --color-card: white; }");
    expect(check(mixed)).toEqual(["-mt-2", "gap-1.5", ...invalid]);
    write(colors, "@theme { --*: initial; }");
    expect(check(mixed)).toEqual(all);
    write(global, '@import "tailwindcss"; @import "team/tokens.css";');
    config.raw.system = { package: "team" };
    expect(check(mixed)).toEqual(["bg-card", ...invalid]);
  });

  it("keeps the system strict and checks product @apply and scheme overrides against the same theme", async () => {
    const { root, file, config } = project();
    config.styles.global = "src/global.css";
    const session = new CheckSession();
    const env = await session.environment(config);
    const rules = resolveRules({ tailwind: { themeReset: false } });
    mkdirSync(join(root, config.components.dir), { recursive: true });
    write(join(root, config.components.dir, "example.tsx"), '// pottery: example@1.0.0 base-ui sha256:3f9a1c2b7d4e\n<div className="bg-card" />');
    write(file, '<div className="dark:bg-card text-sm bg-card/oops -p-4 p-1.25 h-news w-news max-w-feature" />');
    write(join(root, "src/global.css"), [
      "@theme { --color-card: white; --text-sm: 1rem; --spacing: .25rem; --container-news: 30rem; }",
      "@theme { --spacing-feature: 1rem; --container-feature: 40rem; }",
      ".box { @apply bg-card text-sm gap-3 bg-typo; }",
    ].join("\n"));
    const report = runCheckWith({ ...env, rules }, undefined, session);
    expect(report.findings.map(f => [f.rule, f.text])).toEqual([
      ["no-theme-overrides", "dark:bg-card"],
      ["off-theme-class", "bg-card/oops"],
      ["off-theme-class", "-p-4"],
      ["off-theme-class", "h-news"],
      ["off-theme-class", "max-w-feature"],
      ["off-theme-class", "bg-card"],
      ["off-theme-class", "bg-typo"],
    ]);
  });

  it("checks imported literal class lists at the use site and invalidates the dependent on edits, ambiguity and deletion", async () => {
    const { root, file, config } = project();
    const session = new CheckSession();
    const env = await session.environment(config);
    const source = join(root, "src", "layout.ts");
    const other = join(root, "src", "layout.tsx");
    const app = 'import { actions as row } from "./layout";\nexport const A = () => <div className={row} />;\n';
    write(file, app);
    const check = () => runCheckWith(env, ["src/a.tsx"], session);
    expect(check().summary.review).toBe(1);
    write(source, 'export const actions = "flex gap-xs" as const;');
    expect(check().summary.review).toBe(0);
    expect(check().findings).toEqual([]);
    write(source, 'export const actions = "flex p-[13px]";');
    expect(check().findings).toMatchObject([{ rule: "arbitrary-value", text: "p-[13px]", file: "src/a.tsx", line: 2, column: app.split("\n")[1].indexOf("row") + 1 }]);
    write(other, 'export const actions = "flex";');
    expect(check().summary.review).toBe(1);
    rmSync(other);
    expect(check().findings).toHaveLength(1);
    write(source, 'export const actions = compute();');
    expect(check().summary.review).toBe(1);
    write(source, 'export const actions = "gap-sm";');
    expect(check().summary.review).toBe(0);
    rmSync(source);
    expect(check().summary.review).toBe(1);
  });

  it("never runs imported class modules and keeps excluded, re-exported and type-only bindings under review", async () => {
    const { root, file, config } = project();
    const session = new CheckSession();
    const env = await session.environment(config);
    write(join(root, "src", "known.ts"), 'throw Error("must not run"); export const value = "p-[17px]";');
    write(join(root, "src", "indirect.ts"), 'export { value } from "./known";');
    write(join(root, "excluded.ts"), 'export const value = "p-md";');
    write(file, `
      import { value as allowed } from "./known";
      import type { value as type } from "./known";
      import { value as indirect } from "./indirect";
      import { value as excluded } from "../excluded";
      import { value as unknown } from "./unknown";
      export const A = () => <div className={cn(allowed, type, indirect, excluded, unknown)} />;`);
    const report = runCheckWith(env);
    expect(report.findings.map(f => f.text)).toEqual(["p-[17px]"]);
    expect(report.files.flatMap(f => f.review.map(r => r.text))).toEqual(["type", "indirect", "excluded", "unknown"]);
  });

  it("does not let one report's edits leak into the next", async () => {
    const { config } = project();
    const session = new CheckSession();
    const env = await session.environment(config);
    const first = runCheckWith(env, undefined, session);
    first.findings[0].message = "changed by a caller";
    first.findings[0].baseline = true;
    const second = runCheckWith(env, undefined, session);
    expect(second.findings[0].message).not.toBe("changed by a caller");
    expect(second.findings[0].baseline).toBeUndefined();
  });

  it("answers each language in its own words from one session", async () => {
    const { config } = project();
    const session = new CheckSession();
    const env = await session.environment(config);
    const message = (locale: "en" | "ko") => withLocale(locale, () => runCheckWith(env, undefined, session).findings[0].message);
    const ko = message("ko");
    expect(ko).toMatch(/[가-힣]/);
    expect(message("en")).not.toMatch(/[가-힣]/);
    expect(message("ko")).toBe(ko);
  });

  it("re-checks every file when a project CSS variable appears", async () => {
    const { root, file, config } = project();
    write(file, 'export const A = () => <div className="p-(--my-gap)" />;\n');
    const session = new CheckSession();
    const env = await session.environment(config);
    expect(runCheckWith(env, undefined, session).findings.map((f) => f.rule)).toEqual(["unknown-token"]);
    write(join(root, "src", "local.css"), ":root { --my-gap: 12px; }\n");
    expect(runCheckWith(env, undefined, session).findings.map((f) => f.rule)).not.toContain("unknown-token");
  });
});
