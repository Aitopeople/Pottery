// Runs before `pnpm pack` / `pnpm publish` of @pottery/design-system.
// - Rebuilds tokens (dist/tokens.css is gitignored) and the registry.
// - Writes drift-rules.js from drift-rules.ts: Node refuses to strip TypeScript types from files under
//   node_modules, so an installed design system must ship plain JavaScript for its Drift rules.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const systemDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(systemDir, "../packages/cli/dist/index.js");
for (const args of [["tokens", "build"], ["registry", "build"]]) {
  execFileSync(process.execPath, [cli, ...args, "--lang", "en"], { cwd: systemDir, stdio: "inherit" });
}

const source = readFileSync(join(systemDir, "drift-rules.ts"), "utf8");
const js = stripTypeScriptTypes(source, { mode: "strip" });
writeFileSync(join(systemDir, "drift-rules.js"), `// Generated from drift-rules.ts at pack time. Edit drift-rules.ts.\n${js}`);
console.log("  drift-rules.js");
