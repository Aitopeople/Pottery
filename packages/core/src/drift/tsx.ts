import { parserPlugins, walk as visitNodes } from "../registry/analysis.js";
import { gridSize, tracks, unwrapGrid } from "./grid.js";
import { classLiterals, inlineSheet } from "./bindings.js";
import { parse } from "@babel/parser";
import { coreMessages } from "../i18n/index.js";
import { classifyClass, rawColorsIn, splitVariants, swapVar, tokenClass, type ClassVerdict } from "./classes.js";
import { checkContent } from "./content.js";
import { checkCopy } from "./copy.js";
import { checkCss, motionLiterals, swapMotion, transitionsAll, type CheckContext } from "./css.js";
import { parseIgnore, type IgnoreComment } from "./exceptions.js";
import { checkImmersive } from "./immersive.js";
import { embeddedSeverity, hasExplicitLevel, isAllowedValue, isProportionalSpace, requiredCategory, severityOf, verdictSeverity } from "./rules.js";
import { suggestForVar, suggestTokens } from "./suggest.js";
import type { Candidate, Finding, ReviewCandidate } from "./types.js";
import { hasThemeVar } from "./theme.js";
import { defaultComponentOf, isImportant, isReachIn, isThemeOverride, restyleGroup } from "./usage.js";

// Babel's AST is walked generically; a loose node type keeps the walker short.
type Node = { type: string; loc?: { start: { line: number; column: number }; end: { line: number; column: number } }; start?: number; end?: number; [key: string]: any };

const CLASS_FNS = new Set(["cn", "clsx", "cx", "classnames", "classNames", "twMerge", "twJoin"]);
const VARIANT_FNS = new Set(["cva", "tv"]);

interface StaticString {
  value: string;
  /** All tokens from a referenced binding point to the identifier at this usage. */
  indirect?: boolean;
  line: number;
  column: number;
}

export interface TsxOutput {
  findings: Finding[];
  review: ReviewCandidate[];
  ignores: IgnoreComment[];
  tokens: Set<string>;
  /** Import source → imported names, for imports that point into the components dir. */
  imports: { source: string; names: string[]; line: number; column: number }[];
}

/** Where each class in the strings starts: classes on later lines of a template literal count the line breaks before them. */
function eachClass(strings: StaticString[], fn: (cls: string, line: number, column: number) => void): void {
  for (const s of strings) {
    let offset = 0;
    for (const cls of s.value.split(/(\s+)/)) {
      const at = offset;
      offset += cls.length;
      if (!cls.trim()) continue;
      if (s.indirect) { fn(cls, s.line, s.column); continue; }
      const line = s.line + (s.value.slice(0, at).match(/\n/g)?.length ?? 0);
      const column = s.value.lastIndexOf("\n", at - 1) >= 0 ? at - s.value.lastIndexOf("\n", at - 1) : s.column + at;
      fn(cls, line, column);
    }
  }
}

/** A JSX element that is a design-system component: the registry item, the name it is exported as, and the import source. */
interface SystemElement {
  item: string;
  name: string;
  source: string;
}

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function elementName(name: Node): string {
  if (name.type === "JSXIdentifier") return name.name;
  if (name.type === "JSXMemberExpression") return `${elementName(name.object)}.${name.property.name}`;
  if (name.type === "JSXNamespacedName") return `${name.namespace.name}:${name.name.name}`;
  return "?";
}

/**
 * The element a Base UI `render` prop puts in place of this one: its name for `render={<Button />}`,
 * "" for a render prop Drift cannot see into (a function, a variable), undefined without one.
 */
function renderedElement(open: Node): string | undefined {
  const attr = (open.attributes as Node[]).find((a) => a.type === "JSXAttribute" && a.name.name === "render");
  if (!attr) return undefined;
  const value = attr.value?.type === "JSXExpressionContainer" ? attr.value.expression : undefined;
  return value?.type === "JSXElement" ? elementName(value.openingElement.name) : "";
}

/** Icon packages whose components are content icons: a button holding only one of them shows no text. */
const ICON_PACKAGES = /^(lucide-react|@heroicons\/react|@phosphor-icons\/react|@radix-ui\/react-icons|@tabler\/icons-react|@remixicon\/react|react-icons)(\/|$)/;
/** Design-system exports that render a button whose content is its name. */
const BUTTON_EXPORTS = new Set(["Button", "Toggle", "ToggleGroupItem"]);
const NAME_ATTRIBUTES = ["aria-label", "aria-labelledby", "title"];
/** Raw elements that hold text, not structure: an expression inside one is not a hidden composition part. */
const PHRASING = new Set(["p", "span", "h1", "h2", "h3", "h4", "h5", "h6", "li", "dt", "dd", "label", "strong", "em", "b", "i", "small", "code", "a", "button", "td", "th"]);

const jsxAttribute = (open: Node, name: string): Node | undefined =>
  (open.attributes as Node[]).find((a) => a.type === "JSXAttribute" && a.name.name === name);

/**
 * "empty" for an attribute with no usable text (`aria-label=""`, `aria-label`, `{undefined}`), "set" for text
 * or any expression Drift cannot evaluate (assumed to give a name), "absent" when it is not there.
 */
function attributeText(open: Node, name: string): "absent" | "empty" | "set" {
  const attr = jsxAttribute(open, name);
  if (!attr) return "absent";
  if (!attr.value) return "empty";
  const value: Node = attr.value.type === "JSXExpressionContainer" ? attr.value.expression : attr.value;
  if (value.type === "StringLiteral") return value.value.trim() ? "set" : "empty";
  if (value.type === "TemplateLiteral" && value.expressions.length === 0) return (value.quasis[0]?.value.cooked ?? "").trim() ? "set" : "empty";
  if (value.type === "NullLiteral" || value.type === "JSXEmptyExpression" || (value.type === "Identifier" && value.name === "undefined")) return "empty";
  return "set";
}

/** `aria-hidden` other than a literal false: the control is hidden from assistive technology on purpose. */
function isAriaHidden(open: Node): boolean {
  const attr = jsxAttribute(open, "aria-hidden");
  if (!attr) return false;
  const value = attr.value?.type === "JSXExpressionContainer" ? attr.value.expression : attr.value;
  if (!value) return true;
  return !((value.type === "BooleanLiteral" && value.value === false) || (value.type === "StringLiteral" && value.value === "false"));
}

