// Builds the fixtures from this checkout's own sources, without an installed product, in the layout
// measure.mjs reads. Build once before a change and once after, then compare the two folders.
// Every fixture shares one stylesheet scan, so compare its JavaScript here and use build.mjs for CSS size.
// Usage: node design-system/scripts/performance/source.mjs <fresh output folder> [fixture names]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sizes } from "./build.mjs";
import { fixtures } from "./fixtures.mjs";

const system = fileURLToPath(new URL("../..", import.meta.url));
const repo = join(system, "..");
const slash = path => path.replaceAll("\\", "/");
const hash = v => createHash("sha256").update(v).digest("hex");

async function main([output, ...only]) {
  if (!output || existsSync(output)) throw Error("Pass a fresh output folder");
  const dir = resolve(output);
  const load = (from, name) => import(pathToFileURL(createRequire(join(repo, from, "package.json")).resolve(name)));
  const { build } = await load("examples/order-table", "vite");
  const { default: tailwind } = await load("examples/order-table", "@tailwindcss/vite");
  const { designSystemModules } = await import(pathToFileURL(join(system, "test/modules.ts")));
  const report = {
    node: process.version, vite: createRequire(join(repo, "examples/order-table/package.json"))("vite/package.json").version,
    lock: hash(readFileSync(join(repo, "pnpm-lock.yaml"))), fixtures: {},
  };
  for (const name of only.length ? only : ["table", "board", "kanban"]) {
    if (!Object.hasOwn(fixtures, name)) throw Error("Unknown fixture " + name);
    const root = join(dir, name);
    mkdirSync(root, { recursive: true });
    writeFileSync(join(root, "index.html"), '<!doctype html><html lang="ko"><meta charset="utf-8"><title>Pottery</title><body><div id="root"></div><script type="module" src="./main.tsx"></script>');
    writeFileSync(join(root, "main.tsx"), fixtures[name]);
    writeFileSync(join(root, "global.css"), `@import "${slash(join(repo, "examples/order-table/node_modules/tailwindcss/index.css"))}" source(none);
@import "${slash(join(system, "dist/tokens.css"))}";
@source "${slash(join(system, "components"))}";
@source "${slash(join(system, "templates/kanban-board"))}";
@source "./main.tsx";
@layer base { body { @apply bg-surface text-fg font-sans; word-break:keep-all } }`);
    const modules = new Map();
    await build({
      root, base: "./", configFile: false, logLevel: "error", oxc: { jsx: { runtime: "automatic" } },
      build: { manifest: true },
      plugins: [designSystemModules(system), tailwind(), {
        name: "pottery-performance-source", enforce: "pre",
        // The fixture lives outside the design system: resolve its packages and templates from there.
        resolveId(id) {
          if (id.startsWith("@/pages/")) return this.resolve(slash(join(system, "templates", id.slice(8), "page")));
          if (/^(react|react-dom)(\/|$)/.test(id)) return this.resolve(id, join(system, "package.json"), { skipSelf: true });
        },
        generateBundle(_, bundle) {
          for (const c of Object.values(bundle)) if (c.type === "chunk") modules.set(c.fileName, c.moduleIds.map(slash));
        },
      }],
    });
    const info = sizes(join(root, "dist"), modules);
    report.fixtures[name] = { ...info, source: hash(fixtures[name]) };
    console.log(name, "js", info.js, "css", info.css);
  }
  writeFileSync(join(dir, "report.json"), JSON.stringify(report, null, 2));
}

await main(process.argv.slice(2));
