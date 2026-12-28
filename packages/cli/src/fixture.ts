import { existsSync, lstatSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { installComponents, loadConfig, resolveConfig, toPosix } from "@ptry/core";

/** A reference run never edits the app, adopts a component or certifies a local customization.
 * Nest under the cache to resolve the app's dependencies without installing packages. */
export async function caseFixture(root: string, id: string) {
  if (!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(id)) throw Error("Invalid case ID");
  const source = await loadConfig(root);
  const name = id.split(".")[0];
  let cache = root;
  for (const part of [".pottery", "cache"]) {
    cache = join(cache, part);
    if (!existsSync(cache)) mkdirSync(cache);
    if (!lstatSync(cache).isDirectory()) throw Error("Expected a local cache directory");
  }
  const dir = mkdtempSync(join(cache, "fixture-"));
  const dispose = () => rmSync(dir, { recursive: true, force: true });
  try {
    const raw = { system: { source: source.systemDir }, components: {
      registry: source.components.registry, primitives: source.components.primitives,
    } };
    writeFileSync(join(dir, "package.json"), '{"private":true,"type":"module"}');
    writeFileSync(join(dir, "pottery.config.ts"), "export default " + JSON.stringify(raw));
    const config = resolveConfig(dir, raw);
    installComponents(config, [name], { examples: true });
    mkdirSync(join(dir, "src/styles"), { recursive: true });
    const tokens = toPosix(relative(join(dir, "src/styles"), join(source.systemDir, "dist/tokens.css")));
    writeFileSync(join(dir, "src/styles/global.css"), '@import "tailwindcss" source(none);\n@import ' + JSON.stringify(tokens) + ';\n@source "../";\n');
    writeFileSync(join(dir, "vite.config.mjs"), `
      import tailwind from "@tailwindcss/vite";
      import { fileURLToPath } from "node:url";
      export default { plugins: [tailwind()], resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } } };
    `);
    return { root: dir, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
