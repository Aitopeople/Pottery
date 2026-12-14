import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { removeTemp, system, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { buildRegistry } from "./build.js";
import { dependencyRoles, installComponents, planInstall, readRegistryItem } from "./install.js";
import { componentStatus, readLock } from "./lock.js";

afterEach(removeTemp);

function fixture(implementation = 'import { Table } from "@/components/ui/table";') {
  const source = system({ components: ["page-shell", "utils", "table", "empty", "toast"] });
  const dir = join(source, "components/page-shell");
  const file = join(dir, "registry-item.json");
  const shell = JSON.parse(readFileSync(file, "utf8"));
  shell.registryDependencies = ["table", "empty"];
  shell.dependencies = ["@scope/stories@^1.0.0", "both", "conservative"];
  shell.files.push({ type: "registry:example", path: "page-shell.stories.tsx", target: "page-shell.stories.tsx" });
  write(file, JSON.stringify(shell));
  write(join(dir, "page-shell.tsx"), implementation + '\nimport "both";\nexport function PageShell() { return null; }');
  write(join(dir, "page-shell.stories.tsx"), 'import "@/components/ui/table"; import("@/components/ui/empty"); import "both"; import "@scope/stories/setup";');
  const template = join(source, "templates/record-list");
  const meta = JSON.parse(readFileSync(join(template, "registry-item.json"), "utf8"));
  meta.registryDependencies.push("toast");
  write(join(template, "registry-item.json"), JSON.stringify(meta));
  write(join(template, "page.stories.tsx"), 'import { ToastProvider } from "@/components/ui/toast"; import Page from "./page";');
  buildRegistry(source);
  return resolveConfig(temp("pottery-product-"), { system: { source } });
}

it("classifies registry and package imports per implementation and keeps unknown declarations", () => {
  const config = fixture();
  const shell = readRegistryItem(config.components.registry, "1.0.0", "base-ui", "page-shell");
  expect(dependencyRoles(shell)).toEqual({
    registry: { implementation: [], shared: ["table"], examples: ["empty"] },
    packages: { implementation: ["conservative"], examples: ["@scope/stories@^1.0.0"], shared: ["both"] },
  });
  delete shell.meta.pottery.dependencyRoles;
  expect(dependencyRoles(shell).registry.implementation).toEqual(["table", "empty"]);
  const minimal = planInstall(config, ["page-shell"], { minimal: true });
  expect(minimal.items.map(item => item.name)).toEqual(["page-shell", "table", "utils"]);
  expect(minimal.result.dependencies.sort()).toEqual(["both", "conservative"]);
  expect(minimal.items[0].files[1].action).toBe("omit");
  expect(existsSync(join(config.root, "pottery.lock"))).toBe(false);
  expect(() => planInstall(config, ["page-shell"], { minimal: true, examples: true })).toThrow("--minimal");
});

it("keeps imports needed by a second root, by a transitive path, or by a computed import", () => {
  const transitive = fixture('import { cn } from "@/lib/utils";');
  const minimal = planInstall(transitive, ["page-shell"], { minimal: true });
  expect(minimal.items.map(item => item.name)).toEqual(["page-shell", "utils"]);
  const roots = planInstall(transitive, ["page-shell", "empty"], { minimal: true });
  expect(roots.items.map(item => item.name)).toContain("empty");
  const uncertain = fixture('const load = (name: string) => import(name);');
  expect(planInstall(uncertain, ["page-shell"], { minimal: true }).items.map(item => item.name)).toContain("empty");
});

it("adds omitted examples without replacing local edits or losing files on a later minimal install", () => {
  const config = fixture();
  const ui = "src/components/ui/page-shell.tsx";
  const story = "src/components/ui/page-shell.stories.tsx";
  const path = (rel: string) => join(config.root, rel);
  const lock = () => readLock(config.root)!.components["page-shell"];
  installComponents(config, ["page-shell"], { minimal: true });
  const original = lock();
  expect(original.examples).toBe("omitted");
  expect(existsSync(path(story))).toBe(false);
  write(path(ui), "// my implementation");
  installComponents(config, ["page-shell"], { examples: true });
  expect(lock().examples).toBeUndefined();
  expect(lock().files[ui]).toBe(original.files[ui]);
  expect(readFileSync(path(ui), "utf8")).toBe("// my implementation");
  expect(existsSync(path(story))).toBe(true);
  expect(readLock(config.root)!.components.empty).toBeDefined();
  expect(componentStatus(config.root, readLock(config.root)!).find(c => c.name === "page-shell")?.modified).toEqual([ui]);
  const restored = lock();
  write(path(story), "// custom example");
  write(path(ui), readFileSync(path(".pottery/base/" + ui), "utf8"));
  installComponents(config, ["page-shell"], { minimal: true });
  expect(readFileSync(path(story), "utf8")).toBe("// custom example");
  expect(lock()).toEqual(restored);
});

it("keeps page preview independent from a story-only ToastProvider", () => {
  const config = fixture();
  installComponents(config, ["record-list"], { minimal: true });
  let lock = readLock(config.root)!;
  expect(lock.components.toast).toBeUndefined();
  expect(lock.components["record-list"].preview).toEqual({ page: "src/pages/record-list.tsx", toast: false });
  installComponents(config, ["record-list"]);
  lock = readLock(config.root)!;
  expect(lock.components.toast).toBeDefined();
  expect(lock.components["record-list"].preview).toMatchObject({ story: "src/pages/record-list.stories.tsx", toast: false });
});

it("shares a template part without importing another page or rewriting its provenance on reinstall", () => {
  const source = system();
  const dir = join(source, "templates/metric-overview");
  const file = join(dir, "registry-item.json");
  const meta = JSON.parse(readFileSync(file, "utf8"));
  const target = "record-list/parts/ListToolbar.tsx";
  meta.files.push({ type: "registry:component", path: "../" + target, target });
  write(file, JSON.stringify(meta));
  write(join(dir, "page.tsx"), 'import { ListToolbar } from "../record-list/parts/ListToolbar"; export default function P() { return <ListToolbar />; }');
  buildRegistry(source);
  const config = resolveConfig(temp("pottery-templates-"), { system: { source } });
  const names = ["metric-overview", "record-list"];
  expect(planInstall(config, [names[0]], { minimal: true }).items.map(i => i.name)).not.toContain(names[1]);
  installComponents(config, names);
  const again = planInstall(config, names);
  expect(again.items.flatMap(i => i.files).every(f => f.action === "keep")).toBe(true);
});
