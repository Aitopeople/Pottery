import traverse from "@babel/traverse";
import { createHash } from "node:crypto";
import { existsSync, globSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { DEFAULT_DRIFT_INCLUDE, type ResolvedConfig } from "../config.js";
import { walk, type Node } from "../registry/analysis.js";
import { sha256 } from "../tokens/source.js";
import { BASE_DIR, LOCK_FILE, readLock } from "../registry/lock.js";
import { projectAliases } from "./project-aliases.js";
import { readCopyProvenance, readProvenance, stripProvenance } from "../registry/provenance.js";
import { matchesAny, toPosix } from "../util.js";
import { componentAliases, sourceGraph } from "./affected.js";

export interface ReviewPart {
  file: string;
  names: string[];
  origin?: string;
  /** Runtime exports with no observed request in a used module. Never a deletion plan. */
  unusedExports?: string[];
  consumers: string[];
  pages: string[];
  examples: string[];
  /** Resolved local source paths, never inferred from the import spelling alone. */
  dependencies?: string[];
  duplicates: string[];
  similar: string[];
  similarity?: Record<string, ("structure" | "origin" | "styles" | "dependencies")[]>;
  usage: "used" | "imported" | "published" | "uncertain" | "examples" | "unused";
  publicEntries: string[];
  unusedInstalled: boolean;
  orphan: boolean;
  managed: boolean;
  revision: string;
  archive?: string;
  merge: { target: string; id: string }[];
}

export interface ComponentReport {
  parts: ReviewPart[];
  kept?: string[];
  uncertain: string[];
  scanned: number;
}

const digest = (...values: string[]) => createHash("sha256").update(JSON.stringify(values)).digest("hex");
const example = (file: string) => /\.(?:story|stories|test|spec)\.|(?:^|\/)(?:__tests__|__stories__)\//i.test(file)
  || (!/^(?:src\/)?(?:pages|routes|app)\//.test(file) && /(?:^|\/)(?:stories|tests)\//i.test(file));
const entry = (file: string) => /^(?:index|main|app|route|layout|page|error|loading|default|template|not-found)\.[jt]sx?$/i.test(basename(file));
const ignored = new Set(["node_modules", "dist", "build", "coverage", "out", "vendor", "storybook-static"]);
const componentName = (name: string | undefined) => !!name && /^[A-Z]/.test(name);

/** Local exports with JSX. Only a single standalone function can be redirected automatically. */
function describe(program: Node, source: string, file: string) {
  const tags: string[] = [];
  const styles: string[] = [];
  const internal = new Set<string>();
  let jsx = false;
  walk(program, n => {
    if (n.type === "JSXElement" || n.type === "JSXFragment") jsx = true;
    if (n.type === "JSXOpeningElement") {
      const role = n.attributes.find((a: Node) => a.name?.name === "role")?.value?.value;
      if (n.name.type === "JSXIdentifier") internal.add(n.name.name);
      const cls = n.attributes.find((a: Node) => a.name?.name === "className")?.value;
      if (cls?.type === "StringLiteral") styles.push(tags.length + ":" + cls.value);
      tags.push(source.slice(n.name.start, n.name.end) + (role ? "#" + role : ""));
    }
    if (n.type === "JSXClosingElement") tags.push("/");
  });
  if (!jsx) return;
  const body = (program.body as Node[]).filter(n => n.type !== "ImportDeclaration");
  const names = new Set<string>();
  let defaultName: string | undefined;
  for (const node of body) {
    if (node.type === "ExportDefaultDeclaration") {
      defaultName = node.declaration.id?.name ?? node.declaration.name ?? basename(file).split(".")[0];
      names.add(defaultName!);
    }
    if (node.type !== "ExportNamedDeclaration" || node.source || node.exportKind === "type") continue;
    const d = node.declaration;
    if (d?.type === "FunctionDeclaration" || d?.type === "ClassDeclaration") names.add(d.id.name);
    for (const v of d?.declarations ?? []) if (componentName(v.id.name)) names.add(v.id.name);
    for (const spec of node.specifiers) {
      if (spec.exportKind === "type") continue;
      if (spec.exported?.name === "default" && componentName(spec.local?.name)) {
        defaultName = spec.local.name;
        names.add(spec.local.name);
      } else if (componentName(spec.exported?.name)) names.add(spec.exported.name);
    }
  }
  if (!names.size) return;
  const decl = body.length === 1 && body[0].declaration;
  const single = decl?.type === "FunctionDeclaration" ? decl.id
    : decl?.type === "VariableDeclaration" && decl.kind === "const" && decl.declarations.length === 1 &&
      decl.declarations[0].init?.type === "ArrowFunctionExpression" ? decl.declarations[0].id : undefined;
  const defaultExport = defaultName !== undefined;
  const simple = single?.type === "Identifier" && componentName(single.name)
    && !program.directives?.length && !/\b(?:import\.meta|__dirname|__filename)\b/.test(source);
  // Preserve strings, JSX whitespace and every import. Never infer equivalence from a similar name.
  const normalized = simple ? source.slice(0, single.start) + "$Component" + source.slice(single.end) : source;
  const bodyText = stripProvenance(normalized);
  const shape = readCopyProvenance(bodyText) ? bodyText.slice(bodyText.indexOf("\n") + 1) : bodyText;
  // Ignore source positions, never string contents. AST matches are for review only.
  const syntax = JSON.stringify(program, (key, value) => {
    if (["loc", "start", "end", "extra", "comments", "tokens"].includes(key)) return undefined;
    return simple && value === single ? "$Component" : value;
  });
  const origin = readCopyProvenance(source)?.from ?? readProvenance(source)?.name;
  return { names: [...names], internal, styles: styles.length ? digest(...styles) : undefined, simple, defaultExport, defaultName, origin, signature: digest(syntax),
    exact: digest(shape.replace(/\r\n/g, "\n").trim()), layout: tags.length > 1 && (tags.length > 2 || tags[1] !== "/" || styles.length > 0 || !/^[a-z][\w-]*$/.test(tags[0])) ? digest(...tags) : undefined };
}

export interface ComponentEdit {
  id: string;
  file: string;
  before: string;
  /** Undefined moves an orphan to the archive. A string preserves a duplicate's import path. */
  after?: string;
  target?: string;
  /** Pristine installation, including its original files for undo. */
  installation?: { name: string; files: { file: string; before: string }[]; lock: string };
}

/** Track runtime requests separately from the conservative graph used to guard writes. */
// A spelling can be a property, a type query or a parameter that shadows the import.
// Babel resolves value bindings without running the project's modules.
function importedValues(program: Node) {
  const values = new Set<string>();
  traverse({ type: "File", program } as Parameters<typeof traverse>[0], {
    Program(path) {
      for (const [name, binding] of Object.entries(path.scope.bindings)) {
        if (binding.kind !== "module") continue;
        if (binding.referencePaths.some(ref => {
          const parent = ref.parentPath;
          if (parent?.isExportSpecifier() || parent?.isExportDefaultDeclaration()) return false;
          return !ref.findParent(p => p.isTSType() || p.isTSTypeAnnotation() || p.isTSInterfaceDeclaration());
        })) values.add(name);
      }
      path.stop();
    },
  });
  return values;
}

function runtimeUsage() {
  type Edge = { to: string; imported: string; exported?: string; idle?: boolean };
  const dependencies = new Map<string, Edge[]>();
  const exportsByFile = new Map<string, Set<string>>();
  const forwards = new Map<string, Map<string, string[]>>();
  const references = new Map<string, Set<string>>();
  const imported = new Set<string>();
  const requested = new Map<string, Set<string>>();
  const index = (file: string, program: Node) => {
    // A local barrel can import first, then export under a different name.
    // Preserve an unconditional edge for any additional runtime reference.
    const aliases = new Map<string, string[]>();
    const used = importedValues(program);
    for (const n of program.body) {
      if (n.type === "ImportDeclaration" || n.source || n.exportKind === "type") continue;
      if (n.type === "ExportNamedDeclaration" && !n.declaration) {
        for (const spec of n.specifiers) {
          if (spec.exportKind === "type") continue;
          const name = spec.local.name;
          aliases.set(name, [...aliases.get(name) ?? [], spec.exported.name ?? spec.exported.value]);
        }
      } else if (n.type === "ExportDefaultDeclaration" && n.declaration.type === "Identifier") {
        const name = n.declaration.name;
        aliases.set(name, [...aliases.get(name) ?? [], "default"]);
      }
    }
    for (const name of used) aliases.delete(name);
    forwards.set(file, aliases);
    if (!file.endsWith(".mdx")) references.set(file, used);
    const names = new Set<string>();
    for (const n of program.body) {
      if (n.exportKind === "type") continue;
      if (n.type === "ExportDefaultDeclaration") names.add("default");
      if (n.type === "ExportAllDeclaration") names.add("*");
      if (n.type !== "ExportNamedDeclaration") continue;
      if (n.declaration?.id?.name) names.add(n.declaration.id.name);
      for (const d of n.declaration?.declarations ?? []) names.add(d.id.name ?? "*");
      for (const s of n.specifiers) if (s.exportKind !== "type") names.add(s.exported.name ?? s.exported.value);
    }
    exportsByFile.set(file, names);
  };
  const edge = (from: string, to: string, node: Node) => {
    if (node.importKind === "type" || node.exportKind === "type" || node.type === "TSImportType") return;
    const edges = dependencies.get(from) ?? [];
    dependencies.set(from, edges);
    if (node.type === "ExportAllDeclaration") edges.push({ to, imported: "*", exported: "*" });
    else if (!node.specifiers?.length) edges.push({ to, imported: "*" });
    else for (const spec of node.specifiers) {
      if (spec.importKind === "type" || spec.exportKind === "type") continue;
      const imported = spec.type === "ImportDefaultSpecifier" ? "default" :
        spec.imported?.name ?? spec.imported?.value ?? spec.local?.name ?? "*";
      const names = node.type === "ImportDeclaration" && forwards.get(from)?.get(spec.local.name);
      const idle = node.type === "ImportDeclaration" && !names && references.get(from)?.has(spec.local.name) === false;
      for (const exported of names || [spec.exported?.name ?? spec.exported?.value]) {
        edges.push({ to, idle, imported: spec.type === "ImportNamespaceSpecifier" ? "*" : imported, exported });
      }
    }
  };
  const pages = new Map<string, Set<string>>();
  const examples = new Map<string, Set<string>>();
  const trace = (root: string, sample = false) => {
    const visited = sample ? examples : pages;
    const seen = new Set<string>();
    const queue = [{ file: root, symbol: "*" }];
    for (const { file, symbol } of queue) {
      const key = JSON.stringify([file, symbol]);
      if (seen.has(key)) continue;
      seen.add(key);
      if (!visited.has(file)) visited.set(file, new Set());
      visited.get(file)!.add(root);
      if (!sample) {
        if (!requested.has(file)) requested.set(file, new Set());
        requested.get(file)!.add(symbol);
      }
      for (const { to, imported: symbolName, exported, idle } of dependencies.get(file) ?? []) {
        if (exported === "*" && symbol !== "*") {
          const names = exportsByFile.get(to);
          if (symbol === "default" || (names && !names.has("*") && !names.has(symbol))) continue;
        }
        if (exported && exported !== "*" && symbol !== "*" && exported !== symbol) continue;
        if (idle && !sample) {
          imported.add(to);
          continue;
        }
        queue.push({ file: to, symbol: exported === "*" ? symbol : symbolName });
      }
    }
  };
  return { index, edge, trace, pages, examples, imported, requested };
}

/** A fresh scan also plans writes. Only report is public, never post file content back as authority. */
export function reviewComponents(config: ResolvedConfig) {
  const { root, components, drift } = config;
  const lock = readLock(root);
  const installed = Object.values(lock?.components ?? {});
  const managed = new Set(installed.flatMap(c => Object.keys(c.files)));
  const files = globSync("**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs,mdx}", {
    cwd: root, exclude: p => ignored.has(basename(p)) || basename(p).startsWith("."),
  }).map(toPosix).filter(f => !f.endsWith(".d.ts")).sort();
  // Preview decorators are real consumers, even when their config directory is hidden.
  // Only follow their imports. Do not scan archived files, mirrors or caches.
  const previews = new Set<string>();
  for (const path of [config.preview.setup, ".pottery/preview.tsx",
    ...["tsx", "ts", "jsx", "js", "mjs"].map(ext => ".storybook/preview." + ext)]) {
    if (!path || !existsSync(resolve(root, path))) continue;
    const entry = toPosix(relative(root, resolve(root, path)));
    previews.add(entry);
    if (!files.includes(entry)) files.push(entry);
  }
  const manifest = join(root, "package.json");
  const pkg = existsSync(manifest) ? JSON.parse(readFileSync(manifest, "utf8")) : {};
  const library = !!(pkg.exports || pkg.main || pkg.module || pkg.bin || pkg.types);
  // Resolve source package entry points, including export conditions and barrels.
  const targets: string[] = [];
  const collect = (value: unknown) => {
    if (typeof value === "string") targets.push(value.replace(/^\.\//, ""));
    else if (value && typeof value === "object") Object.values(value).forEach(collect);
  };
  [pkg.exports, pkg.main, pkg.module, pkg.bin].forEach(collect);
  const published = new Set(files.filter(file => matchesAny(file, targets) ||
    targets.some(target => target === file.replace(/\.[cm]?[jt]sx?$/, ""))));
  const section = (file: string) => /(?:^|\/)_?(?:parts|components|sections)\//.test(file);
  // A route segment can itself be named components, parts or sections.
  const explicit = (file: string) => matchesAny(file, config.raw.preview?.pages ?? []) ||
    /^(?:src\/)?app\/(?:.*\/)?(?:page|layout|loading|error|global-error|forbidden|unauthorized|not-found|template|default|route)\.[jt]sx?$/.test(file);
  const page = (file: string) => explicit(file) || (!section(file) &&
    (matchesAny(file, config.preview.pages) || /^(?:src\/)?(?:pages|routes)\//.test(file) || (/^(?:src\/)?app\//.test(file) && entry(file))));
  const runtime = runtimeUsage();
  const roots = new Set<string>();
  const samples = new Set<string>();
  const project = projectAliases(root, componentAliases(components));
  const records = new Map<string, NonNullable<ReturnType<typeof describe>> & { source: string }>();
  const graph = sourceGraph(root, files, [], project.aliases, (file, source, program) => {
    runtime.index(file, program);
    if (previews.has(file) || (example(file) && !explicit(file))) {
      samples.add(file);
      return;
    }
    if (file.endsWith(".mdx") || page(file) || /^(?:src\/)?(?:main|index|app|entry(?:[.-](?:client|server))?)\.[cm]?[jt]sx?$/i.test(file)) {
      roots.add(file);
      return;
    }
    if (!/\.[jt]sx?$/.test(file) || (entry(file) && !section(file))) return;
    const rootComponent = drift.include === DEFAULT_DRIFT_INCLUDE && /^(?:app|components|pages|routes)\//.test(file);
    if ((!rootComponent && !matchesAny(file, drift.include)) || matchesAny(file, drift.exclude)) return;
    const info = describe(program, source, file);
    if (info) records.set(file, { source, ...info });
  }, runtime.edge, project.baseUrls);
  for (const entry of published) runtime.trace(entry);
  for (const root of roots) runtime.trace(root);
  for (const sample of samples) runtime.trace(sample, true);
  const uncertain = [...new Set([...project.uncertain, ...graph.review.map(r => r.file)])].sort();
  // Compare resolution as well as syntax. The same "./Icon" can name different
  // files. Unresolved dependencies are manual review evidence only.
  const local = new Map<string, string[]>();
  for (const [target, parents] of graph.parents) for (const parent of parents) {
    if (!records.has(parent)) continue;
    if (!local.has(parent)) local.set(parent, []);
    local.get(parent)!.push(target);
  }
  const unresolved = new Set(graph.review.map(item => item.file));
  const implementation = new Map<string, string>();
  const groups = new Map<string, string[]>();
  for (const [file, info] of records) {
    const paths = local.get(file)?.sort() ?? [];
    implementation.set(file, digest(info.signature, ...paths, ...(unresolved.has(file) ? [file] : [])));
    for (const key of [info.signature, info.layout, info.origin && "origin:" + info.origin]) {
      if (!key) continue;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(file);
    }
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
  // Limit automatic uninstall to a single component and its own optional example.
  // Multi-module installs, libraries, modified copies and ambiguous callers need review.
  const installation = (file: string): ComponentEdit["installation"] => {
    if (!lock || library || graph.unbounded || project.uncertain.size) return;
    const name = basename(file, ".tsx");
    const item = Object.hasOwn(lock.components, name) && lock.components[name];
    if (!item || item.kind || !/^[a-z0-9-]+$/.test(name) || file !== components.dir + "/" + name + ".tsx") return;
    const paths = Object.keys(item.files);
    if (!paths.includes(file) || paths.some(path => path !== file && path !== file.replace(/\.tsx$/, ".stories.tsx"))) return;
    const pristine: { file: string; before: string }[] = [];
    for (const path of paths) {
      if (installed.some(entry => entry !== item && Object.hasOwn(entry.files, path)) ||
          graph.possible.has(path.toLowerCase()) || [...graph.parents.get(path) ?? []].some(parent => !paths.includes(parent))) return;
      for (const target of [path, BASE_DIR + "/" + path]) {
        const abs = resolve(root, target);
        const rel = toPosix(relative(config.systemDir, abs));
        if (!target.startsWith("src/") && !target.startsWith(BASE_DIR + "/src/")) return;
        if (!rel.startsWith("../") && !isAbsolute(rel)) return;
        if (!lstatSync(abs, { throwIfNoEntry: false })?.isFile() || realpathSync(abs) !== resolve(real, target)) return;
        const before = readFileSync(abs, "utf8");
        if (!before || before.includes("\uFFFD") || sha256(before) !== item.files[path]) return;
        pristine.push({ file: target, before });
      }
    }
    const current = readFileSync(join(root, LOCK_FILE), "utf8");
    if (JSON.stringify(JSON.parse(current.replace(/^\uFEFF/, ""))) !== JSON.stringify(lock)) return;
    return { name, files: pristine, lock: current };
  };
  for (const [file, info] of records) {
    const direct = [...(graph.parents.get(file) ?? [])].sort();
    const consumers = direct.filter(f => !previews.has(f) && (!example(f) || runtime.pages.has(f)));
    const upstream = new Set(consumers);
    for (const parent of upstream) for (const next of graph.parents.get(parent) ?? []) if (!example(next)) upstream.add(next);
    const reached = [...runtime.pages.get(file) ?? []].sort();
    const pages = reached.filter(f => roots.has(f));
    const publicEntries = reached.filter(f => published.has(f));
    const examples = [...runtime.examples.get(file) ?? []].sort();
    const tracked = managed.has(file) || !!readProvenance(info.source);
    const ambiguous = graph.unbounded || project.uncertain.size > 0 || graph.possible.has(file.toLowerCase())
      || (library && !published.size);
    const usage = publicEntries.length ? "published" : pages.length ? "used" : ambiguous ? "uncertain"
      : runtime.imported.has(file) ? "imported" : examples.length ? "examples" : "unused";
    const unusedInstalled = usage === "unused" && tracked;
    const orphan = usage === "unused" && !tracked;
    const matching = groups.get(info.signature)!.filter(f => f !== file);
    const dependencies = local.get(file);
    const duplicates = matching.filter(f => implementation.get(f) === implementation.get(file));
    const { origin, layout } = info;
    const similar = [...new Set([...matching, ...(layout ? groups.get(layout)! : []), ...(origin ? groups.get("origin:" + origin)! : [])])]
      .filter(f => f !== file && implementation.get(f) !== implementation.get(file));
    const similarity: ReviewPart["similarity"] = {};
    for (const peer of similar) {
      const match = records.get(peer)!;
      similarity[peer] = [];
      if (match.signature === info.signature) similarity[peer].push("dependencies");
      if (layout && match.layout === layout) similarity[peer].push("structure");
      if (layout && match.layout === layout && info.styles && info.styles === match.styles) similarity[peer].push("styles");
      if (origin && match.origin === origin) similarity[peer].push("origin");
    }
    const requests = runtime.requested.get(file);
    const unusedExports = requests && !requests.has("*") && info.names.length > 1
      ? info.names.filter(name => !requests.has(name) && !(name === info.defaultName && requests.has("default")) && !info.internal.has(name)) : [];
    const evidence = similar.map(peer => similarity[peer].includes("dependencies")
      ? [similarity[peer], implementation.get(peer), implementation.get(file)]
      : [similarity[peer], records.get(peer)!.signature]);
    const revision = digest(file, info.source, JSON.stringify([direct, pages, examples, unusedExports, duplicates,
      similar, orphan, tracked, usage, publicEntries, ...evidence]));
    const part: ReviewPart = { file, names: info.names, origin, managed: tracked,
      ...(dependencies?.length ? { dependencies } : {}),
      ...(unusedExports.length ? { unusedExports } : {}),
      ...(similar.length ? { similarity } : {}),
      consumers, pages, publicEntries, usage, examples, duplicates, similar, unusedInstalled, orphan, revision, merge: [] };
    parts.push(part);
    if (usage === "uncertain" || usage === "published" || usage === "imported") continue;
    if ((unusedInstalled || (tracked && usage === "examples")) && !entry(file)) {
      const plan = installation(file);
      if (plan) {
        const id = digest("uninstall", revision, plan.lock);
        edits.set(id, { id, file, before: info.source, installation: plan });
        part.archive = id;
      }
    }
    if (usage === "examples" || entry(file) || !owned(file) || library || !info.simple || info.source.includes("\uFFFD")) continue;
    if (orphan && !direct.length) {
      const id = digest("archive", revision);
      edits.set(id, { id, file, before: info.source });
      part.archive = id;
    }
    for (const target of duplicates) {
      const other = records.get(target)!;
      if (other.exact !== info.exact || entry(target) || !other.simple || upstream.has(target) || !owned(target)) continue;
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
  const compare = (revision: string, other: string) => {
    const part = parts.find(p => p.revision === revision);
    const target = parts.find(p => p.revision === other);
    if (!part || !target || ![...part.duplicates, ...part.similar].includes(target.file)) return;
    return { before: records.get(part.file)!.source, after: records.get(target.file)!.source };
  };
  return { report, edits, compare };
}
