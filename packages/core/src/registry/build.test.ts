import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildRegistry, classNameAccepts, libModules, type ComponentSource, type RegistryItem, undeclaredDependencies } from "./build.js";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function system(reviews?: unknown) {
  const root = mkdtempSync(join(tmpdir(), "pottery-registry-"));
  dirs.push(root);
  writeFileSync(join(root, "package.json"), JSON.stringify({ name: "ds", version: "1.0.0" }));
  const dir = join(root, "components", "pill");
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "registry-item.json"),
    JSON.stringify({
      name: "pill",
      title: "Pill",
      description: "A pill",
      files: [{ path: "pill.tsx", target: "pill.tsx", type: "registry:ui" }],
      meta: { owner: "@ds", maturity: { "base-ui": "beta" }, exports: ["Pill"], ...(reviews ? { reviews } : {}) },
    }),
  );
  writeFileSync(join(dir, "pill.tsx"), "export const Pill = () => <span />;\n");
  return root;
}

const builtItem = (root: string) => JSON.parse(readFileSync(join(root, "registry", "v1.0.0", "base-ui", "pill.json"), "utf8")) as RegistryItem;

describe("buildRegistry", () => {
  it("carries the recorded design review into the built item and the index", () => {
    const reviews = { design: { by: "@design", date: "2026-12-08", notes: "Matches the spec." } };
    const root = system(reviews);
    const { index } = buildRegistry(root);
    expect(index.items[0].reviews).toEqual(reviews);
    expect(builtItem(root).meta.pottery.reviews).toEqual(reviews);
  });

  it("carries required parts into the built item and the index, where a product's Drift reads them", () => {
    const root = system();
    const file = join(root, "components", "pill", "registry-item.json");
    const src = JSON.parse(readFileSync(file, "utf8")) as ComponentSource;
    const composition = { Pill: { requires: ["PillLabel"] } };
    writeFileSync(file, JSON.stringify({ ...src, meta: { ...src.meta, composition } }));
    const { index } = buildRegistry(root);
    expect(index.items[0].composition).toEqual(composition);
    expect(builtItem(root).meta.pottery.composition).toEqual(composition);
  });

  it("leaves reviews out when none is recorded", () => {
    const root = system();
    const { index } = buildRegistry(root);
    expect(index.items[0]).not.toHaveProperty("reviews");
    expect(builtItem(root).meta.pottery).not.toHaveProperty("reviews");
  });
});

describe("classNameAccepts", () => {
  const src = (accepts?: Record<string, string[]>) =>
    ({
      name: "popover",
      title: "Popover",
      description: "",
      files: [],
      meta: { owner: "@ds", maturity: {}, exports: ["Popover", "PopoverTrigger", "PopoverContent"], ...(accepts ? { classNameAccepts: accepts } : {}) },
    }) as unknown as ComponentSource;
  const code = `export const Popover = Base.Root;
export const PopoverTrigger = Base.Trigger;
export const Internal = Base.Arrow;
export function PopoverContent() {}`;

  it("lets bare primitive parts take any class and keeps what the item declares", () => {
    expect(classNameAccepts(src({ PopoverContent: ["shadow"] }), [code])).toEqual({ PopoverContent: ["shadow"], Popover: ["*"], PopoverTrigger: ["*"] });
  });

  it("returns nothing for a component whose exports all have a look", () => {
    expect(classNameAccepts(src(), ["export function PopoverContent() {}"])).toBeUndefined();
  });
});