function isClassNamePassthrough(node: Node): boolean {
  if (node.type === "Identifier") return /classname/i.test(node.name);
  if (node.type === "MemberExpression") return isClassNamePassthrough(node.property);
  return false;
}

export { parserPlugins };

/** A file the parser gives up on was not checked at all, so it gets an error finding instead of a clean result. */
export function parseErrorFinding(ctx: Pick<CheckContext, "file" | "rules">, error: unknown): Finding {
  const loc = (error as { loc?: { line: number; column: number } }).loc;
  const message = error instanceof Error ? error.message.replace(/\s*\(\d+:\d+\)$/, "") : String(error);
  return {
    rule: "parse-error",
    severity: ctx.rules.severity["parse-error"],
    file: ctx.file,
    line: loc?.line ?? 1,
    column: (loc?.column ?? 0) + 1,
    message: coreMessages().drift.parseError(message),
    text: "",
  };
}

export function checkTsx(code: string, ctx: CheckContext): TsxOutput {
  const findings: Finding[] = [];
  const review: ReviewCandidate[] = [];
  const ignores: IgnoreComment[] = [];
  const tokens = new Set<string>();
  const imports: TsxOutput["imports"] = [];

  let ast: Node;
  try {
    // Comments are read from ast.comments below; attaching them to nodes is wasted work here (~28% of parse time).
    ast = parse(code, { sourceType: "module", plugins: parserPlugins(ctx.file), errorRecovery: true, attachComment: false }) as unknown as Node;
  } catch (error) {
    findings.push(parseErrorFinding(ctx, error));
    return { findings, review, ignores, tokens, imports };
  }
  for (const c of (ast.comments ?? []) as Node[]) {
    const ignore = parseIgnore(c.value, c.loc!.end.line);
    if (ignore) ignores.push(ignore);
  }

  const slice = (n: Node) => code.slice(n.start ?? 0, n.end ?? 0);

  // Local names bound to design-system components: `import { Button as B }` makes <B> a Button,
  // `import * as UI` makes <UI.Button> one. Type-only imports render nothing.
  const componentOf = ctx.componentOf ?? defaultComponentOf;
  const systemLocals = new Map<string, { item: string; source: string; imported?: string }>();
  const iconLocals = new Set<string>();
  const fragments = new Set<string>();
  for (const stmt of (ast.program?.body ?? []) as Node[]) {
    if (stmt.type !== "ImportDeclaration" || stmt.importKind === "type") continue;
    if (stmt.source.value === "react") {
      for (const spec of stmt.specifiers as Node[]) {
        if (spec.importKind === "type") continue;
        if (spec.type !== "ImportSpecifier") fragments.add(spec.local.name + ".Fragment");
        else if (spec.imported.name === "Fragment") fragments.add(spec.local.name);
      }
    }
    if (ICON_PACKAGES.test(stmt.source.value)) for (const spec of stmt.specifiers as Node[]) iconLocals.add(spec.local.name);
    const item = componentOf(stmt.source.value);
    if (!item) continue;
    for (const spec of stmt.specifiers as Node[]) {
      if (spec.importKind === "type") continue;
      const imported =
        spec.type === "ImportSpecifier" ? (spec.imported.type === "Identifier" ? spec.imported.name : spec.imported.value) : spec.type === "ImportDefaultSpecifier" ? "default" : undefined;
      systemLocals.set(spec.local.name, { item, source: stmt.source.value, imported });
    }
  }
  const systemElement = (name: string): SystemElement | undefined => {
    const [root, ...rest] = name.split(".");
    const local = systemLocals.get(root);
    if (!local) return undefined;
    const exported = local.imported ? [local.imported, ...rest].join(".") : rest.join(".");
    return exported ? { item: local.item, name: exported, source: local.source } : undefined;
  };

  /** A button: raw `<button>`, or a design-system Button, Toggle or ToggleGroupItem. */
  const isButton = (name: string) => name === "button" || BUTTON_EXPORTS.has(systemElement(name)?.name ?? "");

  /** An icon with no name of its own: an `*Icon` component, one from an icon package, or an `<svg>` without a `<title>`. */
  const isSilentIcon = (child: Node): boolean => {
    if (child.type !== "JSXElement") return false;
    const open = child.openingElement;
    const name = elementName(open.name);
    if (NAME_ATTRIBUTES.some((a) => attributeText(open, a) === "set")) return false;
    if (name === "svg") return !(child.children as Node[]).some((c) => c.type === "JSXElement" && elementName(c.openingElement.name) === "title");
    return /Icon$/.test(name) || iconLocals.has(name.split(".")[0]);
  };

  /**
   * icon-button-label: a button whose only content is an icon has no accessible name unless it gets one from
   * aria-label, aria-labelledby or title. With `render={<Button />}` (a Base UI trigger) the two elements are
   * one button, so either may carry the name. Anything Drift cannot see (a spread, an expression child, text,
   * another element) counts as a possible name.
   */
  const checkIconButton = (n: Node, name: string) => {
    if (ctx.rules.severity["icon-button-label"] === "off") return;
    const open = n.openingElement;
    const renderAttr = jsxAttribute(open, "render");
    const rendered = renderAttr?.value?.type === "JSXExpressionContainer" && renderAttr.value.expression.type === "JSXElement" ? (renderAttr.value.expression.openingElement as Node) : undefined;
    if (!isButton(name) && !(rendered && isButton(elementName(rendered.name)))) return;
    const opens = rendered ? [open, rendered] : [open];
    if (opens.some((o) => (o.attributes as Node[]).some((a) => a.type === "JSXSpreadAttribute") || isAriaHidden(o))) return;
    const children = (n.children as Node[]).filter((c) => !(c.type === "JSXText" && !c.value.trim()));
    if (children.length === 0 || !children.every(isSilentIcon)) return;
    let empty: string | undefined;
    for (const o of opens) {
      for (const attr of NAME_ATTRIBUTES) {
        const text = attributeText(o, attr);
        if (text === "set") return;
        if (text === "empty") empty ??= attr;
      }
    }
    findings.push({
      rule: "icon-button-label",
      severity: ctx.rules.severity["icon-button-label"],
      file: ctx.file,
      line: open.loc.start.line,
      column: open.loc.start.column + 1,
      message: coreMessages().drift.iconButtonLabel(name, empty),
      text: `<${name}>`,
      element: name,
    });
  };

  /**
   * complete-composition: a composable component used without a part it requires (DialogContent without
   * DialogTitle has no accessible name). The parts come from the registry item's `meta.composition`. A part
   * counts anywhere in the subtree, conditional branches included. When it is missing, the element is
   * reported only if Drift saw everything that could render it: a spread on the element, an expression
   * child or a project component in its structure (outside text elements and the component's own parts)
   * may hold the part, so those are skipped.
   */
  const checkComposition = (n: Node, name: string) => {
    if (ctx.rules.severity["complete-composition"] === "off") return;
    const system = systemElement(name);
    const rule = system && ctx.usage?.get(system.item)?.composition?.[system.name];
    if (!system || !rule) return;
    const open = n.openingElement;
    if ((open.attributes as Node[]).some((a) => a.type === "JSXSpreadAttribute")) return;
    if ((rule.orProps ?? []).some((p) => attributeText(open, p) === "set")) return;

    const found = new Set<string>();
    let opaque = false;
    const family = (el: SystemElement | undefined) => el?.item === system.item;
    /** `structural`: an expression or unknown component here could render a required part. */
    const visit = (node: Node, structural: boolean): void => {
      if (!node || typeof node.type !== "string") return;
      if (node.type === "JSXElement") {
        const childName = elementName(node.openingElement.name);
        const childSystem = systemElement(childName);
        if (childSystem) found.add(childSystem.name);
        // A project component may render the part; an icon cannot.
        else if (structural && /^[A-Z]/.test(childName) && !/Icon$/.test(childName) && !iconLocals.has(childName.split(".")[0])) opaque = true;
        for (const attr of node.openingElement.attributes as Node[]) if (attr.type === "JSXAttribute" && attr.value) visit(attr.value, false);
        const inner = structural && !family(childSystem) && !PHRASING.has(childName);
        for (const c of node.children as Node[]) visit(c, inner);
        return;
      }
      if (node.type === "JSXFragment") {
        for (const c of node.children as Node[]) visit(c, structural);
        return;
      }
      if (node.type === "JSXSpreadChild") {
        if (structural) opaque = true;
        return;
      }
      if (node.type === "JSXExpressionContainer") return visitExpression(node.expression, structural);
      for (const key of Object.keys(node)) {
        if (key === "loc") continue;
        const value = node[key];
        if (Array.isArray(value)) for (const v of value) visit(v, false);
        else if (value && typeof value === "object" && typeof value.type === "string") visit(value, false);
      }
    };
    /** An expression in a child position: JSX in it is searched; anything that computes elements is opaque. */
    const visitExpression = (e: Node, structural: boolean): void => {
      switch (e.type) {
        case "JSXElement":
        case "JSXFragment":
          return visit(e, structural);
        case "ConditionalExpression":
          visitExpression(e.consequent, structural);
          return visitExpression(e.alternate, structural);
        case "LogicalExpression":
          return visitExpression(e.right, structural);
        case "ParenthesizedExpression":
          return visitExpression(e.expression, structural);
        case "StringLiteral":
        case "NumericLiteral":
        case "TemplateLiteral":
        case "NullLiteral":
        case "BooleanLiteral":
        case "JSXEmptyExpression":
          return;
        default:
          // A call (`.map`, a render helper), a variable such as `children`: parts may be inside.
          visit(e, false);
          if (structural) opaque = true;
      }
    };
    for (const c of n.children as Node[]) visit(c, true);
    const missing = rule.requires.filter((part) => !found.has(part));
    if (!missing.length || opaque) return;
    findings.push({
      rule: "complete-composition",
      severity: ctx.rules.severity["complete-composition"],
      file: ctx.file,
      line: open.loc.start.line,
      column: open.loc.start.column + 1,
      message: coreMessages().drift.missingPart(name, missing, rule.orProps ?? []),
      text: `<${name}>`,
      element: name,
    });
  };

  // Top-level `const X = { ... }` maps. `className={X[key]}` is static: every value in X is a candidate class list.
  const literals = ast.errors?.length ? undefined : classLiterals(ast.program, ctx.readClass);
  const sheets = new Set<number>();
  const constObjects = new Map<string, Node>();
  for (const stmt of (ast.program?.body ?? []) as Node[]) {
    const decl = stmt.type === "ExportNamedDeclaration" ? stmt.declaration : stmt;
    if (decl?.type !== "VariableDeclaration" || decl.kind !== "const") continue;
    for (const d of decl.declarations as Node[]) {
      let init = d.init as Node | null;
      while (init && (init.type === "TSAsExpression" || init.type === "TSSatisfiesExpression")) init = init.expression;
      if (d.id.type === "Identifier" && init?.type === "ObjectExpression") constObjects.set(d.id.name, init);
    }
  }
  // A named property selects only its own subtree. An unresolved key can select any entry.
  const constLookup = (n: Node): Node[] | undefined => {
    if (n.type === "Identifier") {
      const obj = constObjects.get(n.name);
      return obj && literals?.unique(n.name) ? [obj] : undefined;
    }
    if (n.type !== "MemberExpression") return;
    const objects = constLookup(n.object);
    if (!objects) return;
    const key = n.computed ? n.property.value : n.property.name;
    const values: Node[] = [];
    for (const obj of objects) {
      if (obj.type !== "ObjectExpression") return;
      for (const prop of obj.properties) {
        if (prop.type !== "ObjectProperty" || (prop.computed && prop.key.value === undefined)) return;
        if (key === undefined || String(prop.key.name ?? prop.key.value) === String(key)) values.push(prop.value);
      }
    }
    return values.length ? values : undefined;
  };
  const addReview = (n: Node, reason: string) =>
    review.push({ file: ctx.file, line: n.loc!.start.line, column: n.loc!.start.column + 1, text: slice(n), reason });

  // Only direct GridItem children occupy the parent's tracks. Account for inherited sizes
  // independently at each breakpoint. Spread props and expressions need a rendered check.
  const checkGrid = (node: Node, name: string) => {
    const severity = ctx.rules.severity["grid-span"];
    if (severity === "off" || systemElement(name)?.item !== "grid" || systemElement(name)?.name !== "Grid") return;
    const mode = jsxAttribute(node.openingElement, "container");
    const flag = unwrapGrid(mode?.value);
    if (flag && flag.type !== "BooleanLiteral") return;
    const local = !!mode && (!flag || flag.value === true);
    const cols = gridSize(node.openingElement, "columns", key => literals?.value(key), local);
    // Only follow actual return positions. A local render function may be under a different grid.
    const returns = (statement?: Node): void => {
      if (!statement) return;
      if (statement.type === "ReturnStatement") inspect(statement.argument, true);
      else if (statement.type === "BlockStatement") for (const part of statement.body) returns(part);
      else if (statement.type === "IfStatement") {
        returns(statement.consequent);
        returns(statement.alternate);
      } else if (statement.type === "SwitchStatement") {
        for (const block of statement.cases) for (const part of block.consequent) returns(part);
      }
    };
    const children = (open: Node, nodes: Node[], conditional: boolean) => {
      const nested = nodes.filter(x => x.type !== "JSXText" || x.value.trim());
      if (nested.length) for (const child of nested) inspect(child, conditional);
      else {
        const prop = jsxAttribute(open, "children");
        if (prop?.value) inspect(prop.value, conditional);
      }
    };
    const inspect = (input: Node, conditional = false): void => {
      const child = unwrapGrid(input);
      if (!child) return;
      if (child.type === "JSXFragment" || child.type === "ArrayExpression") {
        for (const el of child.children ?? child.elements) inspect(el, conditional);
        return;
      }
      if (child.type === "ConditionalExpression") {
        if (child.test.type === "BooleanLiteral") inspect(child.test.value ? child.consequent : child.alternate, conditional);
        else {
          inspect(child.consequent, true);
          inspect(child.alternate, true);
        }
        return;
      }
      if (child.type === "LogicalExpression") {
        if (child.left.type === "BooleanLiteral") {
          if ((child.operator === "&&" && child.left.value) || (child.operator === "||" && !child.left.value)) inspect(child.right, conditional);
        } else {
          if (child.operator !== "&&") inspect(child.left, true);
          inspect(child.right, true);
        }
        return;
      }
      if ((child.type === "CallExpression" || child.type === "OptionalCallExpression") &&
        ["MemberExpression", "OptionalMemberExpression"].includes(child.callee.type) &&
        !child.callee.computed && child.callee.property.name === "map" &&
        ["ArrowFunctionExpression", "FunctionExpression"].includes(child.arguments[0]?.type)) {
        const body = child.arguments[0].body;
        if (body.type === "BlockStatement") returns(body);
        else inspect(body, true);
        return;
      }
      if (child.type !== "JSXElement") return;
      const open = child.openingElement;
      const childName = elementName(open.name);
      if (fragments.has(childName)) {
        children(open, child.children, conditional || !literals?.unique(childName.split(".")[0]));
        return;
      }
      const element = systemElement(childName);
      if (element?.item !== "grid" || element.name !== "GridItem") return;
      // Viewport and container breakpoints do not share a coordinate system.
      const localSpan = jsxAttribute(open, "containerSpan");
      const prop = localSpan ? "containerSpan" : "span";
      const spans = gridSize(open, prop, key => literals?.value(key), local, cols);
      const starts = gridSize(open, "start", key => literals?.value(key), local, cols);
      const over = spans.findIndex((span, i) => span > cols[i] || starts[i] + span - 1 > cols[i]);
      const source = jsxAttribute(open, prop) ?? jsxAttribute(open, "start") ?? open;
      const shadowed = !literals?.unique(name.split(".")[0]) || !literals?.unique(elementName(open.name).split(".")[0]);
      if (over >= 0 && (conditional || shadowed)) {
        addReview(source, coreMessages().drift.gridDynamic);
      } else if (over >= 0) {
        findings.push({
          rule: "grid-span", severity, file: ctx.file,
          line: source.loc!.start.line, column: source.loc!.start.column + 1,
          message: coreMessages().drift.gridSpan(tracks[over], spans[over], cols[over], starts[over]),
          text: slice(source), element: "GridItem",
        });
      } else if (spans.some((span, i) => span !== 1 && (!Number.isFinite(span) || !Number.isFinite(cols[i])))) {
        addReview(source, coreMessages().drift.gridDynamic);
      }
    };
    children(node.openingElement, node.children, false);
  };

  // A class split across an interpolation is unknown. Mask its fragments in place so the
  // coordinates of complete neighbouring classes still point to the original source.
  const activeLookups = new Set<Node>();
  const activeTemplates = new Set<Node>();
  const collectTemplate = (n: Node, out: StaticString[]) => {
    if (activeTemplates.has(n)) return void addReview(n, coreMessages().drift.dynamicClass);
    activeTemplates.add(n);
    const parts = (n.quasis as Node[]).map(q => (q.value.cooked ?? q.value.raw) as string);
    const mask = (value: string) => " ".repeat(value.length);
    let partial = false;
    for (const [i, q] of (n.quasis as Node[]).entries()) {
      let value = parts[i];
      if (i > 0) value = value.replace(/^\S+/, mask);
      if (i < parts.length - 1) value = value.replace(/\S+$/, mask);
      out.push({ value, line: q.loc!.start.line, column: q.loc!.start.column + 1 });
      if (i === parts.length - 1) continue;
      const left = /\s$/.test(parts[i]) || (i === 0 && !parts[i]);
      const right = /^\s/.test(parts[i + 1]) || (i + 2 === parts.length && !parts[i + 1]);
      if (left && right) collectClasses(n.expressions[i], out);
      else partial = true;
    }
    if (partial) addReview(n, coreMessages().drift.dynamicClass);
    activeTemplates.delete(n);
  };

  /** Collect class strings from a className expression. Dynamic parts become review candidates. */
  const collectClasses = (n: Node | null | undefined, out: StaticString[]): void => {
    if (!n) return;
    switch (n.type) {
      case "StringLiteral":
        out.push({ value: n.value, line: n.loc!.start.line, column: n.loc!.start.column + 2 });
        return;
      case "TemplateLiteral":
        return collectTemplate(n, out);
      case "JSXExpressionContainer":
        return collectClasses(n.expression, out);
      case "CallExpression":
        if (n.callee.type === "Identifier" && CLASS_FNS.has(n.callee.name)) for (const a of n.arguments) collectClasses(a, out);
        else if (!(n.callee.type === "Identifier" && VARIANT_FNS.has(n.callee.name))) addReview(n, coreMessages().drift.dynamicClass);
        return;
      case "ConditionalExpression":
        collectClasses(n.consequent, out);
        collectClasses(n.alternate, out);
        return;
      case "LogicalExpression":
        if (n.operator !== "&&") collectClasses(n.left, out);
        collectClasses(n.right, out);
        return;
      case "ArrayExpression":
        for (const e of n.elements) collectClasses(e, out);
        return;
      case "ObjectExpression":
        for (const p of n.properties) {
          if (p.type !== "ObjectProperty") {
            addReview(p, coreMessages().drift.dynamicClass);
            continue;
          }
          if (p.key.type === "StringLiteral" || p.computed) collectClasses(p.key, out);
          else if (p.key.type === "Identifier" && !p.computed) out.push({ value: p.key.name, line: p.key.loc.start.line, column: p.key.loc.start.column + 1 });
        }
        return;
      case "TSAsExpression":
      case "TSSatisfiesExpression":
      case "ParenthesizedExpression":
        return collectClasses(n.expression, out);
      case "NullLiteral":
      case "BooleanLiteral":
      case "NumericLiteral":
        return;
      case "MemberExpression": {
        const targets = constLookup(n);
        if (targets && !activeLookups.has(n)) {
          activeLookups.add(n);
          for (const target of targets) collectClasses(target, out);
          activeLookups.delete(n);
          return;
        }
        if (!isClassNamePassthrough(n)) addReview(n, coreMessages().drift.dynamicClass);
        return;
      }
      case "Identifier": {
        if (n.name === "undefined") return;
        const value = literals?.value(n.name);
        if (value !== undefined) {
          out.push({ value, line: n.loc!.start.line, column: n.loc!.start.column + 1, indirect: true });
          return;
        }
        if (!isClassNamePassthrough(n)) addReview(n, coreMessages().drift.dynamicClass);
        return;
      }
      default:
        if (!isClassNamePassthrough(n)) addReview(n, coreMessages().drift.dynamicClass);
    }
  };

  /** cva()/tv(): every string literal in base and variant values is a class list. */
  const collectVariantStrings = (n: Node | null | undefined, out: StaticString[]): void => {
    if (!n) return;
    if (n.type === "StringLiteral") out.push({ value: n.value, line: n.loc!.start.line, column: n.loc!.start.column + 2 });
    else if (n.type === "TemplateLiteral") collectTemplate(n, out);
    else if (n.type === "ArrayExpression") for (const e of n.elements) collectVariantStrings(e, out);
    else if (n.type === "ObjectExpression") for (const p of n.properties) if (p.type === "ObjectProperty") collectVariantStrings(p.value, out);
  };

  // Only unconditional declarations flow to descendants. A conditional class,
  // variant or slot can supply its own utilities, never those of a sibling.
  const classVars = (node: Node | undefined, inherited: Set<string>) => {
    let scope = inherited;
    const visit = (n?: Node): void => {
      if (!n) return;
      if (n.type === "JSXExpressionContainer" || n.type === "TSAsExpression" || n.type === "TSSatisfiesExpression") return visit(n.expression);
      if (n.type === "CallExpression" && n.callee.type === "Identifier" && CLASS_FNS.has(n.callee.name)) {
        n.arguments.forEach(visit);
        return;
      }
      const value = n.type === "StringLiteral" ? n.value : n.type === "Identifier" ? literals?.value(n.name)
        : n.type === "TemplateLiteral" && !n.expressions.length ? n.quasis[0].value.cooked : undefined;
      if (typeof value !== "string" || !value.includes("[--")) return;
      for (const cls of value.split(/\s+/)) {
        const prop = /^!?\[(--[\w-]+):.+\]!?$/.exec(cls)?.[1];
        if (!prop) continue;
        if (scope === inherited) scope = new Set(inherited);
        scope.add(prop);
      }
    };
    visit(node);
    return scope;
  };

  const checkClasses = (strings: StaticString[], element?: string, vars = ctx.localVars, unstyled = false) => {
    const specElement = element && (systemElement(element)?.name ?? element);
    for (const part of strings) {
      const variants = new Map<string, Set<string>>();
      if (part.value.includes("[--")) {
        for (const cls of part.value.split(/\s+/)) {
          const { variants: prefix, utility } = splitVariants(cls);
          const prop = /^!?\[(--[\w-]+):.+\]!?$/.exec(utility)?.[1];
          if (!prop) continue;
          const key = prefix.join(":");
          if (!variants.has(key)) variants.set(key, new Set(vars));
          variants.get(key)!.add(prop);
        }
      }
      eachClass([part], (cls, line, column) => {
        if (ctx.rules.allowArbitrary.has(cls) || ctx.rules.ignoreClasses.some((r) => r.test(cls))) return;
        // The design system's own components may set scheme-specific colours; a product's call site may not.
        if (!ctx.inSystem && ctx.rules.severity["no-theme-overrides"] !== "off" && isThemeOverride(cls, ctx.theme)) {
          findings.push({
            rule: "no-theme-overrides",
            severity: ctx.rules.severity["no-theme-overrides"],
            file: ctx.file,
            line,
            column,
            message: coreMessages().drift.themeOverride(cls),
            text: cls,
            category: "color",
            element,
          });
        }
        const local = variants.size ? variants.get(splitVariants(cls).variants.join(":")) ?? variants.get("") ?? vars : vars;
        const verdict = classifyClass(cls, ctx.theme, ctx.rules.tokenCategories, local, (property, value) => isAllowedValue(ctx.rules, property, value), (property) => requiredCategory(ctx.rules, property));
        if (!verdict) return;
        if (verdict.token) tokens.add(verdict.token.path);
        if (!verdict.rule) return;
        const suggested =
          verdict.rule === "arbitrary-value" && verdict.arbitrary
            ? suggestTokens({
                theme: ctx.theme,
                category: verdict.category,
                value: verdict.arbitrary,
                element: specElement,
                property: verdict.property,
                spec: ctx.spec,
                format: (t) => tokenClass(cls, verdict.prefix, t, ctx.theme),
              })
            : varCandidates(cls, verdict, specElement, ctx);
        const candidates = !unstyled && element && suggested ? preferRemoval(suggested, cls, element) : suggested;
        findings.push({
          rule: verdict.rule,
          severity: verdictSeverity(ctx.rules, verdict),
          file: ctx.file,
          line,
          column,
          message: verdict.message ?? cls,
          text: cls,
          category: verdict.category,
          property: verdict.property || undefined,
          element,
          candidates,
        });
      });
    }
  };

  /**
   * A marketing page may give a component its own look, unless the product set the rule's level itself. cn joins
   * classes, so a look wins over the component's own only when it is important: without `!` it may do nothing.
   */
  const explicitLayout = hasExplicitLevel(ctx.rules, "layout-only-classname");
  const ownLook = !!ctx.marketing && !explicitLayout;

  /** A class that layout-only-classname would report on this element: it restyles a design-system component. */
  const restylesComponent = (cls: string, element: string): boolean => {
    const system = systemElement(element);
    if (!system || ownLook || ctx.rules.severity["layout-only-classname"] === "off") return false;
    const accepted = new Set<string>(ctx.usage?.get(system.item)?.classNameAccepts?.[system.name] ?? []);
    if (accepted.has("*")) return false;
    const group = restyleGroup(cls, ctx.theme);
    return !!group && !accepted.has(group);
  };

  /**
   * When the spec names the token for this spot on a design-system component, the component already applies
   * it, so the class only fights the component's own (cn joins, it does not merge). Swapping in the token
   * class would trade one finding for layout-only-classname; deleting the class is the fix, so it comes
   * first and is the recommendation.
   */
  const preferRemoval = (candidates: Candidate[], cls: string, element: string): Candidate[] => {
    const spec = candidates.find((c) => c.recommended);
    if (!spec || !restylesComponent(cls, element)) return candidates;
    return [
      { token: spec.token, replacement: "", reason: "already-applied", from: spec.from, to: spec.to, recommended: true },
      ...candidates.map((c) => ({ ...c, recommended: false })),
    ];
  };

  /**
   * Classes on a design-system component. layout-only-classname: className places the element (margin,
   * size, position, flex and grid item properties); a class that changes its look conflicts with the
   * component's own classes, because cn joins rather than merges. no-reach-in-selectors: a variant such as
   * `[&_svg]:` or `*:` styles the component's internals, which its props and variants own.
   */
  const checkComponentClasses = (strings: StaticString[], element: string, system: SystemElement, unstyled: boolean) => {
    const placement = unstyled ? "off" : ctx.rules.severity["layout-only-classname"];
    const reachIn = ctx.rules.severity["no-reach-in-selectors"];
    // A part with no look of its own (PopoverTrigger) has no internals to reach into either.
    const accepted = new Set<string>(ctx.usage?.get(system.item)?.classNameAccepts?.[system.name] ?? []);
    if (accepted.has("*")) return;
    const push = (rule: "layout-only-classname" | "no-reach-in-selectors", cls: string, line: number, column: number, message: string) => {
      if (ctx.spec.has(system.name) && /^[a-z0-9-]+$/.test(system.item)) message += ` · pottery info ${system.item} --spec`;
      findings.push({ rule, severity: ctx.rules.severity[rule], file: ctx.file, line, column, message, text: cls, element });
    };
    eachClass(strings, (cls, line, column) => {
      if (ctx.rules.ignoreClasses.some((r) => r.test(cls))) return;
      if (isReachIn(cls)) {
        if (reachIn !== "off") push("no-reach-in-selectors", cls, line, column, coreMessages().drift.reachIn(cls, element, system.source));
        return;
      }
      if (placement === "off" || (ownLook && isImportant(cls))) return;
      // Ordinary text alignment belongs to the caller. Explicit project policy
      // and reach-in selectors still get their own checks.
      if (/(?:^|:)text-(?:start|end|left|right|center|justify)$/.test(cls) &&
        !explicitLayout) return;
      const group = restyleGroup(cls, ctx.theme);
      const m = coreMessages().drift;
      if (group && !accepted.has(group)) push("layout-only-classname", cls, line, column, ownLook ? m.lookNeedsImportant(cls, element) : m.layoutOnlyClassName(cls, element, system.source));
    });
  };

  /** A color token given a raw color on a marketing page: a page theme does the same, checks contrast and reaches popups. */
  const checkPageColors = (obj: Node, element: string) => {
    for (const p of obj.properties) {
      const key = p.type === "ObjectProperty" && p.key.type === "StringLiteral" ? (p.key.value as string) : "";
      const v = p.value as Node;
      if (!key.startsWith("--color-") || !hasThemeVar(ctx.theme, key) || v?.type !== "StringLiteral" || !rawColorsIn("color", v.value).length) continue;
      findings.push({
        rule: "hardcoded",
        severity: severityOf(ctx.rules, "hardcoded", "color"),
        file: ctx.file,
        line: v.loc!.start.line,
        column: v.loc!.start.column + 1,
        message: coreMessages().drift.pageColor(key, v.value),
        text: `${key}: ${slice(v)}`,
        category: "color",
        property: key,
        element,
      });
    }
  };

  const checkStyle = (obj: Node, element: string) => {
    for (const p of obj.properties) {
      if (p.type !== "ObjectProperty") continue;
      const key = p.key.type === "Identifier" ? p.key.name : p.key.type === "StringLiteral" ? p.key.value : undefined;
      if (!key) continue;
      const prop = kebab(key);
      const v = p.value as Node;
      if (v.type === "StringLiteral" && transitionsAll(prop, v.value)) {
        findings.push({
          rule: "transition-all",
          severity: ctx.rules.severity["transition-all"],
          file: ctx.file,
          line: v.loc!.start.line,
          column: v.loc!.start.column + 1,
          message: coreMessages().drift.transitionAll(`style.${key}`),
          text: `${key}: ${slice(v)}`,
          category: "motion",
          property: prop,
          element,
        });
      }
      const category = requiredCategory(ctx.rules, prop);
      const embedded = () => {
        const text = v.type === "StringLiteral" ? v.value : v.type === "TemplateLiteral" ? v.quasis.map((q: Node) => q.value.raw).join("var") : ""; // `hsl(${h} 50% 50%)` is computed
        if (!text || !ctx.rules.tokenCategories.has("color") || isAllowedValue(ctx.rules, prop, text)) return;
        if (rawColorsIn(prop, text).every((c) => isAllowedValue(ctx.rules, prop, c))) return;
        findings.push({
          rule: "hardcoded",
          severity: embeddedSeverity(ctx.rules, "hardcoded"),
          file: ctx.file,
          line: v.loc!.start.line,
          column: v.loc!.start.column + 1,
          message: coreMessages().drift.embeddedColor(`style.${key}`, v.type === "StringLiteral" ? text : slice(v)),
          text: `${key}: ${slice(v)}`,
          category: "color",
          property: prop,
          element,
        });
      };
      if (!category) {
        embedded();
        continue;
      }
      /** The raw value: matched against tokens when it is set, and what the message shows. */
      let literal: string | undefined;
      let flagged = false;
      /** The style value with the raw value swapped for a token's variable. */
      let swap = (cssVar: string) => `var(${cssVar})`;
      if (v.type === "NumericLiteral") {
        // React writes a number as px, which is no duration.
        flagged = v.value !== 0 && category !== "motion";
        literal = `${v.value}px`;
      } else if (v.type === "StringLiteral" && category === "motion") {
        const raw = [...new Set(motionLiterals(v.value).filter((part) => !ctx.rules.allow.has(part)))];
        flagged = raw.length > 0;
        literal = raw.length === 1 ? raw[0] : undefined;
        swap = (cssVar) => swapMotion(v.value, raw[0], `var(${cssVar})`);
      } else if (v.type === "StringLiteral") {
        flagged = !v.value.includes("var(") && !ctx.rules.allow.has(v.value) && !isProportionalSpace(prop, v.value);
        literal = v.value;
      } else {
        addReview(v, coreMessages().drift.dynamicStyle(key));
        continue;
      }
      if (!flagged) continue;
      const quote = v.type === "StringLiteral" && slice(v).startsWith("'") ? "'" : '"';
      findings.push({
        rule: "hardcoded",
        severity: severityOf(ctx.rules, "hardcoded", category),
        file: ctx.file,
        line: v.loc!.start.line,
        column: v.loc!.start.column + 1,
        message: coreMessages().drift.hardcoded(`style.${key}`, v.type === "StringLiteral" ? v.value : literal!),
        text: `${key}: ${slice(v)}`,
        category,
        property: prop,
        element,
        // The replacement takes the place of `text`, so it keeps the key and the source's quote style.
        candidates:
          literal === undefined
            ? undefined
            : suggestTokens({ theme: ctx.theme, category, value: literal, element: systemElement(element)?.name ?? element, property: prop, spec: ctx.spec, format: (t) => `${key}: ${quote}${swap(t.cssVar)}${quote}` }),
      });
    }
  };

  const walk = (n: Node, element?: string, vars = ctx.localVars): void => {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "ImportDeclaration") {
      imports.push({
        source: n.source.value,
        names: n.specifiers.map((s: Node) => s.local?.name).filter(Boolean),
        line: n.loc!.start.line,
        column: n.loc!.start.column + 1,
      });
    }
    if (n.type === "JSXElement") {
      const open = n.openingElement;
      const name = elementName(open.name);
      if (name === "style" && !ctx.inSystem && n.children.length) {
        const sheet = inlineSheet(n, code, literals);
        if (!sheet) addReview(open, coreMessages().drift.dynamicSheet);
        else if (!sheets.has(sheet.node.start)) {
          sheets.add(sheet.node.start);
          const result = checkCss(sheet.css, ctx);
          const { start, end } = sheet.node.loc;
          for (const ignore of result.ignores) {
            ignores.push({ ...ignore, line: ignore.line + start.line - 1,
              sheet: { first: start.line, start: start.column + 2, last: end.line, end: end.column } });
          }
          for (const token of result.tokens) tokens.add(token);
          for (const f of result.findings) {
            if (f.rule === "parse-error") addReview(open, coreMessages().drift.dynamicSheet);
            // The host and local variables are unresolved here. Never offer a CSS file fix inside JS.
            if (f.rule === "parse-error" || f.rule === "unknown-token") continue;
            delete f.candidates;
            if (f.line === 1) f.column += start.column + 1;
            f.line += start.line - 1;
            findings.push(f);
          }
        }
      }
      if (/^[a-z]/.test(name) && ctx.rules.rawHtml.has(name)) {
        findings.push({
          rule: "raw-html",
          severity: ctx.rules.severity["raw-html"],
          file: ctx.file,
          line: open.loc.start.line,
          column: open.loc.start.column + 1,
          message: coreMessages().drift.rawHtml(name),
          text: `<${name}>`,
          element: name,
        });
      }
      checkIconButton(n, name);
      checkComposition(n, name);
      checkGrid(n, name);
      // An inline custom property is local to this element and its JSX subtree.
      // Do not allow a declaration on a sibling to mask an unresolved token.
      const style = open.attributes.find((a: Node) => a.type === "JSXAttribute" && a.name.name === "style");
      let value = style?.value?.expression;
      while (value?.type === "TSAsExpression" || value?.type === "TSSatisfiesExpression") value = value.expression;
      let scope = vars;
      if (value?.type === "ObjectExpression") {
        for (const prop of value.properties) {
          if (prop.type !== "ObjectProperty" || prop.key.type !== "StringLiteral" ||
              !/^--[\w-]+$/.test(prop.key.value) || prop.value.type === "NullLiteral") continue;
          if (scope === vars) scope = new Set(vars);
          scope.add(prop.key.value);
        }
      }
      const classes = open.attributes.find((a: Node) => a.type === "JSXAttribute" && ["className", "class"].includes(a.name.name));
      scope = classVars(classes?.value, scope);
      for (const attr of open.attributes) {
        if (attr.type !== "JSXAttribute") continue;
        const attrName = attr.name.name;
        if (attrName === "className" || attrName === "class") {
          const strings: StaticString[] = [];
          collectClasses(attr.value, strings);
          const opt = open.attributes.find((a: Node) => a.type === "JSXAttribute" && a.name.name === "unstyled");
          const unstyled = !!opt && (!opt.value || opt.value.expression?.value === true) &&
            !open.attributes.some((a: Node) => a.type === "JSXSpreadAttribute") &&
            !explicitLayout;
          checkClasses(strings, name, scope, unstyled);
          // With `render={<Button />}` the className lands on the rendered element, so that one decides.
          const rendered = renderedElement(open);
          const target = rendered === undefined ? systemElement(name) : rendered && systemElement(rendered);
          if (target) checkComponentClasses(strings, rendered || name, target, unstyled);
        } else if (attrName === "classNames" && attr.value?.expression?.type === "ObjectExpression") {
          // Slot names are keys, not utility classes. Inspect only the literal values.
          const strings: StaticString[] = [];
          for (const slot of attr.value.expression.properties as Node[]) {
            if (slot.type === "ObjectProperty") collectClasses(slot.value, strings);
          }
          checkClasses(strings, name, scope, true);
        } else if (attrName === "style" && attr.value?.expression) {
          // Custom properties need a cast in TypeScript, so a page color sits under `as CSSProperties`.
          let object = attr.value.expression as Node;
          if (ctx.marketing || ctx.observeColors) while (["TSAsExpression", "TSSatisfiesExpression"].includes(object.type)) object = object.expression;
          if ((ctx.marketing || ctx.observeColors) && object.type === "ObjectExpression") checkPageColors(object, name);
          if (attr.value.expression.type === "ObjectExpression") checkStyle(attr.value.expression, name);
        } else if (attr.value) {
          walk(attr.value, name);
        }
      }
      for (const child of n.children) walk(child, name, scope);
      return;
    }
    if (n.type === "CallExpression" && n.callee.type === "Identifier" && VARIANT_FNS.has(n.callee.name)) {
      const strings: StaticString[] = [];
      for (const a of n.arguments) collectVariantStrings(a, strings);
      checkClasses(strings);
    }
    for (const key of Object.keys(n)) {
      if (key === "loc" || key === "comments" || key === "leadingComments" || key === "trailingComments" || key === "innerComments") continue;
      const value = n[key];
      if (Array.isArray(value)) for (const v of value) walk(v, element, vars);
      else if (value && typeof value === "object" && typeof value.type === "string") walk(value, element, vars);
    }
  };
  walk(ast);
  interactionReview(ast, code, addReview);
  if (ctx.copy) findings.push(...checkCopy(ast, ctx));
  findings.push(...checkContent(ast, code, ctx, systemElement));
  findings.push(...checkImmersive(ast, code, ctx));

  return { findings, review, ignores, tokens, imports };
}

