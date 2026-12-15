import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { removeTemp, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { installComponents, planInstall } from "./install.js";
import { readLock } from "./lock.js";
import { copyComponent } from "./copy.js";

afterEach(removeTemp);

const util = "src/lib/utils.ts";
const button = "src/components/ui/button.tsx";
const page = "src/pages/panel.tsx";
const story = "src/components/ui/other.stories.tsx";

function fixture() {
  const root = temp("pottery-dependency-");
  const config = resolveConfig(root, { system: { source: temp("pottery-registry-") }, components: { alias: "~/ui" } });
  const dir = config.components.registry;
  const path = (file: string) => join(root, file);
  const read = (file: string) => readFileSync(path(file), "utf8");
  const entries = () => readLock(root)?.components;
  function publish(version: number) {
    const names = ["utils", "button", "plain", "other"];
    const entry = (name: string) => ({ name, implementations: { "base-ui": "beta" } });
    write(join(dir, "index.json"), JSON.stringify({ version: String(version), items: names.map(entry), templates: [{ ...entry("panel"), kind: "template" }] }));
    const item = (name: string, registryDependencies: string[], ...files: object[]) => write(join(dir, "v" + version, "base-ui", name + ".json"), JSON.stringify({
      name, files, type: name === "panel" ? "registry:block" : name === "utils" ? "registry:lib" : "registry:ui",
      dependencies: [], registryDependencies, meta: { pottery: { maturity: "beta" } },
    }));
    const ui = (name: string, content: string) => ({ target: name + ".tsx", type: "registry:ui", content });
    const newer = version === 2;
    item("utils", [], { type: "registry:lib", target: "utils.ts", content: "export const cn = () => 1;" + (newer ? "export function openMenu() {}" : "") });
    item("button", ["utils"], ui("button", newer
      ? 'import { openMenu as show } from "@/lib/utils"; export const Button = show; export const ButtonGroup = show;'
      : 'import { cn } from "@/lib/utils"; export const Button = cn;'));
    item("plain", ["utils"], ui("plain", 'import { cn } from "@/lib/utils"; export const code = cn() + ' + version));
    item("other", ["button"], ui("other", "export const Other = " + version), {
      type: "registry:example", target: "other.stories.tsx",
      content: newer ? 'export { ButtonGroup as Demo } from "./button";' : 'export { Button as Demo } from "./button";',
    });
    item("panel", ["button"], { type: "registry:page", target: "panel.tsx", content: newer
      ? 'import { ButtonGroup } from "@/components/ui/button"; export default ButtonGroup;'
      : 'import { Button } from "@/components/ui/button"; export default Button;' });
  }
  publish(1);
  return { config, path, read, publish, entries };
}

const names = ["panel", "other", "button", "utils", "plain"];
it.each([names, [...names].reverse()].map(roots => ({ roots })))("holds only incompatible imports, including downstream users, for $roots", ({ roots }) => {
  const { config, read, path, publish, entries } = fixture();
  installComponents(config, names);
  const prior = entries()!;
  write(path(util), read(util) + "\n// my edit");
  const retained = [util, button, page, story].flatMap(file => [file, ".pottery/base/" + file]);
  const before = retained.map(read);
  publish(2);
  const plan = planInstall(config, roots);
  expect(plan.result.installed.map(i => i.name)).toEqual(["plain"]);
  expect(plan.items.find(i => i.name === "button")?.hold).toContain("openMenu");
  expect(plan.items.find(i => i.name === "panel")?.hold).toContain("ButtonGroup");
  expect(plan.items.find(i => i.name === "other")?.files.at(-1)).toMatchObject({ action: "keep", local: "companion" });
  expect(installComponents(config, roots)).toEqual(plan.result);
  expect(entries()).toEqual({ ...prior, plain: expect.objectContaining({ version: "2" }) });
  expect(retained.map(read)).toEqual(before);
  write(path(util), read(".pottery/base/" + util));
  expect(installComponents(config, names).skipped).toEqual([]);
  expect(Object.values(entries()!).every(e => e.version === "2")).toBe(true);
});

it("omits new callers and leaves a project-owned helper untracked, then accepts a compatible local export", () => {
  const { config, read, path, publish, entries } = fixture();
  publish(2);
  write(path(util), "export const cn = () => 5");
  const plan = planInstall(config, ["panel"]);
  expect(plan.items[0].files[0]).toMatchObject({ action: "omit", local: "companion" });
  expect(installComponents(config, ["panel"])).toEqual(plan.result);
  for (const file of [page, button, ".pottery/base/" + button, ".pottery/base/" + util]) expect(existsSync(path(file))).toBe(false);
  expect(entries()).toEqual({});
  write(path(util), "const show = () => {}; export { show as openMenu };");
  expect(installComponents(config, ["panel"]).installed.map(i => i.name)).toEqual(["panel", "button"]);
  expect(entries()?.utils).toBeUndefined();
  expect(read(page)).toContain('from "~/ui/button"');
});

it("never copies a new consumer of a missing local export via --as", () => {
  const { config, path, publish } = fixture();
  publish(2);
  write(path(util), "export const cn = () => 5");
  expect(() => copyComponent(config, "button", "mine")).toThrow("openMenu");
  expect(existsSync(path("src/components/ui/mine.tsx"))).toBe(false);
  expect(existsSync(path("pottery.lock"))).toBe(false);
});
