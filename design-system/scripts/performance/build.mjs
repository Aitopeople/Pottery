// Run in throwaway offline installations. Each entry gets only its imported source files,
// so Tailwind cannot count a chart used by an unrelated example in the form's CSS.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { fixtures } from "./fixtures.mjs";

const read = path => readFileSync(path, "utf8");
const write = (file, value) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, value, { flag: "wx" });
};
const hash = v => createHash("sha256").update(v).digest("hex");

function sources(root, dest, entry) {
  const seen = new Set();
  function add(file, text) {
    const path = relative(root, file);
    if (seen.has(path)) return;
    if (isAbsolute(path) || path.startsWith("..")) throw Error("Unexpected fixture import " + path);
    seen.add(path);
    const code = text ?? read(file);
    write(join(dest, "src", path), code);
    for (const [, specifier] of code.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)["']((?:@\/|\.\.?\/)[^"']+)["']/g)) {
      if (specifier === "./global.css") continue;
      const path = specifier.startsWith("@/") ? resolve(root, specifier.slice(2)) : resolve(dirname(file), specifier);
      const dep = [".ts", ".tsx", ".js", "/index.ts", "/index.tsx", ""].map(ext => path + ext).find(existsSync);
      if (!dep) throw Error("Missing example source " + specifier);
      add(dep);
    }
  }
  add(join(root, "main.tsx"), entry);
}

export function sizes(dist, modules) {
  const manifest = JSON.parse(read(join(dist, ".vite/manifest.json")));
  const files = new Set();
  const visit = key => {
    const chunk = manifest[key];
    if (files.has(chunk.file)) return;
    files.add(chunk.file);
    for (const css of chunk.css || []) files.add(css);
    for (const dep of chunk.imports || []) visit(dep);
  };
  for (const key of Object.keys(manifest)) if (manifest[key].isEntry) visit(key);
  const size = ext => [...files].filter(name => name.endsWith(ext)).reduce((sum, name) =>
    sum + gzipSync(readFileSync(join(dist, name)), { level: 9 }).length, 0);
  const initial = [...files].flatMap(name => modules.get(name) ?? []);
  return {
    js: size(".js"), css: size(".css"), initial: [...files].sort(), other: [...modules.keys()].filter(f => !files.has(f)),
    charts: initial.some(id => /\/recharts\//.test(id)),
    editor: initial.some(id => /\/(?:@ptry|packages)\/dashboard\//.test(id)),
  };
}

async function main([project, tokenFile, tag, ...only]) {
  if (!project || !tokenFile || !/^[a-z0-9-]+$/.test(tag ?? "")) throw Error("Pass a demo folder, token CSS, fresh tag and optional fixture names");
  const app = resolve(project);
  const dir = join(app, ".pottery/cache", "bench-" + tag);
  if (existsSync(dir)) throw Error("Use a fresh tag");
  const require = createRequire(join(app, "package.json"));
  const { build } = await import(pathToFileURL(require.resolve("vite")));
  const tokens = read(resolve(tokenFile));
  const config = read(new URL("../../../examples/order-table/vite.config.ts", import.meta.url));
  const report = { node: process.version, vite: require("vite/package.json").version, lock: hash(read(join(app, "pnpm-lock.yaml"))), tokens: hash(tokens), fixtures: {} };
  const saved = process.cwd();
  try {
    for (const name of only.length ? only : Object.keys(fixtures)) {
      if (!Object.hasOwn(fixtures, name)) throw Error("Unknown fixture " + name);
      const root = join(dir, name);
      sources(join(app, "src"), root, fixtures[name]);
      write(join(root, "index.html"), '<!doctype html><html lang="ko"><meta charset="utf-8"><title>Pottery</title><body><div id="root"></div><script type="module" src="/src/main.tsx"></script>');
      write(join(root, "src/tokens.css"), tokens);
      write(join(root, "src/global.css"), '@import "tailwindcss" source(none);\n@import "./tokens.css";\n@source "./";\n@layer base { body { @apply bg-surface text-fg font-sans; word-break:keep-all } }');
      write(join(root, "vite.config.ts"), config);
      process.chdir(root);
      const modules = new Map();
      await build({ root, base: "./", logLevel: "error", build: { manifest: true, emptyOutDir: false },
        plugins: [{ name: "pottery-local-inventory", generateBundle(_, bundle) {
          for (const c of Object.values(bundle)) if (c.type === "chunk") modules.set(c.fileName, c.moduleIds.map(id => id.replaceAll("\\","/")));
        } }],
      });
      const info = sizes(join(root, "dist"), modules);
      report.fixtures[name] = { ...info, source: hash(fixtures[name]) };
      console.log(name, info.js, info.css, info.initial.length, info.other.length, info.charts, info.editor);
      if (info.editor || info.charts && ["form", "table", "board"].includes(name)) process.exitCode = 1;
    }
  } finally {
    process.chdir(saved);
  }
  write(join(dir, "report.json"), JSON.stringify(report, null, 2));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main(process.argv.slice(2));
