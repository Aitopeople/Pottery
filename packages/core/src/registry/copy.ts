import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { parse } from "@babel/parser";
import type { ResolvedConfig } from "../config.js";
import { parserPlugins } from "../drift/tsx.js";
import { camelCase, pascalCase } from "../effects/source.js";
import { coreMessages } from "../i18n/index.js";
import { toPosix, writeFileAtomic } from "../util.js";
import { installComponents, installTarget, missingDependencies, readRegistryIndex, readRegistryItem, rewriteImports, type InstallResult } from "./install.js";
import { canCarryProvenance, copyLine } from "./provenance.js";

/**
 * `pottery add <from> --as <name>` for a component: the component copied under a new name as the start of a
 * one-off. The files are renamed, and so are the names that carry the component's: its exports and their
 * types (`Button` → `StatusButton`, `ButtonProps` → `StatusButtonProps`), its `data-slot` values, its
 * stories' title and the import paths between its files. The copy is the product's own code, the same promise
 * a copied effect makes (effects/copy.ts): it is not recorded in pottery.lock, `pottery add` never
 * touches it, and the component it came from stays as it is.
 */

type Node = { type: string; start: number; end: number; [key: string]: any };

const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SOURCE = /\.[cm]?[jt]sx?$/;

/** `status-button` → `Status Button`: the last part of the copy's story title. */
const titleCase = (name: string) => name.replace(/(^|-)([a-z0-9])/g, (_, dash: string, c: string) => (dash ? " " : "") + c.toUpperCase());

/**
 * The new name of an identifier that starts with the component's name, or undefined for one that does not:
 * `Button` → `StatusButton`, `ButtonProps` → `StatusButtonProps`, `buttonVariants` → `statusButtonVariants`,
 * `BUTTON_SIZES` → `STATUS_BUTTON_SIZES`, `InputOTP` (of input-otp) → `PinCode`. `Buttonish` is another word
 * and keeps its name.
 */
export function renameIdentifier(id: string, from: string, to: string): string | undefined {
  const upper = from.replace(/-/g, "_").toUpperCase();
  if (id === upper || id.startsWith(`${upper}_`)) return to.replace(/-/g, "_").toUpperCase() + id.slice(upper.length);
  // STATUS is no part of stat: a name in capitals is the component's only as BUTTON or BUTTON_…
  if (id === id.toUpperCase() && /[A-Z]/.test(id)) return undefined;
  const squashed = from.replace(/-/g, "");
  if (!id.toLowerCase().startsWith(squashed)) return undefined;
  const rest = id.slice(squashed.length);
  if (/^[a-z]/.test(rest)) return undefined;
  return (/^[A-Z]/.test(id) ? pascalCase(to) : camelCase(to)) + rest;
}

/** The path a file of the copy is written to: `button.stories.tsx` → `status-button.stories.tsx`, `button/index.tsx` → `status-button/index.tsx`. */
export function renameTarget(target: string, from: string, to: string): string {
  const parts = target.split("/");
  return parts
    .map((part, i) => {
      if (i < parts.length - 1) return part === from ? to : part;
      return part.startsWith(`${from}.`) || part.startsWith(`${from}-`) ? to + part.slice(from.length) : part;
    })
    .join("/");
}

/** One file of a component being copied: where the registry puts it and what it holds. */
export interface CopySource {
  target: string;
  /** `registry:ui`, `registry:example` or `registry:lib`: which alias the file is imported through. */
  type: string;
  content: string;
}

const aliasOf = (type: string) => (type === "registry:lib" ? "@/lib/" : "@/components/ui/");
const withoutExtension = (target: string) => target.replace(SOURCE, "");

function parseSource(file: CopySource): Node {
  return parse(file.content, { sourceType: "module", plugins: parserPlugins(file.target), errorRecovery: true, attachComment: false }) as unknown as Node;
}