/**
 * Candidates for a class whose variable is deprecated, unknown or a primitive. A class that is just the
 * variable (`p-(--gap)`, `p-[var(--gap)]`) or a theme name (`bg-old-blue`) becomes the token's class;
 * a variable inside a longer value (`p-[calc(var(--gap)*2)]`) is swapped in place.
 */
function varCandidates(cls: string, verdict: ClassVerdict, element: string | undefined, ctx: CheckContext) {
  if (verdict.rule !== "deprecated-usage" && verdict.rule !== "unknown-token" && verdict.rule !== "primitive-usage") return undefined;
  const name = verdict.varName ?? verdict.token?.cssVar;
  if (!name) return undefined;
  const whole = !verdict.varName || verdict.arbitrary === verdict.varName || /^var\(\s*--[\w-]+\s*\)$/.test(verdict.arbitrary ?? "");
  const candidates = suggestForVar({
    theme: ctx.theme,
    rule: verdict.rule,
    name,
    token: verdict.rule === "deprecated-usage" ? verdict.token : undefined,
    element,
    property: verdict.property,
    spec: ctx.spec,
    format: (t) => (whole ? tokenClass(cls, verdict.prefix, t, ctx.theme) : swapVar(cls, name, t.cssVar)),
  });
  return candidates.length ? candidates : undefined;
}

