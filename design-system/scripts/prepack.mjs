// Runs before `pnpm pack` / `pnpm publish` of @ptry/design-system.
// - Rebuilds tokens (dist/tokens.css is gitignored) and the registry.
// - Writes drift-rules.js from drift-rules.ts: Node refuses to strip TypeScript types from files under
//   node_modules, so an installed design system must ship plain JavaScript for its Drift rules.
import "./build.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const systemDir = join(dirname(fileURLToPath(import.meta.url)), "..");
// Only pack files referenced by this build. Older local versions and removed items can coexist.
const registry = join(systemDir, "registry");
const index = JSON.parse(readFileSync(join(registry, "index.json"), "utf8"));
const include = ["*", "!index.json", `!v${index.version}/`];
for (const impl of index.implementations) include.push(`!v${index.version}/${impl}/`);
for (const entry of [...index.items, ...index.templates, ...index.effects, ...index.recipes]) {
  for (const impl of Object.keys(entry.implementations)) {
    include.push(`!v${index.version}/${impl}/${entry.name}.json`);
  }
}
writeFileSync(join(registry, ".npmignore"), include.join("\n") + "\n");

const source = readFileSync(join(systemDir, "drift-rules.ts"), "utf8");
const js = stripTypeScriptTypes(source, { mode: "strip" });
writeFileSync(join(systemDir, "drift-rules.js"), `// Generated from drift-rules.ts at pack time. Edit drift-rules.ts.\n${js}`);
console.log("  drift-rules.js");
