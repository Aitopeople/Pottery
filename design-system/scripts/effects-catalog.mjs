// Writes skills/pottery-immersive/references/catalog.md and catalog.ko.md from the effects' `defineEffect`
// and the effects' and recipes' registry-item.json (design-system/test/effects-catalog.ts renders them).
// Run after changing an effect's or a recipe's schema: node design-system/scripts/effects-catalog.mjs
//
// It runs the test that checks the files, told to write them. Effect files import `@/lib/effects`, the path a
// product sees, and the runtime behind it is TypeScript and TSX that Node cannot load by stripping types;
// the design system's Vitest project already resolves both, so the catalog is rendered there.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../..", import.meta.url));
const vitest = join(dirname(createRequire(join(repo, "package.json")).resolve("vitest/package.json")), "vitest.mjs");
const run = spawnSync(process.execPath, [vitest, "run", "--project", "design-system", "design-system/test/effects-catalog.test.ts"], {
  cwd: repo,
  env: { ...process.env, POTTERY_WRITE_CATALOG: "1" },
  stdio: "inherit",
});
if (run.status !== 0) process.exit(run.status ?? 1);
console.log("Wrote skills/pottery-immersive/references/catalog.md and catalog.ko.md");
