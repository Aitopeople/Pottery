// Run at the repository root after pnpm build, on both CI and release.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

execFileSync("git", ["diff", "--exit-code", "--", "design-system/tokens"], { stdio: "inherit" });
const tracked = execFileSync("git", [
  "ls-files", "--", "design-system/registry", "skills/evals/results",
  ":(exclude)skills/evals/results/README.md", ":(exclude)skills/evals/results/ledger.md",
], { encoding: "utf8" });
assert.equal(tracked, "", "Generated registry and detailed eval files must stay untracked");

const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const { version } = json("design-system/package.json");
const index = json("design-system/registry/index.json");
assert.equal(index.version, version);
for (const group of ["items", "templates", "effects", "recipes"]) {
  assert.ok(index[group]?.length, `Missing registry group: ${group}`);
  for (const entry of index[group]) {
    for (const impl of Object.keys(entry.implementations)) {
      const file = `design-system/registry/v${version}/${impl}/${entry.name}.json`;
      const item = json(file);
      assert.equal(item.name, entry.name, file);
      assert.equal(item.meta.pottery.version, version, file);
      assert.equal(item.meta.pottery.implementation, impl, file);
    }
  }
}