function children(node: Node): [string, Node][] {
  const out: [string, Node][] = [];
  for (const key of Object.keys(node)) {
    if (key === "loc" || key === "comments" || key === "extra") continue;
    const value = node[key];
    if (Array.isArray(value)) {
      for (const v of value) if (v && typeof v.type === "string") out.push([key, v]);
    } else if (value && typeof value === "object" && typeof value.type === "string") out.push([key, value]);
  }
  return out;
}

/** Names a module declares at its top level: functions, classes, variables, interfaces, type aliases and enums. */
function declaredNames(ast: Node): string[] {
  const names: string[] = [];
  for (const statement of ast.program.body as Node[]) {
    const declaration: Node | undefined = statement.type === "ExportNamedDeclaration" || statement.type === "ExportDefaultDeclaration" ? statement.declaration : statement;
    if (!declaration) continue;
    if (declaration.type === "VariableDeclaration") {
      for (const d of declaration.declarations as Node[]) if (d.id.type === "Identifier") names.push(d.id.name);
    } else if (/^(FunctionDeclaration|ClassDeclaration|TSInterfaceDeclaration|TSTypeAliasDeclaration|TSEnumDeclaration|TSDeclareFunction)$/.test(declaration.type) && declaration.id?.type === "Identifier") {
      names.push(declaration.id.name);
    }
  }
  return names;
}

/** A property name, a JSX attribute or tag, a label: an identifier in these places names no binding. */
function namesNoBinding(node: Node, parent: Node, key: string): boolean {
  switch (parent.type) {
    case "MemberExpression":
    case "OptionalMemberExpression":
      return key === "property" && !parent.computed;
    case "ObjectProperty":
    case "ObjectMethod":
    case "ClassMethod":
    case "ClassProperty":
    case "ClassAccessorProperty":
    case "TSPropertySignature":
    case "TSMethodSignature":
      return key === "key" && !parent.computed;
    case "TSEnumMember":
      return key === "id";
    case "TSQualifiedName":
      return key === "right";
    case "JSXMemberExpression":
      return key === "property";
    case "JSXAttribute":
    case "JSXNamespacedName":
      return key === "name" || key === "namespace";
    case "JSXOpeningElement":
    case "JSXClosingElement":
      // <button> is the HTML element, whatever the module calls its own bindings.
      return node.type === "JSXIdentifier" && /^[a-z]/.test(node.name);
    case "LabeledStatement":
    case "BreakStatement":
    case "ContinueStatement":
    case "TSNamedTupleMember":
      return key === "label";
    case "MetaProperty":
      return true;
    default:
      return false;
  }
}

export interface RenamedComponent {
  /** The files under their new paths, with their new content. */
  files: CopySource[];
  /** Identifier → its new name, for every name the copy renamed. */
  identifiers: Record<string, string>;
}

/**
 * Rename a component across its files. Read from the syntax tree, so only names are touched:
 *
 * - the names its modules declare at the top level that start with the component's name, wherever they are
 *   used, and the same names where another of its files imports them;
 * - import paths between its own files, by alias or relative;
 * - `data-slot` values that are the name or start with it, and selectors on those slots (`data-[slot=card-header]`);
 * - a `displayName`, and the last part of its stories' title.
 *
 * Comments and other text are left as written: `Button` and `Card` are ordinary words, and the author
 * rewrites the prose anyway. A name from another module (`import { Button as BaseButton } from "@base-ui/react/button"`)
 * is not the component's and keeps its name.
 */
