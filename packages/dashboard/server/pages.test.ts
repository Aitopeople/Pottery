import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { resolveConfig } from "@ptry/core";
import { afterEach, expect, it } from "vitest";
import { dashboardPreviews, listPages } from "./preview.js";

const system = resolve(import.meta.dirname, "../../../design-system");
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function project() {
  const root = mkdtempSync(join(tmpdir(), "pottery-pages-"));
  roots.push(root);
  const config = resolveConfig(root, { system: { source: system }, preview: { pages: ["src/views/**/*.tsx"] } });
  const write = (file: string, content: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content);
  };
  return { root, config, write };
}

it("discovers independent project pages without treating parts or stories as routes", () => {
  const { config, write } = project();
  const source = "export function Orders() { return <main/> }";
  for (const file of ["views/Orders", "views/parts/Row", "other/Order", "views/Orders.test"]) write("src/" + file + ".tsx", source);
  write("src/views/Orders.stories.tsx", "export default { title: 'Orders' }; export const Default = {};");
  expect(listPages(config).map(p => p.id)).toEqual(["page:src/views/Orders.tsx::Orders"]);
  expect(dashboardPreviews(config).map(p => p.file).sort()).toEqual(["src/views/Orders.stories.tsx", "src/views/Orders.tsx"]);
});
