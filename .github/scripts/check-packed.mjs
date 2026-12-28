// Inspect the same tarballs used for the offline install and publication. Never extract into the checkout.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const dest = process.argv[2];
if (!dest) throw new Error("Usage: pnpm exec node .github/scripts/check-packed.mjs <pack dir>");
const version = JSON.parse(readFileSync("design-system/package.json", "utf8")).version;
const required = {
  core: ["dist/index.js", "dist/index.d.ts"],
  cli: ["dist/index.js", "dist/config.js", "dist/config.d.ts"],
  dashboard: ["dist/server/index.js", "dist/server/index.d.ts", "dist/app/index.html", "runtime/zoom/manifest.json", "runtime/zoom/worker.js"],
  "design-system": ["dist/tokens.css", "drift-rules.js", "registry/index.json", "tokens/seeds.json", "copy.json"],
};

for (const name of readdirSync("packages/dashboard/runtime")) {
  if (name.endsWith(".js")) required.dashboard.push("runtime/" + name);
}
for (const file of readdirSync("packages/dashboard/dist/app/assets")) {
  required.dashboard.push("dist/app/assets/" + file);
}
for (const file of JSON.parse(readFileSync("design-system/package.json", "utf8")).files) {
  if (file.endsWith(".md") && !file.includes("*")) required["design-system"].push(file);
}
const skills = readdirSync("skills", { withFileTypes: true }).filter(d => d.isDirectory() && /^pottery(?:-|$)/.test(d.name));
assert.ok(skills.length);
for (const { name } of skills) {
  required.cli.push(`skills/${name}/SKILL.md`);
  const dir = join("skills", name);
  for (const file of readdirSync(dir, { recursive: true })) {
    if (/^(?:references|scripts)[\\/].*\.(?:md|mjs)$/.test(file)) {
      required.cli.push(`skills/${name}/${file.replaceAll("\\", "/")}`);
    }
  }
}
for (const id of Object.keys(required)) {
  const tarball = resolve(dest, `ptry-${id}-${version}.tgz`);
  const tar = (...args) => execFileSync("tar", args, { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
  const files = new Set(tar("-tzf", tarball).trim().split(/\r?\n/));
  const json = file => JSON.parse(tar("-xOzf", tarball, `package/${file}`));
  const manifest = json("package.json");
  assert.equal(manifest.name, "@ptry/" + id);
  assert.equal(manifest.version, version);
  for (const [name, value] of Object.entries(manifest.dependencies ?? {})) {
    if (name.startsWith("@ptry/")) assert.equal(value, version, `${id} → ${name}`);
    assert.doesNotMatch(value, /^(workspace:|file:|link:)/, name);
  }
  if (id === "design-system") {
    const index = json("registry/index.json");
    assert.equal(index.version, version);
    assert.deepEqual(index, JSON.parse(readFileSync("design-system/registry/index.json", "utf8")), "Stale registry index");
    for (const group of ["items", "effects", "recipes"]) {
      assert.ok(index[group]?.length, group);
      for (const entry of index[group]) {
        for (const impl of Object.keys(entry.implementations)) {
          required[id].push(`registry/v${version}/${impl}/${entry.name}.json`);
        }
        if (group !== "items") {
          const stem = group === "effects" ? "effect" : "recipe";
          required[id].push(`${group}/${entry.name}/${stem}.md`, `${group}/${entry.name}/${stem}.ko.md`);
        } else {
          const specs = join("design-system/components", entry.name);
          for (const file of readdirSync(specs)) if (file === "spec.md") {
            required[id].push(`components/${entry.name}/${file}`);
          }
        }
      }
    }
  }
  for (const file of required[id]) assert.ok(files.has("package/" + file), `${id}: missing ${file}`);
  for (const file of files) {
    assert.doesNotMatch(file, /^package\/(?:skills\/.*\.ko|components\/[^/]+\/spec\.ko)\.md$/, file);
    assert.match(file, /^package\//);
    if (file.startsWith("package/registry/v")) {
      assert.ok(file.startsWith(`package/registry/v${version}/`), `Old registry: ${file}`);
    }
    assert.doesNotMatch(file, /(?:^|\/)(?:\.git|\.pottery|node_modules|\.\.|\.env(?:\..*)?)(?:\/|$)|\.test\.[jt]sx?$|\.tsbuildinfo$|^package\/skills\/evals\//, file);
  }
  console.log(`${manifest.name}@${manifest.version}  ${files.size} files`);
}
