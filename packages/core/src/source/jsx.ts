/**
 * Source-level JSX helpers for the dashboard's inspect mode: tag design-system usages with their
 * location, read an element's props back, rewrite literal props in place, and read a component's
 * prop types into a schema the editor can render.
 */
import { parse } from "@babel/parser";
import { coreMessages } from "../i18n/index.js";

// Babel's AST is walked generically; a loose node type keeps the walker short.
type Node = { type: string; loc?: { start: { line: number; column: number }; end: { line: number; column: number } }; start?: number | null; end?: number | null; [key: string]: any };

export type PropValue = string | number | boolean | null;

/**
 * A file that does not parse (often one mid-edit) is a conflict the user resolves in the editor, not a
 * server error. Writes also refuse a file Babel only recovered from: offsets in a recovered AST are not
 * trustworthy enough to splice text at.
 */
function parseTsx(code: string, purpose: "read" | "write" = "read"): Node {
  let ast: Node;
  try {
    ast = parse(code, { sourceType: "module", plugins: ["jsx", "typescript"], errorRecovery: true }) as unknown as Node;
  } catch (error) {
    throw new SourceEditError(coreMessages().source.unreadable(error instanceof Error ? error.message : String(error)));
  }
  const errors = (ast.errors ?? []) as Error[];
  if (purpose === "write" && errors.length) {
    throw new SourceEditError(coreMessages().source.notWritten(errors[0].message));
  }
  return ast;
}

function walk(node: unknown, visit: (n: Node) => void): void {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  const n = node as Node;
  if (typeof n.type !== "string") return;
  visit(n);
  for (const [key, value] of Object.entries(n)) {
    if (key === "loc" || key === "leadingComments" || key === "trailingComments" || key === "innerComments" || key === "extra") continue;
    if (value && typeof value === "object") walk(value, visit);
  }
}

export class SourceEditError extends Error {}

// --- Tagging ------------------------------------------------------------------------------------

export interface JsxUsage {
  /** Offset right after the tag name, where attributes can be inserted. */
  insertAt: number;
  /** 1-based line and column of the opening `<`. */
  line: number;
  column: number;
  /** Tag as written: `Button`, `Tabs.List`. */
  name: string;
  /** Component module the tag was imported from, e.g. `button`. */
  module: string;
}

/**
 * JSX elements whose tag was imported from the components dir. `moduleOf` maps an import specifier to
 * the component module name (`@/components/ui/button` → `button`) or undefined for other imports.
 */
export function findUiUsages(code: string, moduleOf: (specifier: string) => string | undefined): JsxUsage[] {
  const ast = parseTsx(code);
  const locals = new Map<string, string>();
  for (const stmt of ast.program.body as Node[]) {
    if (stmt.type !== "ImportDeclaration" || stmt.importKind === "type") continue;
    const module = moduleOf(stmt.source.value);
    if (!module) continue;
    for (const s of stmt.specifiers as Node[]) if (s.importKind !== "type") locals.set(s.local.name, module);
  }
  if (!locals.size) return [];
  const out: JsxUsage[] = [];
  walk(ast, (n) => {
    if (n.type !== "JSXOpeningElement") return;
    const tag = n.name as Node;
    const root = tag.type === "JSXIdentifier" ? tag.name : tag.type === "JSXMemberExpression" ? rootOf(tag) : undefined;
    const module = root ? locals.get(root) : undefined;
    if (!module) return;
    const nameEnd = (n.typeArguments ?? n.typeParameters ?? tag).end as number;
    out.push({ insertAt: nameEnd, line: n.loc!.start.line, column: n.loc!.start.column + 1, name: jsxName(tag), module });
  });
  return out;
}

function rootOf(tag: Node): string | undefined {
  let t = tag;
  while (t.type === "JSXMemberExpression") t = t.object;
  return t.type === "JSXIdentifier" ? t.name : undefined;
}

function jsxName(tag: Node): string {
  if (tag.type === "JSXIdentifier") return tag.name;
  if (tag.type === "JSXMemberExpression") return `${jsxName(tag.object)}.${tag.property.name}`;
  if (tag.type === "JSXNamespacedName") return `${tag.namespace.name}:${tag.name.name}`;
  return "?";
}

// --- Reading ------------------------------------------------------------------------------------

export interface JsxAttribute {
  name: string;
  /** literal: a value Pottery can rewrite. expression: computed in code. spread: `{...props}`. */
  kind: "literal" | "expression" | "spread";
  value?: PropValue;
  points?: Record<string, string | number>;
  /** Source text of the value, for display. */
  source: string;
}

export interface JsxElementInfo {
  /** Resolve the schema by the original named export. Writes still target the local tag. */
  exportName?: string;
  name: string;
  line: number;
  column: number;
  /** Last line of the opening tag; drift findings in [line, endLine] belong to this element. */
  endLine: number;
  attributes: JsxAttribute[];
}

function literalOf(expr: Node | null | undefined): { ok: true; value: PropValue } | { ok: false } {
  if (!expr) return { ok: true, value: true };
  switch (expr.type) {
    case "StringLiteral":
      return { ok: true, value: expr.value };
    case "NumericLiteral":
      return { ok: true, value: expr.value };
    case "BooleanLiteral":
      return { ok: true, value: expr.value };
    case "NullLiteral":
      return { ok: true, value: null };
    case "TemplateLiteral":
      return expr.expressions.length ? { ok: false } : { ok: true, value: expr.quasis.map((q: Node) => q.value.cooked).join("") };
    case "UnaryExpression":
      return expr.operator === "-" && expr.argument.type === "NumericLiteral" ? { ok: true, value: -expr.argument.value } : { ok: false };
    case "JSXExpressionContainer":
      return literalOf(expr.expression);
    default:
      return { ok: false };
  }
}

