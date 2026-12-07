// Round-trip every design-system usage and story in a project through the inspect source helpers.
// Usage: node packages/core/scripts/inspect-roundtrip.mjs <project root>
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { extractPropsSchema, findFiles, findUiUsages, readJsxElement, readStoryArgs, setJsxProps, setStoryArgs } from "../dist/index.js";

const root = process.argv[2];
const files = findFiles(root, ["src/**/*.tsx"], ["**/node_modules/**"]).filter((f) => !f.startsWith("src/components/ui/") || f.endsWith(".stories.tsx"));
const moduleOf = (s) => (s.startsWith("@/components/ui/") ? s.slice(16).split("/")[0] : undefined);
const problems = [];
let usages = 0;
let stories = 0;
let literalRewrites = 0;
const schemaSeen = new Map();

for (const file of files) {
  const code = readFileSync(join(root, file), "utf8");
  for (const u of findUiUsages(code, moduleOf)) {
    usages++;
    const where = `${file}:${u.line}:${u.column} ${u.name}`;
    const info = readJsxElement(code, u.line, u.column);
    if (!info) {
      problems.push(`read failed: ${where}`);
      continue;
    }
    if (info.name !== u.name) problems.push(`name mismatch: ${where} → ${info.name}`);
    // Add then remove a prop: must give back the exact file.
    try {
      const added = setJsxProps(code, u.line, u.column, u.name, { "data-roundtrip": "x" });
      if (added === code || !added.includes('data-roundtrip="x"')) problems.push(`add had no effect: ${where}`);
      const again = readJsxElement(added, u.line, u.column);
      if (!again?.attributes.some((a) => a.name === "data-roundtrip" && a.value === "x")) problems.push(`added prop not read back: ${where}`);
      const removed = setJsxProps(added, u.line, u.column, u.name, { "data-roundtrip": null });
      if (removed !== code) problems.push(`add/remove not identity: ${where}`);
    } catch (e) {
      problems.push(`add/remove threw: ${where}: ${e.message}`);
    }
    // Rewrite each literal prop with a different value and back: must give back the file.
    for (const a of info.attributes.filter((x) => x.kind === "literal")) {
      const next = typeof a.value === "string" ? `${a.value}·` : typeof a.value === "number" ? a.value + 1 : typeof a.value === "boolean" ? !a.value : "x";
      try {
        const changed = setJsxProps(code, u.line, u.column, u.name, { [a.name]: next });
        const read = readJsxElement(changed, u.line, u.column)?.attributes.find((x) => x.name === a.name);
        if (read?.value !== next) problems.push(`rewrite not read back: ${where} ${a.name}=${JSON.stringify(next)} → ${JSON.stringify(read?.value)}`);
        const back = setJsxProps(changed, u.line, u.column, u.name, { [a.name]: a.value });
        const readBack = readJsxElement(back, u.line, u.column)?.attributes.find((x) => x.name === a.name);
        if (readBack?.value !== a.value) problems.push(`restore lost value: ${where} ${a.name}`);
        literalRewrites++;
      } catch (e) {
        problems.push(`rewrite threw: ${where} ${a.name}: ${e.message}`);
      }
    }
    // Computed props must be refused, never overwritten.
    for (const a of info.attributes.filter((x) => x.kind === "expression" && x.name !== "children")) {
      try {
        setJsxProps(code, u.line, u.column, u.name, { [a.name]: "x" });
        problems.push(`computed prop overwritten: ${where} ${a.name}`);
      } catch {}
    }
    // Schema for the component this usage points at.
    const key = `${u.module}:${u.name.split(".").pop()}`;
    if (!schemaSeen.has(key)) {
      try {
        const src = readFileSync(join(root, "src/components/ui", `${u.module}.tsx`), "utf8");
        schemaSeen.set(key, extractPropsSchema(src, u.name.split(".").pop()));
      } catch (e) {
        problems.push(`schema threw: ${key}: ${e.message}`);
        schemaSeen.set(key, []);
      }
    }
  }
  if (file.endsWith(".stories.tsx")) {
    for (const m of code.matchAll(/export\s+const\s+([A-Z]\w*)/g)) {
      stories++;
      const name = m[1];
      const args = readStoryArgs(code, name);
      if (!args) {
        problems.push(`story not found: ${file}::${name}`);
        continue;
      }
      try {
        const added = setStoryArgs(code, name, { roundtrip: "x" });
        if (!readStoryArgs(added, name)?.some((a) => a.name === "roundtrip" && a.value === "x")) problems.push(`story arg not read back: ${file}::${name}`);
        const removed = setStoryArgs(added, name, { roundtrip: null });
        // An args object created for the test is left empty, so compare the args read back instead.
        const after = JSON.stringify(readStoryArgs(removed, name));
        if (after !== JSON.stringify(args)) problems.push(`story add/remove changed args: ${file}::${name} ${after}`);
      } catch (e) {
        problems.push(`story threw: ${file}::${name}: ${e.message}`);
      }
    }
  }
}

const empty = [...schemaSeen].filter(([, s]) => s.length === 0).map(([k]) => k);
const withOptions = [...schemaSeen].filter(([, s]) => s.some((p) => p.type === "select")).length;
console.log(JSON.stringify({ files: files.length, usages, literalRewrites, stories, components: schemaSeen.size, withSelectProps: withOptions, emptySchema: empty.length, emptySample: empty.slice(0, 40), problems: problems.length, sample: problems.slice(0, 30) }, null, 1));
