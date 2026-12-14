import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { readTemplateSources, resolveConfig, type Lockfile } from "@ptry/core";
import { afterEach, expect, it } from "vitest";
import { dashboardPreviews, listPages, listStories } from "./preview.js";

const system = resolve(import.meta.dirname, "../../../design-system");
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function project() {
  const root = mkdtempSync(join(tmpdir(), "pottery-pages-"));
  roots.push(root);
  const config = resolveConfig(root, { system: { source: system }, preview: { pages: ["src/views/**/*.tsx"] } });
  const lock: Lockfile = { registry: { source: system, version: "1" }, components: {} };
  const write = (file: string, content: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content);
  };
  return { root, config, write, lock };
}

it("links every shipped template exactly once and keeps standalone project pages and their parts distinct", () => {
  const { config, write, lock, root } = project();
  const templates = readTemplateSources(system);
  expect(templates.length).toBeGreaterThanOrEqual(17);
  const expected = ["src/views/orders.tsx"];
  write(expected[0], "export default function Orders() { return null }");
  for (const { src, dir } of templates) {
    const files: Record<string, string> = {};
    for (const f of src.files) {
      const file = "src/views/" + f.target;
      files[file] = "hash";
      if (f.type === "registry:page") expected.push(file);
      if (file.endsWith(".tsx")) write(file, readFileSync(join(dir, f.path), "utf8"));
    }
    // No preview metadata, as in existing 0.5.5 projects.
    lock.components[src.name] = { version: "0.5.5", implementation: "base-ui", kind: "template", files };
  }
  const previews = dashboardPreviews(config, lock);
  const pages = previews.filter(s => s.id.startsWith("page:") || s.pageFile);
  expect(pages.map(p => p.pageFile ?? p.file).sort()).toEqual(expected.sort());
  expect(pages.find(s => s.pageFile === "src/views/status-page.tsx")?.name).toBe("NotFound");
  expect(pages.some(s => s.id === "page:src/views/billing-page.tsx::BillingPage")).toBe(true);
  expect(pages.some(s => s.id === "page:src/views/members-page.tsx::MembersPage")).toBe(true);
  expect(new Set(previews.map(p => p.id)).size).toBe(previews.length);
  expect(listStories(root).some(s => s.pageFile)).toBe(false);
  expect(listPages(config, lock).some(s => s.file.includes("/parts/"))).toBe(false);
});

it("honors recorded custom entry names, the configured page folder and missing examples", () => {
  const { config, write, lock } = project();
  const page = "src/views/start.tsx";
  const story = "src/views/start-here.stories.tsx";
  const part = "src/views/Detail.tsx";
  write(page, "export function Start(props: { id: string }) { return null }");
  write(part, "export function Detail() { return null }");
  write("src/pages/extra.tsx", "export function Extra() { return null }");
  lock.components.custom = { version: "1", implementation: "base-ui", kind: "template",
    files: { [page]: "hash", [story]: "hash", [part]: "hash" }, preview: { page, story } };
  expect(dashboardPreviews(config, lock)).toEqual([]);
  write(story, "export const Empty = {}; export const Default = {};");
  const previews = dashboardPreviews(config, lock);
  expect(previews.filter(s => s.pageFile)).toEqual([expect.objectContaining({ pageFile: page, name: "Default" })]);
});