export function renameComponent(sources: CopySource[], from: string, to: string): RenamedComponent {
  const m = coreMessages().install;
  const parsed = sources.map((file) => ({ file, target: renameTarget(file.target, from, to), ast: SOURCE.test(file.target) ? parseSource(file) : undefined }));

  // Own modules, as another file names them: "@/components/ui/button" → "@/components/ui/status-button".
  const modules = new Map<string, string>();
  const specs = (file: CopySource, target: string) => {
    const out = [[withoutExtension(file.target), withoutExtension(target)]];
    if (/\/index$/.test(out[0][0])) out.push([out[0][0].replace(/\/index$/, ""), out[0][1].replace(/\/index$/, "")]);
    return out;
  };
  for (const { file, target } of parsed) for (const [before, after] of specs(file, target)) modules.set(aliasOf(file.type) + before, aliasOf(file.type) + after);
  /** What an import source inside `file` becomes, or undefined when it is not one of the component's own files. */
  const ownModule = (source: string, file: CopySource, target: string): string | undefined => {
    if (modules.has(source)) return modules.get(source);
    if (!source.startsWith(".")) return undefined;
    const resolved = posix.normalize(posix.join(posix.dirname(file.target), source));
    for (const other of parsed) {
      if (other.file.type === "registry:lib" !== (file.type === "registry:lib")) continue;
      for (const [before, after] of specs(other.file, other.target)) {
        if (before !== resolved) continue;
        const relative = posix.relative(posix.dirname(target), after);
        return relative.startsWith(".") ? relative : `./${relative}`;
      }
    }
    return undefined;
  };

  // Names the component's modules declare, and the slots it marks.
  const identifiers = new Map<string, string>();
  const slots = new Map<string, string>();
  for (const { file, ast } of parsed) {
    if (!ast) continue;
    if (file.type !== "registry:example") {
      for (const name of declaredNames(ast)) {
        const renamed = renameIdentifier(name, from, to);
        if (renamed) identifiers.set(name, renamed);
      }
    }
    const collectSlots = (node: Node) => {
      if (node.type === "JSXAttribute" && node.name.name === "data-slot" && node.value?.type === "StringLiteral") {
        const slot: string = node.value.value;
        if (slot === from || slot.startsWith(`${from}-`)) slots.set(slot, to + slot.slice(from.length));
      }
      for (const [, child] of children(node)) collectSlots(child);
    };
    collectSlots(ast);
  }
  const slotSelectors = [...slots].map(([before, after]) => [new RegExp(`(?<![\\w-])((?:data-)?slot[~|^$*]?=["']?)${escape(before)}(?![\\w-])`, "g"), `$1${after}`] as const);
  const inText = (text: string) => slotSelectors.reduce((t, [re, by]) => t.replace(re, by), text);

  const files = parsed.map(({ file, target, ast }) => {
    if (!ast) return { ...file, target };
    const code = file.content;
    const edits: { start: number; end: number; text: string }[] = [];
    const edit = (start: number, end: number, text: string): void => void edits.push({ start, end, text });
    const quoted = (node: Node, value: string) => edit(node.start, node.end, code[node.start] + value + code[node.start]);

    // What this file renames: the matching names it declares itself, and the names it imports from the component's own files.
    const names = new Map<string, string>();
    for (const name of declaredNames(ast)) {
      const renamed = identifiers.get(name) ?? renameIdentifier(name, from, to);
      if (renamed) names.set(name, renamed);
    }
    for (const statement of ast.program.body as Node[]) {
      if (statement.type !== "ImportDeclaration" || ownModule(statement.source.value, file, target) === undefined) continue;
      for (const spec of statement.specifiers as Node[]) {
        if (spec.type === "ImportSpecifier" && spec.imported.type === "Identifier" && spec.local.name === spec.imported.name && identifiers.has(spec.imported.name)) {
          names.set(spec.imported.name, identifiers.get(spec.imported.name)!);
        }
      }
    }

    /** Every name the file binds or reads, to see that a new name is free. */
    const used = new Set<string>();
    const rename = (node: Node, by: Map<string, string> = names) => {
      const renamed = by.get(node.name);
      // An identifier's range runs over its type annotation; the name is its first characters.
      if (renamed && code.startsWith(node.name, node.start)) edit(node.start, node.start + node.name.length, renamed);
    };

    const walk = (node: Node, parent?: Node, key = ""): void => {
      switch (node.type) {
        case "ImportDeclaration":
        case "ExportNamedDeclaration":
        case "ExportAllDeclaration": {
          // Another module's names are not the component's: `import { Button as BaseButton } from "@base-ui/react/button"` stays.
          const moved = node.source ? ownModule(node.source.value, file, target) : undefined;
          if (moved !== undefined) quoted(node.source, moved);
          for (const spec of (node.specifiers ?? []) as Node[]) {
            if (node.type === "ImportDeclaration") used.add(spec.local.name);
            // `{ Button }` is one token for both names; `{ Button as B }` renames the module's name and keeps B.
            if (spec.type === "ImportSpecifier" && moved !== undefined && spec.imported.type === "Identifier") rename(spec.imported, identifiers);
            if (spec.type === "ExportSpecifier" && spec.local.type === "Identifier") {
              if (!node.source) rename(spec.local);
              else if (moved !== undefined) rename(spec.local, identifiers);
            }
          }
          if (node.declaration) walk(node.declaration, node, "declaration");
          return;
        }
        case "Identifier":
        case "JSXIdentifier":
          if (parent && namesNoBinding(node, parent, key)) return;
          used.add(node.name);
          rename(node);
          break;
        case "ObjectProperty":
          // { button } is { button: button }: once the binding is renamed the key has to be written out.
          if (node.shorthand && !node.computed && node.key.type === "Identifier" && names.has(node.key.name)) {
            edit(node.start, node.start, `${node.key.name}: `);
            return walk(node.value, node, "value");
          }
          break;
        case "JSXAttribute":
          if (node.name.name === "data-slot" && node.value?.type === "StringLiteral" && slots.has(node.value.value)) return quoted(node.value, slots.get(node.value.value)!);
          break;
        case "AssignmentExpression":
          // Button.displayName = "Button"
          if (node.left.type === "MemberExpression" && !node.left.computed && node.left.property.name === "displayName" && node.right.type === "StringLiteral" && names.has(node.right.value)) {
            quoted(node.right, names.get(node.right.value)!);
            return walk(node.left, node, "left");
          }
          break;
        case "StringLiteral": {
          // vi.mock("@/components/ui/button"), import("./button")
          const moved = modules.has(node.value) || parent?.type === "ImportExpression" || parent?.type === "CallExpression" ? ownModule(node.value, file, target) : undefined;
          if (moved !== undefined) return quoted(node, moved);
          const raw = code.slice(node.start + 1, node.end - 1);
          if (inText(raw) !== raw) quoted(node, inText(raw));
          return;
        }
        case "TemplateElement": {
          const raw = code.slice(node.start, node.end);
          if (inText(raw) !== raw) edit(node.start, node.end, inText(raw));
          return;
        }
      }
      for (const [childKey, child] of children(node)) walk(child, node, childKey);
    };
    walk(ast);

    // Stories: "Actions/Button" → "Actions/Status Button", so the copy's stories do not sit on the original's.
    if (file.type === "registry:example") {
      const unwrap = (n: Node | undefined): Node | undefined => (n && /^TS(Satisfies|As)Expression$/.test(n.type) ? unwrap(n.expression) : n);
      const body = ast.program.body as Node[];
      let meta = unwrap(body.find((s) => s.type === "ExportDefaultDeclaration")?.declaration);
      if (meta?.type === "Identifier") {
        const name: string = meta.name;
        meta = unwrap(body.flatMap((s) => (s.type === "VariableDeclaration" ? (s.declarations as Node[]) : [])).find((d) => d.id.type === "Identifier" && d.id.name === name)?.init);
      }
      const title: Node | undefined = meta?.type === "ObjectExpression" ? (meta.properties as Node[]).find((p) => p.type === "ObjectProperty" && !p.computed && (p.key.name ?? p.key.value) === "title")?.value : undefined;
      if (title?.type === "StringLiteral") {
        const raw = code.slice(title.start + 1, title.end - 1);
        quoted(title, raw.slice(0, raw.lastIndexOf("/") + 1) + titleCase(to));
      }
    }

    // A new name the file already uses for something else would join two bindings into one.
    for (const [before, after] of names) if (used.has(after) && !names.has(after)) throw new Error(m.copyNameInUse(after, file.target, before));

    let out = "";
    let at = 0;
    // An insertion (`button: `) goes before the replacement that starts at the same place.
    for (const e of edits.sort((x, y) => x.start - y.start || x.end - y.end)) {
      if (e.start < at) continue;
      out += code.slice(at, e.start) + e.text;
      at = e.end;
    }
    return { ...file, target, content: out + code.slice(at) };
  });
  return { files, identifiers: Object.fromEntries(identifiers) };
}

