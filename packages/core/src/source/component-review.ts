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
  locals?: { name: string; line: number; unused: boolean; matches: string[] }[];
  typeConsumers?: string[];
  consumers: string[];
  pages: string[];
  pageExports?: string[];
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
  missingBase?: boolean;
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
  let jsx = false;
  walk(program, n => {
    if (n.type === "JSXElement" || n.type === "JSXFragment") jsx = true;
    if (n.type === "JSXOpeningElement") {
      const role = n.attributes.find((a: Node) => a.name?.name === "role")?.value?.value;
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
  return { names: [...names], styles: styles.length ? digest(...styles) : undefined, simple, defaultExport, defaultName, origin, signature: digest(syntax),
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
// Optional, read-only page evidence. Resolve only literal JSX inputs and simple
// branch guards. Unknowns keep both paths, and this never governs deletion.
// A missing map entry is unknown. A present undefined is a known missing path segment.
type Inputs = Map<string, string | undefined>;
function pageInputs(fn: Node | undefined, props: Inputs) {
  const env: Inputs = new Map();
  const params = fn?.params?.[0];
  if (params?.type !== "ObjectPattern") return env;
  for (const p of params.properties) {
    if (p.computed || p.value?.type !== "Identifier") continue;
    if (props.has(p.key.name)) env.set(p.value.name, props.get(p.key.name));
  }
  for (const statement of fn?.body?.type === "BlockStatement" ? fn.body.body : []) {
    if (statement.type !== "VariableDeclaration" || statement.kind !== "const") continue;
    for (const { id, init } of statement.declarations) {
      if (id.type !== "ArrayPattern" || init?.type !== "CallExpression" || init.callee.computed ||
        init.callee.property?.name !== "split" || init.arguments.length !== 1 || init.arguments[0].type !== "StringLiteral") continue;
      const parts = env.get(init.callee.object.name)?.split(init.arguments[0].value);
      if (parts) id.elements.forEach((v: Node | null, i: number) => {
        if (v?.type === "Identifier") env.set(v.name, parts[i]);
      });
    }
  }
  return env;
}

function condition(n: Node, env: Inputs): boolean | undefined {
  if (n.type === "Identifier" && env.has(n.name)) return !!env.get(n.name);
  if (n.type === "UnaryExpression" && n.operator === "!") {
    const value = condition(n.argument, env);
    return value === undefined ? undefined : !value;
  }
  if (n.type === "BinaryExpression" && n.left.type === "Identifier" && env.has(n.left.name) && n.right.type === "StringLiteral") {
    const equal = env.get(n.left.name) === n.right.value;
    if (n.operator === "===") return equal;
    if (n.operator === "!==") return !equal;
  }
  if (n.type === "LogicalExpression") {
    const left = condition(n.left, env);
    const right = condition(n.right, env);
    if (n.operator === "||") return left || right ? true : left === false && right === false ? false : undefined;
    if (n.operator === "&&") return left === false || right === false ? false : left && right;
  }
  return undefined;
}

// Follow local function bindings from the requested export. Keep eager initializers
// live, and retain "*" whenever the value of a namespace escapes static analysis.
function moduleBindings(program: Node) {
  type Use = { name: string; member: string; props: Inputs; forwarded: Map<string, string>; guards: [Node, boolean][] };
  const functions = new Map<string, Node>();
  const refs = new Map<string, Use[]>();
  const aliases = new Map<string, string>();
  const components = new Map<string, { line: number; signature: string }>();
  for (const n of program.body) {
    if (n.source || n.exportKind === "type") continue;
    if (n.type === "ExportDefaultDeclaration") aliases.set("default", n.declaration.id?.name ?? n.declaration.name ?? "default");
    if (n.type !== "ExportNamedDeclaration") continue;
    if (n.declaration?.id) aliases.set(n.declaration.id.name, n.declaration.id.name);
    for (const item of n.declaration?.declarations ?? []) if (item.id.name) aliases.set(item.id.name, item.id.name);
    for (const spec of n.specifiers) if (spec.exportKind !== "type") aliases.set(spec.exported.name ?? spec.exported.value, spec.local.name);
  }
  traverse({ type: "File", program } as Parameters<typeof traverse>[0], {
    Program(path) {
      const owners = new Map<object, string>();
      for (const [name, binding] of Object.entries(path.scope.bindings)) {
        const p = binding.path;
        const fn = p.isFunctionDeclaration() ? p.node : p.isVariableDeclarator() && p.node.id.type === "Identifier" &&
          (p.node.init?.type === "ArrowFunctionExpression" || p.node.init?.type === "FunctionExpression") ? p.node.init : undefined;
        if (!fn || !binding.constant) continue;
        owners.set(fn, name);
        functions.set(name, fn as Node);
        if (!componentName(name)) continue;
        let jsx = false;
        walk(fn.body as Node, node => { if (node.type === "JSXElement" || node.type === "JSXFragment") jsx = true; });
        if (jsx) {
          const signature = digest(JSON.stringify(fn, (key, value) =>
            ["loc", "start", "end", "extra", "comments", "tokens"].includes(key) ? undefined : value === binding.identifier ? "$local" : value));
          components.set(name, { line: fn.loc!.start.line, signature });
        }
      }
      for (const [name, binding] of Object.entries(path.scope.bindings)) {
        for (const ref of binding.referencePaths) {
          const parent = ref.parentPath;
          if (parent?.isExportSpecifier() || parent?.isExportDefaultDeclaration() || ref.isExportDeclaration()) continue;
          if (ref.findParent(p => p.isTSType() || p.isTSTypeAnnotation() || p.isTSInterfaceDeclaration())) continue;
          const scope = ref.findParent(p => owners.has(p.node));
          const owner = scope ? owners.get(scope.node)! : "";
          let member = "*";
          if (parent?.isJSXMemberExpression()) member = parent.node.property.name;
          if (parent?.isMemberExpression() && parent.node.object === ref.node) {
            const prop = parent.node.property;
            if (!parent.node.computed && prop.type === "Identifier") member = prop.name;
            if (parent.node.computed && prop.type === "StringLiteral") member = prop.value;
          }
          if (!refs.has(owner)) refs.set(owner, []);
          const props: Inputs = new Map();
          const forwarded = new Map<string, string>();
          if (parent?.isJSXOpeningElement()) {
            for (const attr of parent.node.attributes) {
              if (attr.type === "JSXSpreadAttribute") { props.clear(); forwarded.clear(); continue; }
              if (attr.name.type !== "JSXIdentifier") continue;
              const key = attr.name.name;
              props.delete(key);
              forwarded.delete(key);
              const value = attr.value?.type === "JSXExpressionContainer" ? attr.value.expression : attr.value;
              if (value?.type === "StringLiteral") props.set(key, value.value);
              if (value?.type === "Identifier" && scope) {
                const binding = parent.scope.getBinding(value.name);
                if (binding?.constant && binding.scope === scope.scope) forwarded.set(key, value.name);
              }
            }
          }
          const guards: [Node, boolean][] = [];
          for (let at = parent; at && at !== scope; at = at.parentPath) {
            if (at.isLogicalExpression() && ref.node.start! >= at.node.right.start! && at.node.operator !== "??")
              guards.push([at.node.left as Node, at.node.operator === "&&"]);
            if (at.isConditionalExpression()) {
              const { consequent, alternate, test } = at.node;
              const inside = (branch: typeof consequent) => branch.start! <= ref.node.start! && ref.node.end! <= branch.end!;
              if (inside(consequent) || inside(alternate)) guards.push([test as Node, inside(consequent)]);
            }
          }
          refs.get(owner)!.push({ name, member, props, forwarded, guards });
        }
      }
      path.stop();
    },
  });
  const reach = (symbol: string) => {
    const names = new Set(["", ...(symbol === "*" ? aliases.values() : [aliases.get(symbol) ?? symbol])]);
    const result = new Map<string, Set<string>>();
    for (const owner of names) {
      for (const { name, member } of refs.get(owner) ?? []) {
        names.add(name);
        if (!result.has(name)) result.set(name, new Set());
        result.get(name)!.add(member);
      }
    }
    return result;
  };
  const exported = new Set(aliases.values());
  const live = reach("*");
  const locals = [...components].flatMap(([name, info]) => {
    const unused = !exported.has(name) && !live.has(name);
    const matches = [...components].filter(([peer, other]) => peer !== name && other.signature === info.signature).map(([peer]) => peer);
    return unused || matches.length ? [{ name, line: info.line, unused, matches }] : [];
  });
  return { reach, locals, aliases, refs, functions };
}

function runtimeUsage() {
  type Edge = { to: string; imported: string; exported?: string; binding?: string; namespace?: boolean };
  const dependencies = new Map<string, Edge[]>();
  const exportsByFile = new Map<string, Set<string>>();
  const bindings = new Map<string, ReturnType<typeof moduleBindings>>();
  const types = new Map<string, Set<string>>();
  const active = new Map<string, Set<string>>();
  const imported = new Set<string>();
  const requested = new Map<string, Set<string>>();
  const index = (file: string, program: Node) => {
    if (!/\.(mdx|html?)$/.test(file)) bindings.set(file, moduleBindings(program));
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
    const onlyTypes = node.importKind === "type" || node.exportKind === "type" || node.type === "TSImportType";
    if (onlyTypes || node.specifiers?.some((s: Node) => s.importKind === "type" || s.exportKind === "type")) {
      if (!types.has(to)) types.set(to, new Set());
      types.get(to)!.add(from);
    }
    if (onlyTypes) return;
    const edges = dependencies.get(from) ?? [];
    dependencies.set(from, edges);
    if (node.type === "ExportAllDeclaration") edges.push({ to, imported: "*", exported: "*" });
    else if (!node.specifiers?.length) edges.push({ to, imported: "*" });
    else for (const spec of node.specifiers) {
      if (spec.importKind === "type" || spec.exportKind === "type") continue;
      const imported = spec.type === "ImportDefaultSpecifier" ? "default" :
        spec.imported?.name ?? spec.imported?.value ?? spec.local?.name ?? "*";
      const namespace = spec.type === "ImportNamespaceSpecifier" || spec.type === "ExportNamespaceSpecifier";
      edges.push({ to, imported: namespace ? "*" : imported, namespace,
        binding: node.type === "ImportDeclaration" ? spec.local.name : undefined,
        exported: spec.exported?.name ?? spec.exported?.value });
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
      const module = bindings.get(file);
      const refs = module?.reach(symbol);
      if (!sample && refs) {
        if (!active.has(file)) active.set(file, new Set());
        for (const name of refs.keys()) active.get(file)!.add(name);
      }
      for (const { to, imported: symbolName, exported, binding, namespace } of dependencies.get(file) ?? []) {
        if (exported === "*" && symbol !== "*") {
          const names = exportsByFile.get(to);
          if (symbol === "default" || (names && !names.has("*") && !names.has(symbol))) continue;
        }
        if (exported && exported !== "*" && symbol !== "*" && exported !== symbol) continue;
        if (binding && module && refs) {
          const forwarded = symbol === "*" ? [...module.aliases.values()].includes(binding) : module.aliases.get(symbol) === binding;
          const members = refs.get(binding);
          if (!forwarded && !members) {
            if ([...module.aliases.values()].includes(binding)) continue;
            if (!sample) { imported.add(to); continue; }
          }
          if (namespace && !forwarded && members) {
            for (const member of members) queue.push({ file: to, symbol: member });
            continue;
          }
        }
        queue.push({ file: to, symbol: exported === "*" ? symbol : symbolName });
      }
    }
  };
  const pageExports = new Map<string, Set<string>>();
  const traceExports = (file: string) => {
    const entry = bindings.get(file);
    if (!entry || entry.aliases.size < 2) return;
    for (const [label, name] of entry.aliases) {
      if (!componentName(label) || !entry.functions.has(name)) continue;
      const queue: { file: string; name: string; props: Inputs }[] = [{ file, name, props: new Map() }];
      const seen = new Set<string>();
      for (const step of queue) {
        const key = JSON.stringify([step.file, step.name, [...step.props]]);
        if (seen.has(key)) continue;
        seen.add(key);
        const module = bindings.get(step.file);
        if (!module) continue;
        const env = pageInputs(module.functions.get(step.name), step.props);
        for (const ref of module.refs.get(step.name) ?? []) {
          if (ref.guards.some(([test, expected]) => condition(test, env) === !expected)) continue;
          const props = new Map(ref.props);
          for (const [key, local] of ref.forwarded) if (env.has(local)) props.set(key, env.get(local));
          if (module.functions.has(ref.name)) queue.push({ file: step.file, name: ref.name, props });
          for (const edge of dependencies.get(step.file) ?? []) {
            if (edge.binding !== ref.name) continue;
            const target = edge.to;
            if (!pageExports.has(target)) pageExports.set(target, new Set());
            pageExports.get(target)!.add(file + "::" + label);
            const symbol = edge.namespace ? ref.member : edge.imported;
            const next = bindings.get(target)?.aliases.get(symbol);
            if (next) queue.push({ file: target, name: next, props });
          }
        }
      }
    }
  };
  return { index, edge, trace, traceExports, pageExports, pages, examples, imported, requested, bindings, active, types };
}

/** A fresh scan also plans writes. Only report is public, never post file content back as authority. */
export function reviewComponents(config: ResolvedConfig) {
  const { root, components, drift } = config;
  const lock = readLock(root);
  const installed = Object.values(lock?.components ?? {});
  const managed = new Set(installed.flatMap(c => Object.keys(c.files)));
  const files = globSync("**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs,mdx,htm,html,astro,vue,svelte}", {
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
    if (/\.(mdx|html?)$/.test(file) || page(file) || /^(?:src\/)?(?:main|index|app|entry(?:[.-](?:client|server))?)\.[cm]?[jt]sx?$/i.test(file)) {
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
  for (const root of roots) {
    runtime.trace(root);
    if (page(root)) runtime.traceExports(root);
  }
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
        // A clean checkout can omit ignored base mirrors. The tracked source
        // must still exist and match the lock. Never synthesize mirrors on undo.
        const stat = lstatSync(abs, { throwIfNoEntry: false });
        if (!stat && target !== path) continue;
        if (!stat?.isFile() || realpathSync(abs) !== resolve(real, target)) return;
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
    const pageExports = [...runtime.pageExports.get(file) ?? []].sort();
    const typeConsumers = [...runtime.types.get(file) ?? []].sort();
    const locals = runtime.bindings.get(file)?.locals ?? [];
    const usage = publicEntries.length ? "published" : pages.length ? "used" : ambiguous ? "uncertain"
      : runtime.imported.has(file) || typeConsumers.length ? "imported" : examples.length ? "examples" : "unused";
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
      ? info.names.filter(name => !requests.has(name) && !(name === info.defaultName && requests.has("default")) && !runtime.active.get(file)?.has(runtime.bindings.get(file)?.aliases.get(name) ?? name)) : [];
    const evidence = similar.map(peer => similarity[peer].includes("dependencies")
      ? [similarity[peer], implementation.get(peer), implementation.get(file)]
      : [similarity[peer], records.get(peer)!.signature]);
    const revision = digest(file, info.source, JSON.stringify([direct, pages, pageExports, examples, typeConsumers, locals, unusedExports, duplicates,
      similar, orphan, tracked, usage, publicEntries, ...evidence]));
    const part: ReviewPart = { file, names: info.names, origin, managed: tracked,
      ...(pageExports.length ? { pageExports } : {}),
      ...(locals.length ? { locals } : {}),
      ...(typeConsumers.length ? { typeConsumers } : {}),
      ...(dependencies?.length ? { dependencies } : {}),
      ...(unusedExports.length ? { unusedExports } : {}),
      ...(similar.length ? { similarity } : {}),
      consumers, pages, publicEntries, usage, examples, duplicates, similar, unusedInstalled, orphan, revision, merge: [] };
    parts.push(part);
    if (usage === "uncertain" || usage === "published" || usage === "imported") continue;
    if ((unusedInstalled || (tracked && usage === "examples")) && !entry(file)) {
      const plan = installation(file);
      if (plan) {
        const paths = plan.files.map(source => source.file);
        if (paths.some(path => !path.startsWith(BASE_DIR + "/") && !paths.includes(BASE_DIR + "/" + path))) part.missingBase = true;
        const id = digest("uninstall", revision, plan.lock, ...paths);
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
  // Private-only modules and entry files can have local findings too.
  // A symbol-level suggestion must never authorize an edit to its enclosing file.
  for (const [file, { locals }] of runtime.bindings) {
    if (!locals.length || records.has(file) || samples.has(file) || !matchesAny(file, drift.include) || matchesAny(file, drift.exclude)) continue;
    const pages = [...runtime.pages.get(file) ?? []].sort();
    parts.push({ file, names: locals.map(l => l.name), locals, consumers: [], pages, publicEntries: [], examples: [],
      usage: pages.length ? "used" : "uncertain", managed: managed.has(file), orphan: false, unusedInstalled: false,
      duplicates: [], similar: [], merge: [], revision: digest(file, readFileSync(join(root, file), "utf8"), JSON.stringify(pages)) });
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
