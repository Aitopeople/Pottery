import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildRegistry, type RegistryItem } from "./build.js";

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

  it("leaves reviews out when none is recorded", () => {
    const root = system();
    const { index } = buildRegistry(root);
    expect(index.items[0]).not.toHaveProperty("reviews");
    expect(builtItem(root).meta.pottery).not.toHaveProperty("reviews");
  });
});
