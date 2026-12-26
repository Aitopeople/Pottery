// Run reviewed paired samples against the same installed components. No model calls.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { namesFor, summarize } from "./report.mjs";
import { observePlan } from "./observe.mjs";

const hash = text => createHash("sha256").update(text).digest("hex");
const put = (path, source) => writeFileSync(path, source, { flag: "wx" });
const json = file => JSON.parse(readFileSync(file, "utf8"));
const launch = (cwd, file, args) => {
  const run = spawnSync(process.execPath, [file, ...args], { cwd, encoding: "utf8", windowsHide: true, timeout: 180_000 });
  if (run.error || run.signal) throw run.error ?? Error(run.signal);
  return run;
};

export function sampleInputs(dir, batch) {
  const stats = {};
  const contents = {};
  const sources = {};
  for (const name of namesFor(batch.plan)) {
    const row = stats[name] = json(join(dir, name + ".json"));
    if (row.model !== batch.model || row.error || row.tools?.length || [row.key, row.run, row.side].join("-") !== name) {
      throw Error("Ineligible generation " + name);
    }
    const code = readFileSync(join(dir, name + ".tsx"), "utf8");
    const id = hash(code);
    if (!code.trim() || row.source && id !== row.source) throw Error("Changed or empty source " + name);
    contents[name] = code;
    sources[name] = id;
  }
  return { stats, contents, sources };
}

async function main([app, results, tag]) {
  if (!app || !results || !/^[a-z][a-z0-9-]*$/.test(tag ?? "")) throw Error("Expected installed example, reviewed run directory and fresh label");
  const demo = resolve(app), dir = resolve(results);
  const batch = json(join(dir, "plan.json"));
  const { stats, contents, sources } = sampleInputs(dir, batch);
  const dest = resolve(demo, ".pottery/cache/pairs-" + tag);
  const driftFile = join(dir, "drift-" + tag + ".json");
  const typeFile = join(dir, "types-" + tag + ".log");
  const summary = join(dir, "summary-" + tag + ".json");
  if ([dest, driftFile, typeFile, summary, join(dir, tag + ".json")].some(p => existsSync(p))) throw Error("Choose a fresh label");
  const src = join(dest, "src");
  mkdirSync(join(src, "samples"), { recursive: true });
  for (const part of ["components/ui", "lib", "styles"]) cpSync(join(demo, "src", part), join(src, part), { recursive: true });
  for (const [name, text] of Object.entries(contents)) put(join(src, "samples", name + ".tsx"), text);
  const system = resolve(import.meta.dirname, "../../../design-system");
  const cli = resolve(import.meta.dirname, "../../../packages/cli/dist/index.js");
  put(join(dest, "package.json"), JSON.stringify({ name: "paired-run", type: "module", private: true }));
  put(join(dest, "pottery.config.ts"), "export default " + JSON.stringify({
    system: { source: system }, components: { dir: "src/components/ui", alias: "@/components/ui", primitives: "base-ui" },
    styles: { global: "src/styles/global.css" }, drift: { include: ["src/samples/**/*.{ts,tsx,css}"] },
  }));
  put(join(dest, "tsconfig.json"), JSON.stringify({
    compilerOptions: { target: "ES2023", module: "ESNext", moduleResolution: "Bundler", lib: ["ES2023", "DOM", "DOM.Iterable"],
      jsx: "react-jsx", strict: true, skipLibCheck: true, noEmit: true, types: ["vite/client"], paths: { "@/*": ["./src/*"] } },
    include: ["src"],
  }));
  cpSync(resolve(import.meta.dirname, "../../../examples/order-table/vite.config.ts"), join(dest, "vite.config.ts"));
  put(join(dest, "index.html"), '<!doctype html><html lang="ko"><meta charset="utf-8"><title>Pottery</title><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>');
  put(join(src, "index.css"), '@import "./styles/global.css";\n@source "./";\n');
  put(join(src, "main.tsx"), `import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
const pages = import.meta.glob<{ default: ComponentType }>("./samples/*.tsx");
const key = "./samples/" + location.search.slice(1) + ".tsx";
const { default: View } = await pages[key]();
createRoot(document.getElementById("root")!).render(<div className="min-w-0 p-md"><View /></div>);
`);
  const typecheck = launch(dest, join(demo, "node_modules/typescript/bin/tsc"), ["--noEmit", "-p", dest]);
  put(typeFile, typecheck.stdout + typecheck.stderr);
  const checked = launch(dest, cli, ["check", "--format", "json"]);
  put(driftFile, checked.stdout);
  const drift = json(driftFile);
  if (drift.summary.files !== batch.plan.length) throw Error("Incorrect Drift denominator");

  const { createServer } = await import(pathToFileURL(createRequire(join(demo, "package.json")).resolve("vite")).href);
  const server = await createServer({ root: dest, logLevel: "error", server: { host: "127.0.0.1", port: 0, open: false } });
  try {
    await server.listen();
    const base = "http://127.0.0.1:" + server.httpServer.address().port;
    await observePlan(dir, base, tag);
  } finally {
    await server.close();
  }
  const sides = summarize(batch, stats, json(join(dir, tag + ".json")), drift);
  const report = { sources, types: typecheck.status, drift: checked.status, sides };
  put(summary, JSON.stringify(report, null, 2));
  console.log("types", report.types, "drift", report.drift, "passed A/B", sides.A.passed, sides.B.passed);
  if (typecheck.status !== 0 || checked.status !== 0 || Object.values(sides).some(s => s.failures.length || s.cost.incomplete)) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main(process.argv.slice(2));
