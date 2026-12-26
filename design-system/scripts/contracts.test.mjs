import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, beforeEach, expect, it } from "vitest";
import { contracts, delta } from "./contracts.mjs";

let root;
beforeEach(() => { root = mkdtempSync(join(tmpdir(), "pottery-api-")); });
afterEach(() => rmSync(root, { force: true, recursive: true }));

const save = (code, version = "1", name = "box", symbols = ["Box"]) => writeFileSync(join(root, name + ".json"), JSON.stringify({
  name, files: [{ type: "registry:ui", target: name + ".tsx", content: code }],
  registryDependencies: [], meta: { pottery: { version, exports: symbols } },
}));

it("does not count the absence of a registry, mixed registries or duplicate public exports as a pass", () => {
  expect(() => contracts(root)).toThrow(/non-empty/);
  save("export const Box = 1;", "1", "box", ["Box", "Box"]);
  expect(() => contracts(root)).toThrow(/export/i);
  save("export const Box = 1;");
  save("export const Other = 2;", "2", "other", ["Other"]);
  expect(() => contracts(root)).toThrow(/single version/);
});

it("checks callbacks, required props, defaults and option sets independently of the editor", () => {
  save('type Tone = "a" | "b"; export function Box({tone = "b"}: {tone?: Tone; before?: string; onSave?(): void; hint?: string}) {}');
  const previous = contracts(root).ui;
  expect(delta(previous, previous)).toEqual({ added: [], changed: [], removed: [], required: [] });
  save('type Tone = "a" | "c"; export function Box({tone = "a"}: {tone?: Tone; onSave(): void; hint?: string; next: number; note?: string}) {}');
  const after = contracts(root).ui;
  const diff = delta(previous, after);
  expect(diff.removed).toEqual(["box.Box.before"]);
  expect(diff.required).toEqual(["box.Box.onSave", "box.Box.next"]);
  expect(diff.added).toEqual(["box.Box.note"]);
  expect(diff.changed).toContainEqual({ path: "box.Box.tone", property: "default", from: "b", to: "a" });
  expect(diff.changed).toContainEqual({ path: "box.Box.tone", property: "options", from: ["a", "b"], to: ["a", "c"] });
  expect(delta(previous, new Map()).removed).toEqual(["box"]);
});
