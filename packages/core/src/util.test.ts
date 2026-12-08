import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { contrastExact, contrastRatio } from "./tokens/color.js";
import { globToRegExp, parseJson, readJson, writeFileAtomic } from "./util.js";

describe("globToRegExp", () => {
  it("expands globs inside braces and treats an unclosed brace literally", () => {
    expect(globToRegExp("src/{*.ts,*.tsx}").test("src/a.tsx")).toBe(true);
    expect(globToRegExp("{a/**,b}").test("a/x/y")).toBe(true);
    expect(globToRegExp("src/{a").test("src/{a")).toBe(true);
    expect(globToRegExp("src/**/*.{ts,tsx}").test("src/x/y.ts")).toBe(true);
  });
});

describe("contrast", () => {
  it("decides on the exact ratio, not the rounded one", () => {
    expect(contrastRatio("#6363f8", "#ffffff")).toBe(4.5);
    expect(contrastExact("#6363f8", "#ffffff")).toBeLessThan(4.5);
  });
});

const dirs: string[] = [];
const tempDir = () => {
  const dir = mkdtempSync(join(tmpdir(), "pottery-util-"));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("JSON reads", () => {
  it("accept a byte-order mark", () => {
    expect(parseJson<{ a: number }>('﻿{"a":1}', "x.json")).toEqual({ a: 1 });
    const file = join(tempDir(), "bom.json");
    writeFileSync(file, '﻿{"b":2}', "utf8");
    expect(readJson<{ b: number }>(file)).toEqual({ b: 2 });
  });

  it("name the file when the text is not JSON", () => {
    expect(() => parseJson("{nope", "tokens/seeds.json")).toThrow(/^tokens\/seeds\.json: /);
  });
});

describe("writeFileAtomic", () => {
  it("replaces the file and leaves no temp file behind", () => {
    const dir = tempDir();
    const file = join(dir, "a.tsx");
    writeFileSync(file, "old");
    writeFileAtomic(file, "new");
    expect(readFileSync(file, "utf8")).toBe("new");
    expect(readdirSync(dir)).toEqual(["a.tsx"]);
  });

  it("removes the temp file when the rename fails", () => {
    const dir = tempDir();
    // A directory in the target's place: the rename cannot succeed.
    mkdirSync(join(dir, "target"));
    expect(() => writeFileAtomic(join(dir, "target"), "x")).toThrow();
    expect(readdirSync(dir)).toEqual(["target"]);
  });
});
