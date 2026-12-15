import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { affectedSources } from "./affected.js";

let root: string;
beforeEach(() => { root = mkdtempSync(join(tmpdir(), "pottery-imports-")); });
afterEach(() => rmSync(root, { recursive: true, force: true }));
function write(file: string, code: string) {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), code);
  return file;
}

it("tracks transitive local imports, renamed re-exports, cycles and literal dynamic imports", () => {
  const page = write("src/page.tsx", 'import { Panel } from "@/shared"; export const App = () => <Panel />;');
  write("src/shared/index.ts", 'export { Shell as Panel } from "./shell.js"; export * from "./other"');
  write("src/shared/shell.tsx", 'import "./other"; export const Shell = () => import("../ui/button")');
  write("src/shared/other.ts", 'export * from "./index"');
  const unaffected = write("src/other.tsx", 'import "react"; const label = "import(\'@/ui/button\')"');
  const button = write("src/ui/button.tsx", "export const Button = () => null;");
  const check = (files: string[]) => affectedSources(root, [page, unaffected], files, { "@": "src" });
  expect(check([button])).toEqual({ affected: [page], review: [] });
  expect(check(["src/ui/another.ts"])).toEqual({ affected: [], review: [] });
  expect(check([])).toEqual({ affected: [], review: [] });
});

it("keeps deleted files in the graph, and includes ambiguous consumers with a reason", () => {
  const removed = write("src/a.ts", 'export { x } from "./deleted"');
  const syntax = write("src/b.ts", "export const b = ");
  const computed = write("src/c.ts", "export const get = (key: string) => import(key)");
  const missing = write("src/d.tsx", 'import "./unknown"');
  const glob = write("src/e.tsx", 'export const files = import.meta.glob("./*.ts")');
  const entries = [removed, syntax, computed, missing, glob];
  const result = affectedSources(root, entries, ["src/deleted.ts"]);
  expect(result.affected).toEqual(entries);
  expect(result.review).toEqual([
    { file: syntax, reason: "syntax" }, { file: computed, reason: "dynamic" },
    { file: missing, reason: "unresolved" }, { file: glob, reason: "dynamic" },
  ]);
});

it("retains # aliases while stripping asset queries and refuses to guess extension precedence", () => {
  const file = write("src/dashboard.tsx", 'export { Button } from "#ui/button?raw";');
  const button = write("src/ui/button.ts", 'export const Button = "A";');
  const check = (changed: string[]) => affectedSources(root, [file], changed, { "#ui": "src/ui" });
  expect(check([button])).toEqual({ affected: [file], review: [] });
  expect(check(["other.ts"])).toEqual({ affected: [], review: [] });
  const other = write("src/ui/button.tsx", 'export const Button = "B";');
  expect(check([other])).toEqual({ affected: [file], review: [{ file, reason: "unresolved" }] });
});

it("does not inspect a module outside the project or evaluate source", () => {
  const page = write("src/page.ts", 'throw Error("not evaluated"); require("../../private")');
  expect(affectedSources(root, [page], ["src/other.ts"]).review).toEqual([{ file: page, reason: "unresolved" }]);
});
