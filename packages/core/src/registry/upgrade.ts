import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import type { ResolvedConfig } from "../config.js";
import { findFiles } from "../util.js";
import { moduleReference, parseModule, walk, type Node } from "./analysis.js";
import { compactDiff, lineDiff, type DiffLine } from "./diff.js";
import { stripProvenance } from "./provenance.js";

export interface ApiChanges {
  added: string[];
  removed: string[];
  changed: string[];
  /** Re-exports, inherited props, wrappers and files in progress require a typecheck. */
  uncertain: boolean;
}

interface Comparison {
  from: "original" | "local";
  to: "local" | "incoming";
  lines: DiffLine[];
  api: ApiChanges;
}

interface CallSite {
  file: string;
  line: number;
  source: "project" | "incoming";
  imported: string;
  props?: string[];
  uncertain?: boolean;
}

export interface Upgrade {
  comparisons: Comparison[];
  resolution: "keep-local" | "replace" | "independent" | "manual" | "unverified";
  callers: CallSite[];
}

export interface ReviewSite {
  file: string;
  line?: number;
  reason: "syntax" | "dynamic";
}

/** Read explicit exports and local prop signatures. This never infers a breaking change
 * from a JSX tag's spelling or assumes external types have been resolved. */
export function signatures(file: string, code: string) {
  const ast = parseModule(file, code);
  const entries = new Map<string, string>();
  let uncertain = !ast;
  const types = new Map<string, Node>();
  const statements: Node[] = ast?.body ?? [];
  for (const statement of statements) {
    const decl = statement.declaration ?? statement;
    if (decl.type === "TSInterfaceDeclaration" || decl.type === "TSTypeAliasDeclaration") types.set(decl.id.name, decl);
  }
  function props(name: string, node: Node | undefined, seen = new Set<Node>()) {
    if (!node || seen.has(node)) return;
    seen.add(node);
    if (node.type === "TSTypeAliasDeclaration") return props(name, node.typeAnnotation, seen);
    if (node.type === "TSTypeReference" && types.has(node.typeName.name)) return props(name, types.get(node.typeName.name), seen);
    if (node.type === "TSIntersectionType") {
      for (const part of node.types) props(name, part, seen);
      return;
    }
    if (node.extends?.length) uncertain = true;
    const members: Node[] | undefined = node.type === "TSInterfaceDeclaration" ? node.body.body : node.members;
    if (!members) {
      uncertain = true;
      return;
    }
    for (const field of members) {
      const key = field.key?.name ?? field.key?.value;
      if (!key || field.computed) uncertain = true;
      else entries.set(name + "." + key, code.slice(field.start, field.end).trim().replace(/[,;]$/, ""));
    }
  }
  function add(name: string, node: Node | undefined) {
    if (!name) return;
    entries.set(name, node?.type ?? "");
    if (!node || !/^[A-Z]|^default$/.test(name)) return;
    if (node.params?.length) {
      const type = node.params[0].typeAnnotation?.typeAnnotation;
      if (type) props(name, type);
      else uncertain = true;
    } else if (node.type === "CallExpression") uncertain = true;
  }
  for (const statement of statements) {
    const decl = statement.declaration;
    if (statement.type === "ExportAllDeclaration" || statement.source && statement.type === "ExportNamedDeclaration") uncertain = true;
    if (statement.type === "ExportDefaultDeclaration") add("default", decl);
    if (statement.type !== "ExportNamedDeclaration") continue;
    if (decl?.type === "VariableDeclaration") {
      for (const binding of decl.declarations) add(binding.id.name, binding.init);
    } else if (decl?.id) add(decl.id.name, decl);
    for (const spec of statement.specifiers) {
      add(spec.exported?.name ?? spec.exported?.value, undefined);
      uncertain = true;
    }
  }
  return { entries, uncertain };
}

function apiChanges(before: ReturnType<typeof signatures>, after: ReturnType<typeof signatures>): ApiChanges {
  return {
    added: [...after.entries.keys()].filter(key => !before.entries.has(key)),
    removed: [...before.entries.keys()].filter(key => !after.entries.has(key)),
    changed: [...before.entries.keys()].filter(key => after.entries.has(key) && before.entries.get(key) !== after.entries.get(key)),
    uncertain: before.uncertain || after.uncertain,
  };
}

/** Positions in the common original, including insertion gaps. Adjacent edits to the
 * same gap are deliberately classified for manual review. */
function touched(diff: DiffLine[]) {
  let original = 0;
  const positions = new Set<number>();
  for (const line of diff) {
    if (line.type !== " ") positions.add(original);
    if (line.type !== "+") original++;
    if (line.type === "-") positions.add(original);
  }
  return positions;
}