function findOpening(ast: Node, line: number, column: number): { opening: Node; element: Node } | undefined {
  let found: { opening: Node; element: Node } | undefined;
  walk(ast, (n) => {
    if (found || n.type !== "JSXElement") return;
    const o = n.openingElement as Node;
    if (o.loc!.start.line === line && o.loc!.start.column + 1 === column) found = { opening: o, element: n };
  });
  return found;
}

/** Children as editable text: plain text, or a single string literal in braces. `span` is the editable range. */
function childrenText(element: Node, code: string): (JsxAttribute & { span: [number, number] }) | undefined {
  const kids = (element.children as Node[]).filter((c) => !(c.type === "JSXText" && !c.value.trim()));
  if (!kids.length) return undefined;
  const first = kids[0];
  const span: [number, number] = [first.start!, kids[kids.length - 1].end!];
  const source = code.slice(span[0], span[1]);
  if (kids.length === 1 && first.type === "JSXText") {
    const raw = code.slice(first.start!, first.end!);
    const lead = raw.length - raw.trimStart().length;
    const trail = raw.length - raw.trimEnd().length;
    return { name: "children", kind: "literal", value: decodeEntities(raw.trim().replace(/\s+/g, " ")), source: raw.trim(), span: [first.start! + lead, first.end! - trail] };
  }
  if (kids.length === 1 && first.type === "JSXExpressionContainer") {
    const lit = literalOf(first.expression);
    if (lit.ok && typeof lit.value === "string") return { name: "children", kind: "literal", value: lit.value, source, span };
  }
  return { name: "children", kind: "expression", source, span };
}

const slotKey = (name: string) => /^[A-Za-z][A-Za-z0-9_-]*$/.test(name) && !Object.hasOwn(Object.prototype, name);

// Accept only plain maps of literal strings. Leave spreads, computed keys, duplicate keys,
// inline comments and expressions intact for manual editing.
function readSlots(opening: Node, code: string): Map<string, string> | undefined {
  const attrs = opening.attributes as Node[];
  if (attrs.some(a => a.type === "JSXSpreadAttribute")) return;
  const named = attrs.filter(a => a.name?.name === "classNames");
  const slots = new Map<string, string>();
  if (!named.length) return slots;
  const value = named[0].value;
  if (named.length !== 1 || value?.expression?.type !== "ObjectExpression" ||
      /\/\*|\/\//.test(code.slice(value.start, value.end))) return;
  for (const item of value.expression.properties as Node[]) {
    const key = propKey(item);
    if (!key || !slotKey(key) || slots.has(key) || item.value.type !== "StringLiteral") return;
    slots.set(key, item.value.value);
  }
  return slots;
}

const point = (key: string) => key === "base" || key === "md" || key === "lg";

// Keep the original expression for other consumers. Only an explicit Responsive<T>
// declaration in the installed component enables the breakpoint editor.
function readPoints(value: Node, source: string) {
  if (value?.expression?.type !== "ObjectExpression" || /\/\*|\/\//.test(source)) return;
  const points: Record<string, string | number> = {};
  for (const item of value.expression.properties as Node[]) {
    const key = propKey(item);
    if (!key || !point(key) || Object.hasOwn(points, key) ||
        !["NumericLiteral", "StringLiteral"].includes(item.value.type)) return;
    points[key] = item.value.value;
  }
  return points;
}

export function readJsxElement(code: string, line: number, column: number): JsxElementInfo | undefined {
  const ast = parseTsx(code);
  const hit = findOpening(ast, line, column);
  if (!hit) return undefined;
  const { opening, element } = hit;
  const attributes: JsxAttribute[] = [];
  for (const a of opening.attributes as Node[]) {
    if (a.type === "JSXSpreadAttribute") {
      attributes.push({ name: "...", kind: "spread", source: code.slice(a.start!, a.end!) });
      continue;
    }
    const name = a.name.type === "JSXNamespacedName" ? `${a.name.namespace.name}:${a.name.name.name}` : a.name.name;
    if (name.startsWith("data-pottery-")) continue;
    if (name === "classNames") {
      const slots = readSlots(opening, code);
      if (slots) {
        for (const [key, value] of slots) attributes.push({ name: "classNames." + key, kind: "literal", value, source: JSON.stringify(value) });
        continue;
      }
    }
    const lit = literalOf(a.value);
    const source = a.value ? code.slice(a.value.start!, a.value.end!) : "true";
    const points = readPoints(a.value, source);
    attributes.push(lit.ok ? { name, kind: "literal", value: lit.value, source } : { name, kind: "expression", source, ...(points && { points }) });
  }
  const kids = childrenText(element, code);
  if (kids) attributes.push({ name: kids.name, kind: kids.kind, value: kids.value, source: kids.source });
  const name = jsxName(opening.name);
  const info: JsxElementInfo = { name, line, column, endLine: opening.loc!.end.line, attributes };
  for (const stmt of ast.program.body as Node[]) {
    if (stmt.type !== "ImportDeclaration" || stmt.importKind === "type") continue;
    const spec = stmt.specifiers.find((s: Node) => s.type === "ImportSpecifier" && s.importKind !== "type" && s.local.name === name);
    if (spec?.imported.name && spec.imported.name !== name) info.exportName = spec.imported.name;
  }
  return info;
}

// --- Writing ------------------------------------------------------------------------------------

interface Edit {
  start: number;
  end: number;
  text: string;
}

function applyEdits(code: string, edits: Edit[]): string {
  // Removing neighbours yields overlapping deletions ([a.start, b.start) and [a.end, b.end)); merge
  // them so the second never applies to text the first already removed.
  const sorted = [...edits].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: Edit[] = [];
  for (const e of sorted) {
    const last = merged[merged.length - 1];
    if (last && e.start < last.end && !e.text && !last.text) last.end = Math.max(last.end, e.end);
    else merged.push({ ...e });
  }
  let out = code;
  for (const e of merged.reverse()) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out;
}

/** JSX text as React renders it: entities decoded. */
function decodeEntities(text: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      // fromCodePoint throws above U+10FFFF; lone surrogates are not text. Keep such entities as written.
      const valid = code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff);
      return valid ? String.fromCodePoint(code) : m;
    }
    return named[e.toLowerCase()] ?? m;
  });
}

