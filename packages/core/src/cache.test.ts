import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { fileStamp, gitHeadId, StampCache } from "./cache.js";
import { resolveConfig } from "./config.js";
import { CheckSession, runCheckWith } from "./drift/engine.js";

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
