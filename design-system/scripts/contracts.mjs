// Compare actual registry files. A static schema cannot see every inherited prop.
// Generate a separate TypeScript consumer for the previous story source and exported values.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { extractPropsSchema } from "@ptry/core";

const json = p => JSON.parse(readFileSync(p, "utf8"));
const write = (p, value) => writeFileSync(p, value, { flag: "wx" });
const writeJson = (p, obj) => write(p, JSON.stringify(obj, null, 2) + "\n");

export function contracts(dir) {
  const ui = new Map();
  const files = readdirSync(dir).filter(p => p.endsWith(".json"));
  const versions = new Set();
  for (const file of files) {
    const { name, files, registryDependencies, meta: { pottery } } = json(join(dir, file));
    versions.add(pottery.version);
    const main = files.find(f => f.type === "registry:ui");
    if (!main || pottery.effect || pottery.recipe) continue;
    if (ui.has(name) || !/^[a-z0-9-]+$/.test(name) || main.target !== name + ".tsx") throw Error("Unexpected public UI path " + name);
    if (!Array.isArray(pottery.exports) || new Set(pottery.exports).size !== pottery.exports.length || !pottery.exports.length) {
      throw Error("Empty or duplicate exports on " + name);
    }
    const props = Object.create(null);
    for (const symbol of pottery.exports) {
      const fields = extractPropsSchema(main.content, symbol, { declarations: true });
      props[symbol] = Object.fromEntries(fields.filter(f => f.declaration).map(f => [f.name,
        { required: !!f.required, declaration: f.declaration, default: f.default, options: f.options }]));
    }
    const examples = files.filter(f => f.type === "registry:example" && f.target.endsWith(".tsx"));
    ui.set(name, { main, examples, props, registryDependencies, maturity: pottery.maturity });
  }
  if (versions.size !== 1 || !ui.size) throw Error("Expected a single version with a non-empty UI registry");
  return { ui, version: [...versions][0] };
}

export function delta(previous, candidate) {
  const result = { removed: [], required: [], changed: [], added: [] };
  for (const [name, old] of previous) {
    const next = candidate.get(name);
    if (!next) { result.removed.push(name); continue; }
    for (const [symbol, props] of Object.entries(old.props)) {
      const label = name + "." + symbol;
      const after = next.props[symbol];
      if (!after) { result.removed.push(label); continue; }
      for (const [key, before] of Object.entries(props)) {
        const current = after[key], path = label + "." + key;
        if (!current) { result.removed.push(path); continue; }
        if (!before.required && current.required) result.required.push(path);
        for (const property of ["default", "options", "declaration"]) {
          if (JSON.stringify(before[property]) !== JSON.stringify(current[property])) {
            result.changed.push({ path, property, from: before[property], to: current[property] });
          }
        }
      }
      for (const [key, current] of Object.entries(after)) {
        if (!Object.hasOwn(props, key)) result[current.required ? "required" : "added"].push(label + "." + key);
      }
    }
    for (const symbol of Object.keys(next.props)) if (!Object.hasOwn(old.props, symbol)) result.added.push(name + "." + symbol);
  }
  for (const name of candidate.keys()) if (!previous.has(name)) result.added.push(name);
  return result;
}

function main([before, after, demo, tag]) {
  if (!before || !after || !demo || !/^[a-z0-9-]+$/.test(tag ?? "")) throw Error("Expected old and new base-ui registry folders, demo and fresh tag");
  const prev = contracts(before), next = contracts(after);
  const dir = resolve(demo, ".pottery/cache", "contracts-" + tag);
  if (existsSync(dir)) throw Error("Use a new tag");
  mkdirSync(join(dir, "previous"), { recursive: true });
  mkdirSync(join(dir, "calls"));
  const assignments = [];
  const examples = [];
  for (const [name, { main, examples: stories }] of prev.ui) {
    write(join(dir, "previous", main.target), main.content);
    assignments.push(
      `declare const received${assignments.length}: typeof import("@/components/ui/${name}");`,
      `const compatible${assignments.length}: typeof import("./previous/${name}") = received${assignments.length};`,
    );
    // A relative import such as ./card now resolves to the installed module.
    write(join(dir, "calls", name + ".ts"), `export * from "@/components/ui/${name}";`);
    for (const story of stories) {
      if (story.target !== name + ".stories.tsx") throw Error("Unexpected story path " + story.target);
      write(join(dir, "calls", story.target), story.content);
      examples.push(story.target);
    }
  }
  write(join(dir, "compare.ts"), assignments.join("\n") + "\nexport {};\n");
  // Keep inherited dependency diagnostics separate from actual previous call sites.
  const shared = { extends: "../../../tsconfig.json", compilerOptions: { noEmit: true, skipLibCheck: true, strict: true } };
  writeJson(join(dir, "calls.json"), { ...shared, include: ["calls/**/*.tsx"] });
  writeJson(join(dir, "exports.json"), { ...shared, include: ["compare.ts"] });
  const diff = delta(prev.ui, next.ui);
  const summary = {
    from: prev.version, to: next.version, previous: prev.ui.size, current: next.ui.size,
    exports: [...prev.ui.values()].reduce((n, item) => n + Object.keys(item.props).length, 0),
    examples: examples.length,
    ...Object.fromEntries(Object.entries(diff).map(([k,v]) => [k, v.length])),
  };
  writeJson(join(dir, "report.json"), { summary, diff, examples });
  console.log(summary);
  if (diff.removed.length || diff.required.length || examples.length < prev.ui.size) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main(process.argv.slice(2));