describe("undeclaredDependencies", () => {
  const owners = new Map([
    ["@/components/ui/dialog", "dialog"],
    ["@/components/ui/button", "button"],
    ["@/components/ui/input", "input"],
    ["@/components/ui/field", "field"],
    ["@/lib/utils", "utils"],
    ["@/lib/format", "utils"],
  ]);
  const depsOf = new Map([
    ["dialog", ["utils", "button"]],
    ["button", ["utils"]],
    ["input", ["utils", "field"]],
    ["field", ["utils"]],
    ["utils", []],
  ]);
  const item = (registryDependencies: string[]) => ({ name: "dialog", registryDependencies, files: [], dir: "" });

  it("names an item a story imports that the item does not install", () => {
    const story = 'import { Dialog } from "@/components/ui/dialog";\nimport { Input } from "@/components/ui/input";\n';
    expect(undeclaredDependencies(item(["utils", "button"]), [story], owners, depsOf)).toEqual(["input"]);
  });

  it("accepts what the item installs through its dependencies, and its own modules", () => {
    const code = 'import { cn } from "@/lib/utils";\nimport { formatMoney } from "@/lib/format";\nimport { Field } from "@/components/ui/field";\nimport { Dialog } from "@/components/ui/dialog";\n';
    expect(undeclaredDependencies(item(["utils", "input"]), [code], owners, depsOf)).toEqual([]);
  });

  it("ignores packages and modules no item ships", () => {
    expect(undeclaredDependencies(item([]), ['import * as React from "react";\nimport { x } from "@/hooks/use-x";\n'], owners, depsOf)).toEqual([]);
  });
});

describe("buildRegistry dependency check", () => {
  it("fails, before writing anything, when a story imports an item the component does not list", () => {
    const root = system();
    const other = join(root, "components", "chip");
    mkdirSync(other, { recursive: true });
    writeFileSync(join(other, "registry-item.json"), JSON.stringify({ name: "chip", title: "Chip", description: "A chip", files: [{ path: "chip.tsx", target: "chip.tsx", type: "registry:ui" }], meta: { owner: "@ds", maturity: { "base-ui": "beta" }, exports: ["Chip"] } }));
    writeFileSync(join(other, "chip.tsx"), "export const Chip = () => <span />;\n");
    const pill = join(root, "components", "pill");
    const item = JSON.parse(readFileSync(join(pill, "registry-item.json"), "utf8"));
    item.files.push({ path: "pill.stories.tsx", target: "pill.stories.tsx", type: "registry:example" });
    writeFileSync(join(pill, "registry-item.json"), JSON.stringify(item));
    writeFileSync(join(pill, "pill.stories.tsx"), 'import { Chip } from "@/components/ui/chip";\nimport { Pill } from "@/components/ui/pill";\n');
    expect(() => buildRegistry(root)).toThrow(/pill: imports chip without listing it/);
    expect(existsSync(join(root, "registry"))).toBe(false);
  });
});

describe("libModules", () => {
  const lib = (target: string, content: string) => ({ target, type: "registry:lib", content });

  it("maps each declared export to the lib file that holds it", () => {
    const files = [lib("utils.ts", "export function cn() {}\n"), lib("format.ts", "export const formatMoney = () => '';\nexport function helper() {}\n")];
    // helper is exported by the file but not declared by the item, so a page is not sent to it.
    expect(libModules(files, ["cn", "formatMoney"])).toEqual({ "@/lib/utils": ["cn"], "@/lib/format": ["formatMoney"] });
  });

  it("sends a name the folder's index re-exports to the folder, and leaves types out", () => {
    const files = [
      lib("effects/define.ts", "export function defineEffect() {}\n"),
      lib("effects/index.ts", 'export { defineEffect } from "./define";\nexport type { Props } from "./define";\n'),
    ];
    expect(libModules(files, ["defineEffect", "Props"])).toEqual({ "@/lib/effects": ["defineEffect"] });
  });

  it("is undefined for a component with no lib file, which keeps the component alias", () => {
    expect(libModules([{ target: "pill.tsx", type: "registry:ui", content: "export const Pill = 1;\n" }], ["Pill"])).toBeUndefined();
  });

  it("is written to the index for a lib item only", () => {
    const root = system();
    const dir = join(root, "components", "utils");
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "registry-item.json"),
      JSON.stringify({ name: "utils", title: "cn", description: "Helpers", files: [{ path: "utils.ts", target: "utils.ts", type: "registry:lib" }], meta: { owner: "@ds", maturity: { "base-ui": "stable" }, exports: ["cn"] } }),
    );
    writeFileSync(join(dir, "utils.ts"), "export function cn() {}\n");
    const { index } = buildRegistry(root);
    expect(index.items.find((i) => i.name === "utils")!.modules).toEqual({ "@/lib/utils": ["cn"] });
    expect(index.items.find((i) => i.name === "pill")!.modules).toBeUndefined();
  });
});
