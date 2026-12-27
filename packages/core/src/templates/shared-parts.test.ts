import { cpSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { REPO_TEMPLATES, removeTemp, system, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { selectSections } from "./sections.js";
import { buildRegistry, type RegistryItem } from "../registry/build.js";
import { installComponents, readRegistryIndex, readRegistryItem } from "../registry/install.js";
import { readLock } from "../registry/lock.js";
import { readTemplateSources, templateTargets, rewriteTemplateImports } from "./source.js";

afterEach(removeTemp);

const repo = join(REPO_TEMPLATES, "..");
const sources = readTemplateSources(repo);

it.each(sources.map(({ src }) => src.name))("%s installs its own folder and shared parts, never another template", (name) => {
  const { dir, src } = sources.find((s) => s.src.name === name)!;
  const foreign = src.files.map((f) => f.target).filter((t) => !t.startsWith(`${name}/`) && !t.startsWith(`${name}.`) && !t.startsWith("shared/parts/"));
  expect(foreign).toEqual([]);
  const targets = templateTargets(sources);
  const files = src.files.map((f) => f.path);
  const templates = src.files.flatMap((f) => rewriteTemplateImports(readFileSync(join(dir, f.path), "utf8"), { template: name, path: f.path, target: f.target, files }, targets).templates);
  expect(templates).toEqual([]);
});

it("adds form-wizard alone without the folders of the templates it shares parts with", { timeout: 30_000 }, () => {
  const { src } = sources.find((s) => s.src.name === "form-wizard")!;
  // The real page and shared parts, over the real components' own metadata and files.
  const root = system({ templates: false, components: [] });
  cpSync(join(repo, "components"), join(root, "components"), { recursive: true });
  cpSync(join(repo, "effects/THIRD-PARTY-NOTICES.md"), join(root, "effects/THIRD-PARTY-NOTICES.md"));
  for (const folder of ["form-wizard", "shared"]) cpSync(join(REPO_TEMPLATES, folder), join(root, "templates", folder), { recursive: true });
  buildRegistry(root);
  const project = temp("pottery-wizard-");
  write(join(project, "package.json"), "{}");
  const config = resolveConfig(project, { system: { source: root } });
  const installed = installComponents(config, ["form-wizard"]).installed;
  expect(installed.filter((i) => i.kind === "template").map((i) => i.name)).toEqual(["form-wizard"]);
  const files = Object.keys(readLock(project)!.components["form-wizard"].files);
  expect(files).toHaveLength(src.files.length);
  expect([...new Set(files.map((f) => f.split("/")[2].split(".")[0]))].sort()).toEqual(["form-wizard", "shared"]);
  for (const other of ["form-page", "settings-page", "list-page"]) expect(existsSync(join(project, "src/pages", other))).toBe(false);
});

it("installs only a section's module closure, adds siblings incrementally and preserves the full page", { timeout: 30000 }, () => {
  const root = temp("pottery-sections-");
  const config = resolveConfig(root, { system: { source: repo } });
  const names = ["landing-event"];
  expect(() => installComponents(config, names, { part: "../page" })).toThrow();
  expect(readLock(root)).toBeUndefined();
  const day = installComponents(config, names, { part: "DayPlan" });
  expect(day.installed[0].files).toEqual(["src/pages/landing-event/parts/DayPlan.tsx", "src/pages/landing-event/parts/types.ts", "src/pages/shared/parts/landing.ts"]);
  expect(day.installed.map(i => i.name)).not.toContain("effects");
  expect(day.dependencies.join(" ")).not.toContain("fontsource");
  const path = join(root, day.installed[0].files[0]);
  const original = readFileSync(path, "utf8");
  write(path, original + "\n// product edit");
  installComponents(config, names, { part: "EventDetails" });
  expect(existsSync(join(root, "src/pages/landing-event/parts/EventDetails.tsx"))).toBe(true);
  expect(readFileSync(path, "utf8")).toContain("product edit");
  expect(readLock(root)!.components["landing-event"].preview).toBeUndefined();
  expect(installComponents(config, names, { part: "DayPlan" }).skipped.some(f => f.file.endsWith("DayPlan.tsx"))).toBe(true);
  write(path, original);
  installComponents(config, names);
  const full = readLock(root)!.components["landing-event"];
  expect(full.preview?.page).toBe("src/pages/landing-event.tsx");
  installComponents(config, names, { part: "DayPlan,EventDetails" });
  expect(readLock(root)!.components["landing-event"]).toEqual(full);
});

it("can isolate every advertised section without a page or story", { timeout: 30000 }, () => {
  const registry = join(repo, "registry");
  const index = readRegistryIndex(registry);
  const items = new Map<string, RegistryItem>();
  const load = (name: string) => {
    if (!items.has(name)) items.set(name, readRegistryItem(registry, index.version, "base-ui", name));
    return items.get(name)!;
  };
  expect(index.templates?.length).toBe(sources.length);
  for (const t of index.templates!) for (const name of Object.keys(t.template.parts)) {
    const { files, registryDependencies } = selectSections(load(t.name), name, load);
    expect(registryDependencies).not.toContain("page-shell");
    expect(files.some(f => f.target.endsWith("/content.ts"))).toBe(false);
    expect(files.some(f => f.target.endsWith("/" + name + ".tsx"))).toBe(true);
    expect(files.every(f => f.type === "registry:component")).toBe(true);
  }
});

it("marks a section using hooks as a client entry when installed directly", () => {
  const root = temp("pottery-rsc-");
  const config = resolveConfig(root, { system: { source: repo }, rsc: true });
  const [file] = installComponents(config, ["dashboard-overview"], { part: "KpiStrip" }).installed[0].files;
  expect(readFileSync(join(root, file), "utf8")).toContain('"use client";');
});
