import { createHash } from "node:crypto";
import { existsSync, globSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import type { ResolvedConfig } from "../config.js";
import { walk, type Node } from "../registry/analysis.js";
import { readLock } from "../registry/lock.js";
import { projectAliases } from "./project-aliases.js";
import { readCopyProvenance, readProvenance, stripProvenance } from "../registry/provenance.js";
import { matchesAny, toPosix } from "../util.js";
import { componentAliases, sourceGraph } from "./affected.js";

export interface ReviewPart {
  file: string;
  names: string[];
  origin?: string;
  consumers: string[];
  pages: string[];
  examples: string[];
  duplicates: string[];
  orphan: boolean;
  managed: boolean;
  revision: string;
  archive?: string;
  merge: { target: string; id: string }[];
}

export interface ComponentReport {
  parts: ReviewPart[];
  uncertain: string[];
  scanned: number;
}

const digest = (...values: string[]) => createHash("sha256").update(JSON.stringify(values)).digest("hex");
const example = (file: string) => /(?:^|\/)(?:__tests__|__stories__|stories|tests)\/|\.(?:story|stories|test|spec)\./i.test(file);
const entry = (file: string) => /^(?:index|main|app|route|layout|page|error|loading|default|template|not-found)\.[jt]sx?$/i.test(basename(file));
const ignored = new Set(["node_modules", "dist", "build", "coverage", "out", "vendor", "storybook-static"]);
const componentName = (name: string | undefined) => !!name && /^[A-Z]/.test(name);

/** Local exports with JSX. Only a single standalone function can be redirected automatically. */
function describe(program: Node, source: string, file: string) {
  let jsx = false;
  walk(program, n => { if (n.type === "JSXElement" || n.type === "JSXFragment") jsx = true; });
  if (!jsx) return;
  const body = (program.body as Node[]).filter(n => n.type !== "ImportDeclaration");
  const names = new Set<string>();
  for (const node of body) {
    if (node.type === "ExportDefaultDeclaration") names.add(node.declaration.id?.name ?? basename(file).split(".")[0]);
    if (node.type !== "ExportNamedDeclaration" || node.source || node.exportKind === "type") continue;
    const d = node.declaration;
    if (d?.type === "FunctionDeclaration" || d?.type === "ClassDeclaration") names.add(d.id.name);
    for (const v of d?.declarations ?? []) if (componentName(v.id.name)) names.add(v.id.name);
    for (const spec of node.specifiers) if (componentName(spec.exported?.name)) names.add(spec.exported.name);
  }
  if (!names.size) return;
  const decl = body.length === 1 && body[0].declaration;
  const single = decl?.type === "FunctionDeclaration" ? decl.id
    : decl?.type === "VariableDeclaration" && decl.kind === "const" && decl.declarations.length === 1 &&
      decl.declarations[0].init?.type === "ArrowFunctionExpression" ? decl.declarations[0].id : undefined;
  const defaultExport = body[0]?.type === "ExportDefaultDeclaration";
  const simple = single?.type === "Identifier" && componentName(single.name)
    && !program.directives?.length && !/\b(?:import\.meta|__dirname|__filename)\b/.test(source);
  // Preserve strings, JSX whitespace and every import. Never infer equivalence from a similar name.
  const normalized = simple ? source.slice(0, single.start) + "$Component" + source.slice(single.end) : source;
  const bodyText = stripProvenance(normalized);
  const shape = readCopyProvenance(bodyText) ? bodyText.slice(bodyText.indexOf("\n") + 1) : bodyText;
  return { names: [...names], simple, defaultExport, signature: digest(shape.replace(/\r\n/g, "\n").trim()) };
}

export interface ComponentEdit {
  id: string;
  file: string;
  before: string;
  /** Undefined moves an orphan to the archive. A string preserves a duplicate's import path. */
  after?: string;
  target?: string;
}

/** A fresh scan also plans writes. Only report is public, never post file content back as authority. */
export function reviewComponents(config: ResolvedConfig) {
  const { root, components, drift } = config;
  const installed = Object.values(readLock(root)?.components ?? {});
  const managed = new Set(installed.flatMap(c => Object.keys(c.files)));
  const sections = new Set(installed.filter(c => c.kind === "template").flatMap(c => Object.keys(c.files).filter(f => f !== c.preview?.page)));
  const files = globSync("**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}", {
    cwd: root, exclude: p => ignored.has(basename(p)) || basename(p).startsWith("."),
  }).map(toPosix).filter(f => !f.endsWith(".d.ts")).sort();
  const manifest = join(root, "package.json");
  const pkg = existsSync(manifest) ? JSON.parse(readFileSync(manifest, "utf8")) : {};
  const library = !!(pkg.exports || pkg.main || pkg.module || pkg.bin || pkg.types);
  const section = (file: string) => sections.has(file) || /(?:^|\/)_?(?:parts|components|sections)\//.test(file);
  const page = (file: string) => !section(file) && (matchesAny(file, config.preview.pages) || /^(?:src\/)?(?:pages|routes|app)\//.test(file));
  const barrels = new Set<string>();
  const project = projectAliases(root, componentAliases(components));
  const records = new Map<string, { source: string; names: string[]; signature: string; simple: boolean; defaultExport: boolean }>();
  const graph = sourceGraph(root, files, [], project.aliases, (file, source, program) => {
    if (program.body.length && program.body.every((n: Node) => n.type === "ExportAllDeclaration" ||
      (n.type === "ExportNamedDeclaration" && n.source))) barrels.add(file);
    if (!/\.[jt]sx?$/.test(file) || example(file) || page(file) || entry(file)) return;
    if (!matchesAny(file, drift.include) || matchesAny(file, drift.exclude)) return;
    const info = describe(program, source, file);
    if (info) records.set(file, { source, ...info });
  });
  const uncertain = [...new Set([...project.uncertain, ...graph.review.map(r => r.file)])].sort();
  const groups = new Map<string, string[]>();
  for (const [file, info] of records) {
    if (!groups.has(info.signature)) groups.set(info.signature, []);
    groups.get(info.signature)!.push(file);
  }
  const edits = new Map<string, ComponentEdit>();
  const parts: ReviewPart[] = [];
  const real = realpathSync(root);
  const owned = (file: string) => {
    const abs = resolve(root, file);
    const systemPath = toPosix(relative(config.systemDir, abs));
    return !graph.unbounded && !project.uncertain.size && !graph.possible.has(file.toLowerCase())
      && (file.startsWith("src/components/") || file.startsWith(components.dir + "/"))
      && !managed.has(file) && !readProvenance(records.get(file)!.source)
      && realpathSync(abs) === resolve(real, file) && lstatSync(abs).isFile()
      && (isAbsolute(systemPath) || systemPath.startsWith("../"));
  };
  for (const [file, info] of records) {
    const direct = [...(graph.parents.get(file) ?? [])].sort();
    const consumers = direct.filter(f => !example(f));
    const upstream = new Set(consumers);
    for (const parent of upstream) for (const next of graph.parents.get(parent) ?? []) if (!example(next)) upstream.add(next);
    const pages = [...upstream].filter(page).sort();
    const examples = direct.filter(example);
    // A chain of re-exports alone is not a product consumer. It still prevents archival.
    const tracked = managed.has(file) || !!readProvenance(info.source);
    const orphan = (!tracked || sections.has(file) || /\/parts\//.test(file)) &&
      ![...upstream].some(parent => parent !== file && (page(parent) || !barrels.has(parent)));
    const duplicates = groups.get(info.signature)!.filter(f => f !== file);
    const origin = readCopyProvenance(info.source)?.from ?? readProvenance(info.source)?.name;
    const revision = digest(file, info.source, JSON.stringify([direct, pages, duplicates, orphan, tracked]));
    const part: ReviewPart = { file, names: info.names, origin, managed: tracked,
      consumers, pages, examples, duplicates, orphan, revision, merge: [] };
    parts.push(part);
    if (!owned(file) || library || !info.simple || info.source.includes("\uFFFD")) continue;
    if (orphan && !direct.length) {
      const id = digest("archive", revision);
      edits.set(id, { id, file, before: info.source });
      part.archive = id;
    }
    for (const target of duplicates) {
      const other = records.get(target)!;
      if (!other.simple || upstream.has(target) || !owned(target)) continue;
      if (dirname(file) !== dirname(target) && /\b(?:from|import|require)\b/.test(info.source)) continue;
      const path = toPosix(relative(dirname(file), target)).replace(/\.[jt]sx?$/, "");
      if (!/^[\w./-]+$/.test(path) || files.some(f => f !== target && f.replace(/\.[cm]?[jt]sx?$/, "") === target.replace(/\.[jt]sx?$/, ""))) continue;
      const ref = path.startsWith("../") ? path : "./" + path;
      const name = info.defaultExport ? "default" : other.names[0] === info.names[0] ? info.names[0] : `${other.names[0]} as ${info.names[0]}`;
      const after = `export { ${name} } from ${JSON.stringify(ref)};\n`;
      const id = digest("merge", revision, target, other.source, after);
      edits.set(id, { id, file, target, before: info.source, after });
      part.merge.push({ target, id });
    }
  }
  const report: ComponentReport = { parts, uncertain, scanned: files.length };
  return { report, edits };
}
