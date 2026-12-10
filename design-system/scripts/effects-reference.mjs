// Writes design-system/effects/std/REFERENCE.md and REFERENCE.ko.md from the standard chunks' docs.
// Run after changing a chunk: node design-system/scripts/effects-reference.mjs
import { register } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

// The chunk sources use extensionless imports, as bundlers expect; let Node's type stripping find them.
register(
  "data:text/javascript," +
    encodeURIComponent(`export async function resolve(spec, ctx, next) {
  try { return await next(spec, ctx); }
  catch (e) { if (spec.startsWith(".") && !spec.endsWith(".ts") && !spec.endsWith(".js")) return next(spec + ".ts", ctx); throw e; }
}`),
);

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const { renderReference } = await import(pathToFileURL(at("../components/effects/std/reference.ts")).href);
writeFileSync(at("../effects/std/REFERENCE.md"), renderReference("en"));
writeFileSync(at("../effects/std/REFERENCE.ko.md"), renderReference("ko"));
console.log("Wrote design-system/effects/std/REFERENCE.md and REFERENCE.ko.md");