function formatAttribute(key: string, value: Exclude<PropValue, null>): string {
  if (value === true) return key;
  if (typeof value === "string" && !/["&\n\\{}]/.test(value)) return `${key}="${value}"`;
  return `${key}={${JSON.stringify(value)}}`;
}

function formatChildren(value: string): string {
  // Plain JSX text cannot hold braces, angle brackets, entities or line breaks as typed; a string
  // expression keeps them exactly.
  return /[{}<>&\r\n]/.test(value) || value !== value.trim() ? `{${JSON.stringify(value)}}` : value;
}

/**
 * Rewrite literal props of the element whose `<` is at line:column. `null` removes the prop so the
 * component default applies. Props computed in code are refused rather than overwritten.
 */
export function setJsxProps(code: string, line: number, column: number, expectedName: string, props: Record<string, PropValue>, schema: PropSchema[] = []): string {
  const ast = parseTsx(code, "write");
  const hit = findOpening(ast, line, column);
  if (!hit) throw new SourceEditError(coreMessages().source.elementNotFound(line, column));
  const { opening, element } = hit;
  const name = jsxName(opening.name);
  if (name !== expectedName) throw new SourceEditError(coreMessages().source.elementMismatch(line, column, expectedName, name));

  const edits: Edit[] = [];
  const attrs = (opening.attributes as Node[]).filter((a) => a.type === "JSXAttribute");
  const lastAttr = (opening.attributes as Node[])[opening.attributes.length - 1];
  const insertAt = (lastAttr ?? opening.typeArguments ?? opening.typeParameters ?? opening.name).end as number;
  const additions: string[] = [];

  const responsive = new Set(Object.keys(props).filter(k => k.includes(".") && !k.startsWith("classNames.")).map(k => k.split(".")[0]));
  for (const key of responsive) {
    const field = schema.find(s => s.responsive && s.name === key);
    const named = attrs.filter(a => a.name.name === key);
    const existing = named[0];
    const source = existing ? code.slice(existing.start!, existing.end!) : "";
    const conflict = () => new SourceEditError(coreMessages().source.computedProp(key, source || expectedName));
    if (!field?.options || named.length > 1 || attrs.length !== opening.attributes.length ||
        Object.hasOwn(props, key) || /\/\*|\/\//.test(source)) throw conflict();
    const valid = (v: PropValue) => typeof v === (field.numeric || field.numericOptions?.includes(String(v)) ? "number" : "string") && field.options!.includes(String(v));
    const map = readPoints(existing?.value, source);
    const values = map ?? {};
    if (existing && !map) {
      const lit = literalOf(existing.value);
      // A numeric containerSpan is a preset, not the base track count.
      if (key === "containerSpan" || !lit.ok) throw conflict();
      if (field.scalarFallback === undefined || lit.value !== field.scalarFallback) {
        if (!valid(lit.value)) throw conflict();
        values.base = lit.value as string | number;
      }
    }
    if (!Object.values(values).every(valid)) throw conflict();
    for (const [name, v] of Object.entries(props)) {
      if (!name.startsWith(key + ".")) continue;
      const at = name.slice(key.length + 1);
      if (!point(at) || (v !== null && !valid(v))) throw conflict();
      if (v === null) delete values[at];
      else values[at] = v as string | number;
    }
    const text = !Object.keys(values).length ? ""
      : !map && key !== "containerSpan" && Object.keys(values).length === 1 && values.base !== undefined
        ? formatAttribute(key, values.base) : key + "={" + JSON.stringify(values) + "}";
    if (existing) {
      let start = existing.start!;
      if (!text) while (start > 0 && /\s/.test(code[start - 1])) start--;
      edits.push({ start, end: existing.end!, text });
    } else if (text) additions.push(text);
  }

  const slotEdits = Object.entries(props).filter(([key]) => key.startsWith("classNames."));
  if (slotEdits.length) {
    const existing = attrs.find(a => a.name.name === "classNames");
    const slots = readSlots(opening, code);
    if (!slots || Object.hasOwn(props, "classNames")) throw new SourceEditError(coreMessages().source.computedProp("classNames", expectedName));
    for (const [field, value] of slotEdits) {
      const key = field.slice("classNames.".length);
      if (!slotKey(key) || (value !== null && typeof value !== "string")) {
        throw new SourceEditError(coreMessages().source.computedProp(field, expectedName));
      }
      if (value === null) slots.delete(key);
      else slots.set(key, value);
    }
    const text = slots.size ? "classNames={" + JSON.stringify(Object.fromEntries(slots)) + "}" : "";
    if (existing) edits.push({ start: existing.start!, end: existing.end!, text });
    else if (text) additions.push(text);
  }

  for (const [key, value] of Object.entries(props)) {
    if (key.includes(".")) continue;
    if (key === "children" && !opening.selfClosing) {
      const kids = childrenText(element, code);
      if (kids?.kind === "expression") throw new SourceEditError(coreMessages().source.computedChildren);
      const text = value === null ? "" : formatChildren(String(value));
      const [start, end] = kids?.span ?? [opening.end as number, element.closingElement.start as number];
      edits.push({ start, end, text });
      continue;
    }
    const existing = attrs.find((a) => a.name.type === "JSXIdentifier" && a.name.name === key);
    if (existing) {
      if (!literalOf(existing.value).ok) throw new SourceEditError(coreMessages().source.computedProp(key, code.slice(existing.value.start, existing.value.end)));
      if (value === null) {
        // Take the whitespace before the attribute with it.
        let start = existing.start as number;
        while (start > 0 && /\s/.test(code[start - 1])) start--;
        edits.push({ start, end: existing.end as number, text: "" });
      } else edits.push({ start: existing.start as number, end: existing.end as number, text: formatAttribute(key, value) });
    } else if (value !== null) additions.push(formatAttribute(key, value));
  }
  if (additions.length) {
    // Attributes after a spread override it, so new props go last.
    edits.push({ start: insertAt, end: insertAt, text: ` ${additions.join(" ")}` });
  }
  return applyEdits(code, edits);
}

function unwrap(expr: Node): Node {
  let e = expr;
  while (e && (e.type === "TSSatisfiesExpression" || e.type === "TSAsExpression" || e.type === "ParenthesizedExpression")) e = e.expression;
  return e;
}

function propKey(p: Node): string | undefined {
  if (p.type !== "ObjectProperty" || p.computed) return undefined;
  return p.key.type === "Identifier" ? p.key.name : p.key.type === "StringLiteral" ? p.key.value : undefined;
}

const formatJs = (v: Exclude<PropValue, null>) => JSON.stringify(v);
const safeKey = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));

function storyObject(ast: Node, story: string): Node | undefined {
  for (const stmt of ast.program.body as Node[]) {
    if (stmt.type !== "ExportNamedDeclaration" || stmt.declaration?.type !== "VariableDeclaration") continue;
    for (const d of stmt.declaration.declarations as Node[]) if (d.id.name === story && d.init) return unwrap(d.init);
  }
  return undefined;
}

/** A CSF story's own `args`, as attributes: literal values can be rewritten by `setStoryArgs`. */
export function readStoryArgs(code: string, story: string): JsxAttribute[] | undefined {
  const obj = storyObject(parseTsx(code), story);
  if (!obj || obj.type !== "ObjectExpression") return undefined;
  const argsProp = (obj.properties as Node[]).find((p) => propKey(p) === "args");
  if (!argsProp) return [];
  const args = unwrap(argsProp.value);
  if (args.type !== "ObjectExpression") return [];
  return (args.properties as Node[]).flatMap((p): JsxAttribute[] => {
    const key = propKey(p);
    if (!key) return [];
    const lit = literalOf(p.value);
    const source = code.slice(p.value.start, p.value.end);
    return [lit.ok ? { name: key, kind: "literal", value: lit.value, source } : { name: key, kind: "expression", source }];
  });
}

/** Rewrite `export const <story> = { args: { … } }` in a CSF file. `null` removes the arg. */
export function setStoryArgs(code: string, story: string, props: Record<string, PropValue>): string {
  const obj = storyObject(parseTsx(code, "write"), story);
  if (!obj || obj.type !== "ObjectExpression") throw new SourceEditError(coreMessages().source.storyNotFound(story));
  const argsProp = (obj.properties as Node[]).find((p) => propKey(p) === "args");
  const edits: Edit[] = [];
  if (!argsProp) {
    const entries = Object.entries(props).filter(([, v]) => v !== null) as [string, Exclude<PropValue, null>][];
    if (!entries.length) return code;
    const text = `args: { ${entries.map(([k, v]) => `${safeKey(k)}: ${formatJs(v)}`).join(", ")} }`;
    // Last, so it wins over a spread such as { ...Primary, name: "Big" }.
    const members = obj.properties as Node[];
    const last = members[members.length - 1];
    edits.push(last ? { start: last.end as number, end: last.end as number, text: `, ${text}` } : { start: (obj.start as number) + 1, end: (obj.end as number) - 1, text: ` ${text} ` });
    return applyEdits(code, edits);
  }
  const args = unwrap(argsProp.value);
  if (args.type !== "ObjectExpression") throw new SourceEditError(coreMessages().source.argsNotLiteral);
  const list = args.properties as Node[];
  const additions: string[] = [];
  const removed = new Set<number>();
  for (const [key, value] of Object.entries(props)) {
    const i = list.findIndex((p) => propKey(p) === key);
    if (i < 0) {
      if (value !== null) additions.push(`${safeKey(key)}: ${formatJs(value)}`);
      continue;
    }
    const p = list[i];
    if (value === null) removed.add(i);
    else {
      if (!literalOf(p.value).ok) throw new SourceEditError(coreMessages().source.computedArg(key));
      edits.push({ start: p.value.start as number, end: p.value.end as number, text: formatJs(value) });
    }
  }
  const inner = { start: (args.start as number) + 1, end: (args.end as number) - 1 };
  if (list.length && removed.size === list.length) {
    // Everything goes: the object keeps only what is added.
    return applyEdits(code, [{ ...inner, text: additions.length ? ` ${additions.join(", ")} ` : " " }]);
  }
  // Remove each run of neighbouring props together, taking the comma on the side where a kept prop is.
  for (let i = 0; i < list.length; i++) {
    if (!removed.has(i)) continue;
    let j = i;
    while (removed.has(j + 1)) j++;
    const next = list[j + 1];
    const prev = list[i - 1];
    edits.push(next ? { start: list[i].start as number, end: next.start as number, text: "" } : { start: prev.end as number, end: list[j].end as number, text: "" });
    i = j;
  }
  if (additions.length) {
    let lastKept = list.length - 1;
    while (removed.has(lastKept)) lastKept--;
    const last = list[lastKept];
    edits.push(last ? { start: last.end as number, end: last.end as number, text: `, ${additions.join(", ")}` } : { ...inner, text: ` ${additions.join(", ")} ` });
  }
  return applyEdits(code, edits);
}

// --- Prop schema --------------------------------------------------------------------------------

export interface PropSchema {
  responsive?: boolean;
  /** Literal breakpoint defaults selected by a boolean prop, such as Grid.container. */
  tracks?: { flag: string; on: Record<string, string | number>; off: Record<string, string | number> };
  numeric?: boolean;
  numericOptions?: string[];
  /** A scalar fallback such as gutter="auto" cannot appear inside the breakpoint map. */
  scalarFallback?: string;
  slots?: string[];
  name: string;
  type: "boolean" | "number" | "string" | "select" | "node" | "other";
  options?: string[];
  default?: PropValue;
  description?: string;
  /** Opt-in source facts for registry consumers. Absent for inferred fields such as className. */
  required?: boolean;
  declaration?: string;
}

// Read the scale from the installed utility, including project-specific tokens.
// No library code is executed, and a missing/custom utility remains opaque.
function layoutTypes(source: string) {
  const scales = new Map<string, string[]>();
  const types = new Map<string, string[]>();
  const body = parseTsx(source).program.body as Node[];
  for (const node of body) {
    if (node.type !== "VariableDeclaration" || node.kind !== "const") continue;
    for (const d of node.declarations) {
      if (d.id.name !== "classes" || !d.init) continue;
      const table = unwrap(d.init);
      if (table.type !== "ObjectExpression") continue;
      for (const item of table.properties) {
        const key = propKey(item);
        if (key && item.value.type === "ObjectExpression") scales.set(key, (item.value.properties as Node[]).map(propKey).filter((v): v is string => !!v));
      }
    }
  }
  for (const node of body) {
    const decl = node.declaration;
    if (decl?.type !== "TSTypeAliasDeclaration") continue;
    const type = decl.typeAnnotation;
    const scale = type.operator === "keyof" && type.typeAnnotation?.objectType?.typeName?.name === "Scale"
      ? scales.get(type.typeAnnotation.indexType?.literal?.value) : undefined;
    const choices = scale ?? literalStrings(type);
    if (choices.length) types.set(decl.id.name, choices);
  }
  return types;
}

/**
 * Read a component's declared props from its source: the first parameter's type (a local interface,
 * type alias or literal, following local `extends`, `Omit` and intersections), select options from
 * string unions and `keyof typeof <const object>`, and defaults from the parameter destructuring.
 * Props inherited from libraries are not visible here; the editor adds them from the live values.
 * With declarations, retain non-editable callbacks and the TypeScript spelling of each local field.
 */
export function extractPropsSchema(code: string, component: string, options: { declarations?: boolean; layoutSource?: string } = {}): PropSchema[] {
  const ast = parseTsx(code);
  const types = new Map<string, Node>();
  const aliases = new Map<string, Node>();
  const consts = new Map<string, Node>();
  let fn: Node | undefined;
  // A function's local types and values cannot define the module's public signature.
  for (const item of ast.program.body as Node[]) {
    const decl = item.type === "ExportNamedDeclaration" || item.type === "ExportDefaultDeclaration" ? item.declaration : item;
    if (!decl) continue;
    if (decl.type === "TSInterfaceDeclaration" || decl.type === "TSTypeAliasDeclaration") types.set(decl.id.name, decl);
    if (decl.type === "TSTypeAliasDeclaration" && !decl.typeParameters) aliases.set(decl.id.name, decl.typeAnnotation);
    if (decl.type === "FunctionDeclaration" && decl.id?.name === component) fn = decl;
    if (decl.type !== "VariableDeclaration") continue;
    for (const n of decl.declarations as Node[]) {
      if (n.id.type !== "Identifier" || !n.init) continue;
      const init = unwrap(n.init);
      if (decl.kind === "const") consts.set(n.id.name, init);
      if (n.id.name === component && (init.type === "ArrowFunctionExpression" || init.type === "FunctionExpression")) fn = init;
    }
  }
  const shadowed = (decl: Node | undefined) => {
    for (const param of decl?.typeParameters?.params ?? []) aliases.delete(param.name?.name ?? param.name);
  };
  shadowed(fn);
  const param = fn?.params?.[0] as Node | undefined;
  if (!param) return [];

  const defaults = new Map<string, PropValue>();
  const tracks = new Map<string, PropSchema["tracks"]>();
  if (param.type === "ObjectPattern") {
    for (const p of param.properties as Node[]) {
      const key = propKey(p);
      if (key && p.value?.type === "AssignmentPattern") {
        const lit = literalOf(p.value.right);
        if (lit.ok) defaults.set(key, lit.value);
        const expr = p.value.right;
        if (expr.type === "ConditionalExpression" && expr.test.type === "Identifier") {
          const source = code.slice(expr.start, expr.end);
          const on = readPoints({ type: "JSXExpressionContainer", expression: expr.consequent }, source);
          const off = readPoints({ type: "JSXExpressionContainer", expression: expr.alternate }, source);
          if (on && off) tracks.set(key, { flag: expr.test.name, on, off });
        }
      }
    }
  }

  const omitted = new Set<string>();
  const active = new Set<Node>();
  const cache = new Map<Node, Map<string, Node>>();
  const declaration = (m: Node) => m.start == null || m.end == null ? undefined :
    code.slice(m.start, m.end).trim().replace(/[,;]$/, "");
  const membersOf = (type?: Node): Map<string, Node> => {
    const result = new Map<string, Node>();
    if (!type || active.has(type)) return result;
    const saved = cache.get(type);
    if (saved) return saved;
    active.add(type);
    const merge = (source: Map<string, Node>) => {
      for (const [key, m] of source) if (!result.has(key)) result.set(key, m);
    };
    if (type.type === "TSTypeLiteral" || type.type === "TSInterfaceDeclaration") {
      for (const m of (type.members ?? type.body.body) as Node[]) {
        if (m.type !== "TSPropertySignature" && !(options.declarations && m.type === "TSMethodSignature")) continue;
        if (m.computed) continue;
        const key = m.key.type === "Identifier" ? m.key.name : m.key.type === "StringLiteral" ? m.key.value : undefined;
        if (key && !result.has(key)) result.set(key, m);
      }
      for (const base of type.extends ?? []) merge(membersOf(base));
    } else if (type.type === "TSIntersectionType") {
      for (const t of type.types as Node[]) merge(membersOf(t));
    } else if (type.type === "TSParenthesizedType") {
      merge(membersOf(type.typeAnnotation));
    } else if (type.type === "TSUnionType") {
      // Only identical fields across every branch are safe to edit without switching modes.
      // Never flatten discriminants or combine mutually exclusive value and callback props.
      const [first, ...others] = (type.types as Node[]).map(membersOf);
      for (const [key, m] of first ?? []) {
        if (others.every(branch => {
          const other = branch.get(key);
          return other && (other === m || (declaration(m) != null && declaration(other) === declaration(m)));
        })) result.set(key, m);
      }
    } else if (type.type === "TSTypeReference" || type.type === "TSInterfaceHeritage") {
      const ref = type.type === "TSTypeReference" ? type.typeName : type.expression;
      const name = ref.type === "Identifier" ? ref.name : undefined;
      const params = ((type.typeArguments ?? type.typeParameters)?.params ?? []) as Node[];
      if (name === "Omit" && params[0]) {
        merge(membersOf(params[0]));
        for (const key of literalStrings(params[1])) {
          result.delete(key);
          omitted.add(key);
        }
      } else if (name && types.has(name)) {
        const decl = types.get(name)!;
        shadowed(decl);
        merge(membersOf(decl.type === "TSInterfaceDeclaration" ? decl : decl.typeAnnotation));
      } else if (params[0] && !options.declarations) {
        // A component wrapper can change optionality. Avoid inferring declarations through it.
        merge(membersOf(params[0]));
      }
    }
    active.delete(type);
    cache.set(type, result);
    return result;
  };
  const members = membersOf(param.typeAnnotation?.typeAnnotation);

  // Parts typed as plain DOM or library props still take className when they destructure it.
  if (!members.has("className") && !omitted.has("className") && param.type === "ObjectPattern" && (param.properties as Node[]).some((p) => propKey(p) === "className")) {
    members.set("className", { type: "TSPropertySignature", key: { type: "Identifier", name: "className" }, typeAnnotation: { typeAnnotation: { type: "TSStringKeyword" } } });
  }

  const imports = new Map<string, string>();
  for (const item of ast.program.body as Node[]) {
    if (options.declarations || item.type !== "ImportDeclaration" || !/(?:^|\/)lib\/layout(?:\.js)?$/.test(item.source.value)) continue;
    for (const spec of item.specifiers) if (spec.imported?.name) imports.set(spec.local.name, spec.imported.name);
  }
  const layout = imports.size && options.layoutSource ? layoutTypes(options.layoutSource) : undefined;
  const out: PropSchema[] = [];
  for (const [name, m] of members) {
    const t = m.typeAnnotation?.typeAnnotation as Node | undefined;
    const args = (node?: Node) => (node?.typeArguments ?? node?.typeParameters)?.params ?? [];
    const record = t?.typeName?.name === "Partial" ? args(t)[0] : t;
    const slots = name === "classNames" && record?.typeName?.name === "Record" && args(record)[1]?.type === "TSStringKeyword"
      ? literalStrings(args(record)[0]).filter(slotKey) : [];
    const union: Node[] = t?.type === "TSUnionType" ? t.types : [];
    const auto = union.length === 2 && union.find(p => p.literal?.value === "auto");
    // A CSS string alternative does not invalidate editable preset maps.
    // Unrecognized literals still go through the read-only expression guard.
    const fluid = union.length === 2 && union.some(p => p.type === "TSStringKeyword");
    const target = auto ? union.find(p => p !== auto) : fluid ? union.find(p => imports.get(p.typeName?.name) === "Responsive") : t;
    const responsive = imports.get(target?.typeName?.name) === "Responsive";
    const param = responsive ? args(target)[0] : t;
    // Responsive<Token | (string & {})> retains preset controls. CSS literals
    // outside the preset list still go through the expression guard.
    const variants: Node[] = responsive && param?.type === "TSUnionType" ? param.types : [];
    const css = variants.length === 2 && variants.find(v => {
      const part = v.type === "TSParenthesizedType" ? v.typeAnnotation : v;
      return part.type === "TSStringKeyword" || (part.type === "TSIntersectionType" &&
        part.types.length === 2 && part.types[0].type === "TSStringKeyword" &&
        part.types[1].type === "TSTypeLiteral" && !part.types[1].members.length);
    });
    const inner = css ? variants.find(v => v !== css) : param;
    const choices = layout?.get(imports.get(inner?.typeName?.name) ?? "");
    const resolved = propType(inner, aliases);
    const literals: Node[] = !options.declarations && resolved?.type === "TSUnionType" ? resolved.types : [];
    const numbers = literals.filter(v => v.literal?.type === "NumericLiteral").map(v => String(v.literal.value));
    const numeric = numbers.length > 0 && numbers.length === literals.length;
    const mixed = !numeric && numbers.length > 0 &&
      literals.every(v => v.literal?.type === "NumericLiteral" ||
        (v.literal?.type === "StringLiteral" && !numbers.includes(v.literal.value)));
    const schema = m.type === "TSMethodSignature" ? undefined
      : choices || numeric || mixed ? { type: "select" as const, options: choices ?? resolved!.types.map((v: Node) => String(v.literal.value)) }
      : describeType(resolved, consts);
    if (!schema && !options.declarations) continue;
    const comment = (m.leadingComments as Node[] | undefined)?.map((c) => c.value).join("\n");
    out.push({
      name,
      ...schema ?? { type: "other" },
      ...(numeric ? { numeric: true } : {}),
      ...(mixed ? { numericOptions: numbers } : {}),
      ...(responsive && auto && choices ? { scalarFallback: "auto" } : {}),
      ...(responsive && tracks.has(name) ? { tracks: tracks.get(name) } : {}),
      ...(responsive && schema?.type === "select" ? { responsive: true } : {}),
      ...(slots.length && !options.declarations ? { slots } : {}),
      ...(options.declarations && m.start != null && m.end != null ? {
        required: !m.optional,
        declaration: declaration(m),
      } : {}),
      ...(defaults.has(name) ? { default: defaults.get(name) } : {}),
      ...(comment ? { description: comment.replace(/^\s*\*+\s?/gm, "").replace(/\s+/g, " ").trim() } : {}),
    });
  }
  return out;
}

function literalStrings(type: Node | undefined): string[] {
  if (!type) return [];
  if (type.type === "TSLiteralType" && type.literal.type === "StringLiteral") return [type.literal.value];
  if (type.type === "TSUnionType") return (type.types as Node[]).flatMap(literalStrings);
  return [];
}

/** Expand a local, non-generic prop alias without losing its source spelling.
 * Keep cycles, imported types, and wrappers we cannot resolve opaque. */
function propType(node: Node | undefined, aliases: Map<string, Node>): Node | undefined {
  if (!node || !aliases.size) return node;
  const parts: Node[] = [];
  const expanded = new Set<string>();
  const resolving = new Set<string>();
  const pending: (Node | string)[] = [node];
  while (pending.length) {
    const t = pending.pop()!;
    if (typeof t === "string") {
      resolving.delete(t);
      continue;
    }
    if (t.type === "TSParenthesizedType") pending.push(t.typeAnnotation);
    else if (t.type === "TSUnionType") pending.push(...[...t.types].reverse());
    else if (t.type === "TSTypeReference" && t.typeName.type === "Identifier" &&
      !t.typeArguments && !t.typeParameters && aliases.has(t.typeName.name)) {
      const name = t.typeName.name;
      if (resolving.has(name)) return node;
      if (expanded.has(name)) continue;
      expanded.add(name);
      resolving.add(name);
      pending.push(name, aliases.get(name)!);
    } else parts.push(t);
  }
  return parts.length > 1 ? { type: "TSUnionType", types: parts } : parts[0] ?? node;
}

function describeType(t: Node | undefined, consts: Map<string, Node>): Pick<PropSchema, "type" | "options"> | undefined {
  if (!t) return { type: "other" };
  switch (t.type) {
    case "TSBooleanKeyword":
      return { type: "boolean" };
    case "TSNumberKeyword":
      return { type: "number" };
    case "TSStringKeyword":
      return { type: "string" };
    case "TSFunctionType":
      return undefined;
    case "TSLiteralType":
      return t.literal.type === "StringLiteral" ? { type: "select", options: [t.literal.value] } : { type: "other" };
    case "TSUnionType": {
      const parts = (t.types as Node[]).filter((p) => p.type !== "TSUndefinedKeyword" && p.type !== "TSNullKeyword");
      if (!parts.length) return { type: "other" };
      if (parts.every((p) => p.type === "TSLiteralType" && p.literal.type === "BooleanLiteral")) return { type: "boolean" };
      const strings = literalStrings({ type: "TSUnionType", types: parts });
      if (strings.length === parts.length) return { type: "select", options: [...new Set(strings)] };
      if (parts.length === 1) return describeType(parts[0], consts);
      if (parts.some((p) => p.type === "TSFunctionType")) return undefined;
      return { type: "other" };
    }
    case "TSTypeOperator": {
      if (t.operator === "keyof" && t.typeAnnotation.type === "TSTypeQuery" && t.typeAnnotation.exprName.type === "Identifier") {
        const obj = consts.get(t.typeAnnotation.exprName.name);
        const keys = obj?.type === "ObjectExpression" ? (obj.properties as Node[]).map(propKey).filter((k): k is string => !!k) : [];
        return keys.length ? { type: "select", options: keys } : { type: "string" };
      }
      return { type: "other" };
    }
    case "TSTypeReference": {
      const name = t.typeName.type === "TSQualifiedName" ? t.typeName.right.name : t.typeName.name;
      return name === "ReactNode" || name === "ReactElement" ? { type: "node" } : { type: "other" };
    }
    default:
      return { type: "other" };
  }
}

// --- Page components ----------------------------------------------------------------------------

const isComponentName = (name: string) => /^[A-Z]/.test(name) && !/Props$/.test(name);
const isFunctionLike = (n: Node | undefined): boolean => {
  const e = n && unwrap(n);
  if (!e) return false;
  if (e.type === "ArrowFunctionExpression" || e.type === "FunctionExpression" || e.type === "FunctionDeclaration") return true;
  // memo(...), forwardRef(...), React.memo(...)
  return e.type === "CallExpression" && /^(memo|forwardRef|lazy)$/.test(e.callee.type === "MemberExpression" ? e.callee.property.name : e.callee.name ?? "");
};

/**
 * React components a module exports, for rendering a page file without a story: `default` for the
 * default export, otherwise the export's name. Only function components count (capitalized names).
 */
export function findComponentExports(code: string): string[] {
  const ast = parseTsx(code);
  const locals = new Map<string, Node>();
  for (const stmt of ast.program.body as Node[]) {
    const decl = stmt.type === "ExportNamedDeclaration" || stmt.type === "ExportDefaultDeclaration" ? stmt.declaration : stmt;
    if (decl?.type === "FunctionDeclaration" && decl.id) locals.set(decl.id.name, decl);
    if (decl?.type === "VariableDeclaration") for (const d of decl.declarations as Node[]) if (d.id.type === "Identifier") locals.set(d.id.name, d.init);
  }
  const out: string[] = [];
  for (const stmt of ast.program.body as Node[]) {
    if (stmt.type === "ExportDefaultDeclaration") {
      const d = stmt.declaration as Node;
      const ok =
        (d.type === "FunctionDeclaration" && (!d.id || isComponentName(d.id.name))) ||
        d.type === "ArrowFunctionExpression" ||
        (d.type === "Identifier" && isComponentName(d.name) && isFunctionLike(locals.get(d.name))) ||
        isFunctionLike(d);
      if (ok) out.push("default");
    } else if (stmt.type === "ExportNamedDeclaration" && stmt.exportKind !== "type") {
      const d = stmt.declaration as Node | null;
      if (d?.type === "FunctionDeclaration" && d.id && isComponentName(d.id.name)) out.push(d.id.name);
      if (d?.type === "VariableDeclaration") for (const v of d.declarations as Node[]) if (v.id.type === "Identifier" && isComponentName(v.id.name) && isFunctionLike(v.init)) out.push(v.id.name);
      if (!d && !stmt.source)
        for (const sp of stmt.specifiers as Node[]) {
          const local = sp.local?.name;
          const exported = sp.exported.type === "Identifier" ? sp.exported.name : sp.exported.value;
          if (exported === "default" ? isFunctionLike(locals.get(local)) : isComponentName(exported) && isFunctionLike(locals.get(local))) out.push(exported);
        }
    }
  }
  return [...new Set(out)];
}

/**
 * The exported components a page file can render on its own: `findComponentExports`, less those whose
 * props are required. A preview renders a page with no props, so a dialog that needs an order, or a row
 * that needs its data, is a part of a page, not a page; rendering it alone only fails.
 *
 * Props are required when the first parameter's type has a required member: an inline type, or an
 * interface or type alias declared in the same file. A type from elsewhere (an import, a generic) counts
 * as required, since it cannot be checked here. No parameter, a parameter with a default, all-optional
 * props, and untyped JavaScript parameters count as renderable.
 */
export function findPageExports(code: string): string[] {
  const ast = parseTsx(code);
  const body = ast.program.body as Node[];
  const locals = new Map<string, Node>();
  const types = new Map<string, Node>();
  for (const stmt of body) {
    const decl = stmt.type === "ExportNamedDeclaration" || stmt.type === "ExportDefaultDeclaration" ? stmt.declaration : stmt;
    if (!decl) continue;
    if (decl.type === "FunctionDeclaration" && decl.id) locals.set(decl.id.name, decl);
    if (decl.type === "VariableDeclaration") for (const d of decl.declarations as Node[]) if (d.id.type === "Identifier") locals.set(d.id.name, d.init);
    if (decl.type === "TSInterfaceDeclaration") types.set(decl.id.name, { type: "TSTypeLiteral", members: decl.body.body });
    if (decl.type === "TSTypeAliasDeclaration") types.set(decl.id.name, decl.typeAnnotation);
  }
  const exportedAs = new Map<string, Node | undefined>();
  for (const stmt of body) {
    if (stmt.type === "ExportDefaultDeclaration") {
      const d = stmt.declaration as Node;
      exportedAs.set("default", d.type === "Identifier" ? locals.get(d.name) : d);
    } else if (stmt.type === "ExportNamedDeclaration" && !stmt.declaration && !stmt.source) {
      for (const sp of stmt.specifiers as Node[]) {
        const exported = sp.exported.type === "Identifier" ? sp.exported.name : sp.exported.value;
        exportedAs.set(exported, locals.get(sp.local?.name));
      }
    }
  }

  /** The function a component export is: through memo(...) and forwardRef(...); lazy(...) loads one. */
  const fnOf = (n: Node | undefined): Node | undefined => {
    const e = n && unwrap(n);
    if (!e) return undefined;
    if (e.type === "CallExpression") return /^lazy$/.test(e.callee.type === "MemberExpression" ? e.callee.property.name : (e.callee.name ?? "")) ? undefined : fnOf(e.arguments[0]);
    return e;
  };
  const required = (t: Node | undefined, seen = new Set<string>()): boolean => {
    if (!t) return true;
    if (t.type === "TSTypeAnnotation") return required(t.typeAnnotation, seen);
    if (t.type === "TSTypeLiteral") return (t.members as Node[]).some((m) => m.type !== "TSPropertySignature" || !m.optional);
    if (t.type === "TSIntersectionType") return (t.types as Node[]).some((x) => required(x, seen));
    if (t.type === "TSParenthesizedType") return required(t.typeAnnotation, seen);
    if (t.type === "TSTypeReference" && t.typeName.type === "Identifier" && !t.typeParameters) {
      const name = t.typeName.name;
      if (seen.has(name) || !types.has(name)) return true;
      return required(types.get(name), new Set([...seen, name]));
    }
    return true;
  };
  const needsProps = (fn: Node | undefined): boolean => {
    if (!fn || !Array.isArray(fn.params) || fn.params.length === 0) return false;
    const p = fn.params[0];
    if (p.type === "AssignmentPattern") return false;
    if (p.typeAnnotation) return required(p.typeAnnotation);
    if (p.type === "ObjectPattern") return (p.properties as Node[]).some((prop) => prop.type === "ObjectProperty" && prop.value.type !== "AssignmentPattern");
    return false;
  };

  return findComponentExports(code).filter((name) => !needsProps(fnOf(exportedAs.has(name) ? exportedAs.get(name) : locals.get(name))));
}

/** The CSF meta title: `export default { title }` or `const meta = { title }; export default meta`. */
export function readMetaTitle(code: string): string | undefined {
  const ast = parseTsx(code);
  const body = ast.program.body as Node[];
  const def = body.find((n) => n.type === "ExportDefaultDeclaration");
  if (!def) return undefined;
  let obj = unwrap(def.declaration);
  if (obj?.type === "Identifier") {
    let init: Node | undefined;
    for (const stmt of body) {
      const decl = stmt.type === "ExportNamedDeclaration" ? stmt.declaration : stmt;
      if (decl?.type === "VariableDeclaration") for (const d of decl.declarations as Node[]) if (d.id.type === "Identifier" && d.id.name === obj.name && d.init) init = unwrap(d.init);
    }
    obj = init as Node;
  }
  if (obj?.type !== "ObjectExpression") return undefined;
  const prop = (obj.properties as Node[]).find((p) => propKey(p) === "title");
  const lit = prop ? literalOf(prop.value) : undefined;
  return lit?.ok && typeof lit.value === "string" ? lit.value : undefined;
}