// These are verification prompts. Source order cannot prove actual focus or motion behavior.
function interactionReview(ast: Node, code: string, add: (n: Node, reason: string) => void) {
  if (!/aria-controls|prefers-reduced-motion|IntersectionObserver/.test(code)) return;
  const nav = new Set<string>();
  const messages = coreMessages().drift;
  const literal = (n: Node, name: string) => {
    const v = n.attributes.find((a: Node) => a.name?.name === name)?.value;
    return v?.type === "StringLiteral" ? v.value : undefined;
  };
  visitNodes(ast, node => {
    const n = node as Node;
    if (n.type === "JSXOpeningElement") {
      const id = literal(n, "id");
      if (id && elementName(n.name) === "nav") nav.add(id);
      if (nav.has(literal(n, "aria-controls")) && attributeText(n, "aria-expanded") !== "absent"
        && !/\.focus\s*\(/.test(code)) add(n, messages.navFocus);
    }
    if (n.type === "MemberExpression" && n.property.name === "matches" && n.object.type === "CallExpression"
      && (n.object.callee.name ?? n.object.callee.property?.name) === "matchMedia"
      && /prefers-reduced-motion/.test(n.object.arguments[0]?.value ?? "")
      && !/\.onchange\b|\.addListener\(|addEventListener\(\s*["']change/.test(code)) add(n, messages.motionChange);
    if (n.type === "FunctionDeclaration" && n.id && code.includes("IntersectionObserver")) {
      // A visibility check around draw() alone leaves a self-scheduling callback active.
      for (const statement of n.body.body) {
        const body = statement.type === "IfStatement" ? statement.consequent : statement;
        if (body.type !== "ExpressionStatement") continue;
        const call = body.expression.right ?? body.expression;
        if (call.type !== "CallExpression" || call.callee.name !== "requestAnimationFrame" || call.arguments[0]?.name !== n.id.name) continue;
        const prefix = code.slice(n.body.start, statement.start);
        if (/\b(?:visible|inView|isVisible)\b/.test(prefix) && !/\breturn\b/.test(prefix)
          && !/\b(?:visible|inView|isVisible)\b/.test(code.slice(statement.start, call.start))) add(call, messages.offscreenLoop);
      }
    }
  });
}