export function compareUpgrade(file: string, local: string, incoming: string, original?: string): Upgrade {
  const body = (code: string) => stripProvenance(code.replace(/\r\n/g, "\n"));
  const before = body(original ?? local);
  const baseApi = signatures(file, before);
  const comparisons: Comparison[] = [];
  function compare(to: Comparison["to"], code: string) {
    const after = body(code);
    const lines = lineDiff(before, after);
    comparisons.push({
      from: original === undefined ? "local" : "original", to, lines: compactDiff(lines),
      api: apiChanges(baseApi, signatures(file, after)),
    });
    return touched(lines);
  }
  const project = original === undefined ? undefined : compare("local", local);
  const upstream = compare("incoming", incoming);
  const resolution = !project ? "unverified" : !upstream.size ? "keep-local" : !project.size ? "replace"
    : [...project].some(line => upstream.has(line)) ? "manual" : "independent";
  return { comparisons, resolution, callers: [] };
}

export const moduleName = (file: string) => file.replace(/\.[cm]?[jt]sx?$/, "").replace(/\/index$/, "");

export function resolveModule(config: ResolvedConfig, file: string, spec: string) {
  const alias = config.components.alias + "/";
  const path = spec.startsWith(".") ? posix.join(posix.dirname(file), spec)
    : spec.startsWith(alias) ? posix.join(config.components.dir, spec.slice(alias.length))
    : spec.startsWith("@/") ? "src/" + spec.slice(2) : undefined;
  return path && moduleName(path);
}

/** Match paths as imports, including local aliases, relative paths and namespace imports.
 * Look at incoming consumers as well as project files to catch newly added template parts. */
export function inspectCallers(config: ResolvedConfig, targets: Map<string, Upgrade>, writes: Map<string, string>): ReviewSite[] {
  if (!targets.size) return [];
  const review: ReviewSite[] = [];
  // Drift normally skips stories, but an edited story can still be a caller during an upgrade.
  const exclude = config.drift.exclude.filter(pattern => pattern !== "**/*.stories.tsx");
  const files = findFiles(config.root, [...config.drift.include, ...config.preview.pages], exclude);
  function inspect(file: string, code: string, source: CallSite["source"]) {
    const ast = parseModule(file, code);
    if (!ast) {
      review.push({ file, reason: "syntax" });
      return;
    }
    const imports = new Map<string, { target: Upgrade; site: CallSite; used: boolean }>();
    walk(ast, node => {
      const ref = moduleReference(node);
      if (!ref) return;
      const line = node.loc!.start.line;
      const spec = ref.source;
      if (typeof spec !== "string") {
        review.push({ file, line, reason: "dynamic" });
        return;
      }
      const path = resolveModule(config, file, spec);
      const target = path && targets.get(path);
      if (!target) return;
      if (node.type !== "ImportDeclaration" || !node.specifiers.length) {
        target.callers.push({ file, line, source, imported: spec, uncertain: true });
        return;
      }
      for (const binding of node.specifiers) {
        const imported = binding.imported?.name ?? binding.imported?.value ?? (binding.type === "ImportDefaultSpecifier" ? "default" : "*");
        imports.set(binding.local.name, { target, site: { file, line, source, imported }, used: false });
      }
    });
    if (!imports.size) return;
    walk(ast, node => {
      if (node.type !== "JSXOpeningElement") return;
      const match = imports.get(node.name.object?.name ?? node.name.name);
      if (!match) return;
      match.used = true;
      const props = (node.attributes as Node[]).map(a => a.name?.name ?? "...");
      const imported = match.site.imported === "*" ? node.name.property?.name ?? "*" : match.site.imported;
      // An attribute name is known even when its value is not statically determined.
      const dynamic = (node.attributes as Node[]).some(attribute => {
        const value = attribute.value;
        return value?.type === "JSXExpressionContainer" && !["StringLiteral", "BooleanLiteral", "NumericLiteral", "NullLiteral", "Literal"].includes(value.expression?.type);
      });
      const uncertain = dynamic || props.includes("...") || imported === "*" ||
        (node.name.type === "JSXMemberExpression" && match.site.imported !== "*");
      match.target.callers.push({ ...match.site, line: node.loc!.start.line, imported, props, ...(uncertain ? { uncertain } : {}) });
    });
    for (const { target, site, used } of imports.values()) {
      if (!used) target.callers.push({ ...site, uncertain: true });
    }
  }
  const project = new Set(files);
  for (const file of new Set([...files, ...writes.keys()])) {
    if (!/\.[cm]?[jt]sx?$/.test(file)) continue;
    const current = project.has(file) ? readFileSync(join(config.root, file), "utf8") : undefined;
    if (current !== undefined) inspect(file, current, "project");
    const next = writes.get(file);
    if (next !== undefined && current !== next) inspect(file, next, "incoming");
  }
  return review;
}

export function callerTargets(files: { file: string; upgrade?: Upgrade }[]) {
  const targets = new Map<string, Upgrade>();
  for (const file of files) if (file.upgrade) targets.set(moduleName(file.file), file.upgrade);
  return targets;
}
