import { cpSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { REPO_TEMPLATES, removeTemp, system, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { buildRegistry } from "../registry/build.js";
import { installComponents } from "../registry/install.js";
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