export interface CopyComponentResult {
  name: string;
  from: string;
  /** The registry version the copy was taken from. */
  version: string;
  /** Project-relative paths written. */
  files: string[];
  /** What the copy exports, under its new names where they carried the component's. */
  exports: string[];
  /**
   * What installing the component's registry dependencies did. `dependencies` lists the npm packages still to
   * install, the copy's own included.
   */
  dependencies: InstallResult;
}

/** Copy the component `from` into the project as the product's own component `name`. */
export function copyComponent(config: ResolvedConfig, from: string, name: string, options: { overwrite?: boolean } = {}): CopyComponentResult {
  const m = coreMessages().install;
  const index = readRegistryIndex(config.components.registry);
  const entry = index.items.find((i) => i.name === from);
  if (!entry) {
    if (index.templates?.some((i) => i.name === from)) throw new Error(m.copyTemplate(from));
    if (index.recipes?.some((i) => i.name === from)) throw new Error(m.copyRecipe(from));
    if (index.effects?.some((i) => i.name === from)) throw new Error(m.copyEffect(from));
    throw new Error(m.copyUnknown(from, index.items.map((i) => i.name).join(", ")));
  }
  if (!NAME.test(name)) throw new Error(m.copyBadName(name));
  if (name === from) throw new Error(m.copySameName(from));
  const taken = [...index.items, ...(index.templates ?? []), ...(index.effects ?? []), ...(index.recipes ?? [])].some((i) => i.name === name);
  if (taken) throw new Error(m.copyNameTaken(name));

  const impl = config.components.primitives;
  if (!entry.implementations[impl]) throw new Error(`"${from}" has no ${impl} implementation in registry v${index.version}`);
  const item = readRegistryItem(config.components.registry, index.version, impl, from);
  // utils, effects, motion-base: code that components share. There is one of each, and nothing to start a one-off from.
  if (item.type !== "registry:ui") throw new Error(m.copyLib(from));

  const sources = item.files.map((f) => ({ target: f.target, type: f.type, content: f.content.replace(/\r\n/g, "\n") }));
  // A file that keeps its path would be written over the original's.
  const kept = sources.find((f) => renameTarget(f.target, from, name) === f.target);
  if (kept) throw new Error(m.copyKeepsPath(from, kept.target));
  const renamed = renameComponent(sources, from, name);
  const files = renamed.files.map((f) => ({ ...f, rel: installTarget(config, item.type, f.type, f.target) }));
  // Nothing is written, not even a dependency, when a file is in the way.
  const inTheWay = files.filter((f) => existsSync(join(config.root, f.rel)));
  if (inTheWay.length && !options.overwrite) throw new Error(m.copyInTheWay(inTheWay.map((f) => f.rel).join(", ")));

  const dependencies: InstallResult = item.registryDependencies.length ? installComponents(config, item.registryDependencies) : { installed: [], skipped: [], dependencies: [] };
  dependencies.dependencies = missingDependencies(config.root, [...new Set([...item.dependencies, ...dependencies.dependencies])]);

  const header = copyLine({ name, from, version: index.version, implementation: impl }, "component");
  const written: string[] = [];
  for (const f of files) {
    let body = rewriteImports(f.content, config);
    if (config.rsc && item.meta.pottery.client && f.type === "registry:ui" && !body.startsWith('"use client"')) body = `"use client";\n\n${body}`;
    const abs = join(config.root, f.rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileAtomic(abs, canCarryProvenance(f.rel) ? `${header}\n${body}` : body);
    written.push(toPosix(f.rel));
  }
  const exports = (item.meta.pottery.exports ?? []).map((e) => renamed.identifiers[e] ?? e);
  return { name, from, version: index.version, files: written, exports, dependencies };
}
