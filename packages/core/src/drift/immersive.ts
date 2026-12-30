import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Declaration, Root, Rule as CssRule, AtRule, ChildNode, Container } from "postcss";
import { coreMessages } from "../i18n/index.js";
import { isColor } from "../tokens/color.js";
import { hasExplicitLevel } from "./rules.js";
import { splitVariants } from "./classes.js";
import type { CheckContext } from "./css.js";
import type { Finding, RuleId } from "./types.js";

// Babel's AST, walked loosely: only the node shapes below are read.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/**
 * Rules for effects, scroll and motion (docs/plans/몰입형 인터랙티브 계획.md §8, with the patterns of
 * docs/research/몰입형 인터랙티브 조사 노트/interaction_scroll_testing.md §7.3). The contracts they enforce are
 * design-system/effects/README.md and design-system/recipes/README.md.
 */
export const IMMERSIVE_RULES = [
  "immersive-import",
  "raw-webgl",
  "effect-color-literal",
  "effect-remote-asset",
  "scroll-hidden-base",
  "animation-timeline-order",
  "non-passive-scroll-listener",
  "split-without-sr-text",
  "canvas-unlabeled",
  "cursor-hidden",
  "global-side-effect",
  "effect-hidden-by-opacity",
  "effect-nesting",
  "effect-page-budget",
  "scene-in-app",
  "scroll-style-read",
  "motion-config-reduced",
  "scroll-linked-motion-value",
  "pointer-effect-ungated",
  "naive-text-split",
  "raf-without-cleanup",
] as const;
export type ImmersiveRule = (typeof IMMERSIVE_RULES)[number];

// --- Where the rules apply ---------------------------------------------------------------------

/**
 * The design system's own implementation of what these rules guard: the effects runtime (a context of its
 * own, rAF loops, pointer and scroll listeners, layout reads on resize) and the motion base. Installed, they
 * live in `src/lib/effects/` and `src/lib/motion/`; in the design system's sources, in
 * `components/effects/{runtime,std}/`, the runtime's own entry files and `components/motion-base/`. A catalog
 * effect (`components/ui/effects/<name>.ts`) is not runtime: it is checked like any file.
 */
const RUNTIME_FILES = [
  /(^|\/)lib\/(effects|motion)\//,
  /(^|\/)components\/effects\/(runtime|std)\//,
  /(^|\/)components\/effects\/(canvas|define|index|types)\.tsx?$/,
  /(^|\/)components\/motion-base\//,
];
/** Recipes (`<components.dir>/recipes/`, `design-system/recipes/`): the sanctioned scenes and motion pieces. */
const RECIPE_FILES = /(^|\/)recipes\//;
/**
 * Rules that judge how a page uses scenes and motion, not how a piece is built: a recipe is not an app
 * screen, renders under its own PotteryMotionConfig and is budgeted where a page places it.
 */
const RECIPE_EXEMPT = new Set<ImmersiveRule>(["scene-in-app", "motion-config-reduced", "effect-page-budget"]);

export type ImmersiveScope = "runtime" | "recipe" | undefined;

export function immersiveScope(file: string): ImmersiveScope {
  const f = file.replace(/\\/g, "/");
  if (RUNTIME_FILES.some((r) => r.test(f))) return "runtime";
  if (RECIPE_FILES.test(f)) return "recipe";
  return undefined;
}

/** Whether a rule runs in this file at all: none in the runtime, most in recipes. */
export function immersiveApplies(file: string, rule: ImmersiveRule): boolean {
  const scope = immersiveScope(file);
  return scope !== "runtime" && !(scope === "recipe" && RECIPE_EXEMPT.has(rule));
}

// --- Registry metadata --------------------------------------------------------------------------

export type Tier = "T0" | "T1" | "T2" | "T3";
export type Surface = "marketing" | "app";

/** Effect tiers and recipe surfaces from the built registry index. */
export interface ImmersiveIndex {
  effects: Map<string, Tier>;
  /**
   * `effect.budgetWhen`: configurations of an effect that count as a lower tier in the page budget than its
   * tier (flow-field with one warp level). Absent for an effect without any.
   */
  budgets?: Map<string, BudgetWhen[]>;
  recipes: Map<string, Surface>;
}

/** One `budgetWhen` entry: with these prop values, count the layer as tier `as`. */
export interface BudgetWhen {
  props: Record<string, number | boolean | string>;
  as: Tier;
}

const TIERS = new Set(["T0", "T1", "T2", "T3"]);
export const TIER_COST: Record<Tier, number> = { T0: 0, T1: 1, T2: 3, T3: 5 };
/** What the layers of one `EffectCanvas` may cost. What several canvases on screen together cost is verify's to measure: a file does not say where they stand. */
export const CANVAS_BUDGET = 6;

export function emptyImmersiveIndex(): ImmersiveIndex {
  return { effects: new Map(), recipes: new Map() };
}

/**
 * Read `effect.tier` and `recipe.surface` off each item, wherever the build put them: under
 * `meta.pottery`, `meta`, `pottery` or flat on the item (the index flattens other metadata). An index without
 * them gives empty maps, and the rules that need them stay quiet.
 */
export function loadImmersiveIndex(systemDir: string): ImmersiveIndex {
  const out = emptyImmersiveIndex();
  const file = join(systemDir, "registry", "index.json");
  if (!existsSync(file)) return out;
  try {
    const index = JSON.parse(readFileSync(file, "utf8")) as { items?: Node[]; effects?: Node[]; recipes?: Node[] };
    const pick = (item: Node, key: string): Node => item?.meta?.pottery?.[key] ?? item?.meta?.[key] ?? item?.pottery?.[key] ?? item?.[key];
    // Effects and recipes have their own lists in the index (`effects`, `recipes`), beside `items`.
    for (const item of [...(index.items ?? []), ...(index.effects ?? []), ...(index.recipes ?? [])]) {
      if (typeof item?.name !== "string") continue;
      const tier = pick(item, "effect")?.tier;
      if (TIERS.has(tier)) out.effects.set(item.name, tier);
      const budgets = pick(item, "effect")?.budgetWhen;
      if (TIERS.has(tier) && Array.isArray(budgets)) {
        const entries = budgets.filter((b: Node) => b && typeof b.props === "object" && b.props && TIERS.has(b.as));
        if (entries.length) (out.budgets ??= new Map()).set(item.name, entries);
      }
      const recipe = pick(item, "recipe")?.surface;
      if (recipe === "marketing" || recipe === "app") out.recipes.set(item.name, recipe);
    }
  } catch {
    // A broken index fails `registry build`; here it only means no tiers or surfaces.
  }
  return out;
}

/** Scene recipes are marketing by contract (recipes/README.md) even before the index says so. */
const MARKETING_RECIPE = /^(scene-|parallax-)|^section-tone-shift$/;

const recipeSurface = (name: string, index: ImmersiveIndex): Surface | undefined => index.recipes.get(name) ?? (MARKETING_RECIPE.test(name) ? "marketing" : undefined);

// --- Shared patterns ----------------------------------------------------------------------------

/** three, React Three Fiber, OGL, GSAP, Lenis, shaders, Paper Design, LYGIA (and Lenis's old name). */
const IMMERSIVE_PACKAGE = /^(?:three|ogl|gsap|lenis|shaders|lygia)(?:\/|$)|^@react-three\/|^@paper-design\/|^@gsap\/|^@studio-freight\/(?:lenis|react-lenis)(?:\/|$)/;
const MOTION_PACKAGE = /^(?:motion|framer-motion)(?:\/|$)/;
const REMOTE = /^\s*(?:url\(\s*['"]?\s*)?(?:https?:)?\/\//i;
const WEBGL_KIND = /^(webgl2?|experimental-webgl|webgpu)$/i;
const SCROLL_EVENTS = new Set(["wheel", "mousewheel", "DOMMouseScroll", "touchmove", "touchstart"]);
const SCROLL_PROPS = new Set(["onWheel", "onWheelCapture", "onTouchMove", "onTouchMoveCapture", "onTouchStart", "onTouchStartCapture"]);
const POINTER_PROPS = new Set(["onPointerMove", "onPointerMoveCapture", "onMouseMove", "onMouseMoveCapture"]);
const POINTER_EVENTS = new Set(["pointermove", "mousemove"]);
/** A pointer gate anywhere in the file: a pointerType check or a fine-pointer / hover media query. */
const POINTER_GATE = /\bpointerType\b|\(\s*(?:any-)?pointer\s*:\s*fine\s*\)|\(\s*(?:any-)?hover\s*:\s*hover\s*\)/;
/** A project that renders Motion's config with reduced motion on. */
export const MOTION_CONFIG = /<PotteryMotionConfig\b|<MotionConfig\b[^>]*?\breducedMotion\s*=/;
const COMMON_LAYER_PROPS = new Set(["id", "key", "blend", "opacity", "visible", "mask", "maskMode", "transform", "children"]);
/** Motion style keys that move the element (opacity and colour change no position). */
const MOVING_STYLE_KEYS = new Set(["x", "y", "z", "translateX", "translateY", "translateZ", "rotate", "rotateX", "rotateY", "rotateZ", "scale", "skew", "skewX", "skewY", "transform"]);
const TEXTISH_NAME = /^(text|title|label|word|heading|headline|sentence|str|string|copy|caption|message|phrase|quote)$|(?:Text|Title|Label|Heading|Headline|Word|String|Copy|Caption|Message)$/;
const STRING_METHODS = new Set(["trim", "toUpperCase", "toLowerCase", "normalize", "toString", "trimStart", "trimEnd"]);
const EFFECT_HOOKS = /^use(Layout|Insertion)?Effect$/;
const REDUCED_HINT = /reduc/i;

function elementName(name: Node): string {
  if (name.type === "JSXIdentifier") return name.name;
  if (name.type === "JSXMemberExpression") return `${elementName(name.object)}.${name.property.name}`;
  if (name.type === "JSXNamespacedName") return `${name.namespace.name}:${name.name.name}`;
  return "?";
}

const attrOf = (open: Node, name: string): Node | undefined => open.attributes.find((a: Node) => a.type === "JSXAttribute" && a.name.name === name);
const valueOf = (attr: Node | undefined): Node | undefined => (attr?.value?.type === "JSXExpressionContainer" ? attr.value.expression : attr?.value);
const hasSpread = (open: Node) => open.attributes.some((a: Node) => a.type === "JSXSpreadAttribute");

function stringOf(n: Node | undefined): string | undefined {
  if (!n) return undefined;
  if (n.type === "StringLiteral") return n.value;
  if (n.type === "TemplateLiteral" && n.expressions.length === 0) return n.quasis[0]?.value.cooked ?? "";
  return undefined;
}

function isAriaHidden(open: Node): boolean {
  const attr = attrOf(open, "aria-hidden");
  if (!attr) return false;
  const v = valueOf(attr);
  if (!v) return true;
  return !((v.type === "BooleanLiteral" && v.value === false) || (v.type === "StringLiteral" && v.value === "false"));
}

/** "set" for any non-empty or unknown value, "empty" for `""`, absent otherwise. */
function attrSet(open: Node, name: string): boolean {
  const attr = attrOf(open, name);
  if (!attr?.value) return false;
  const value = valueOf(attr);
  if (["NullLiteral", "BooleanLiteral", "JSXEmptyExpression"].includes(value?.type) || (value?.type === "Identifier" && value.name === "undefined")) return false;
  const s = stringOf(value);
  return s === undefined || s.trim().length > 0;
}

function keyboardCanvas(open: Node, role: string | undefined): boolean {
  if (attrOf(open, "role") && role !== "region" && role !== "group") return false;
  const index = valueOf(attrOf(open, "tabIndex"));
  const handler = valueOf(attrOf(open, "onKeyDown"));
  return (index?.value === 0 || stringOf(index) === "0")
    && attrSet(open, "aria-describedby")
    && attrSet(open, "onKeyDown")
    && ["Identifier", "MemberExpression", "ArrowFunctionExpression", "FunctionExpression"].includes(handler?.type);
}

/** `document.body.style.cursor` for a member chain of plain names, undefined for anything computed. */
function memberPath(n: Node): string | undefined {
  if (n.type === "Identifier") return n.name;
  if (n.type === "ThisExpression") return "this";
  if (n.type !== "MemberExpression" && n.type !== "OptionalMemberExpression") return undefined;
  const object = memberPath(n.object);
  if (object === undefined) return undefined;
  if (!n.computed && n.property.type === "Identifier") return `${object}.${n.property.name}`;
  if (n.computed && n.property.type === "StringLiteral") return `${object}.${n.property.value}`;
  return undefined;
}

const isCall = (n: Node) => n?.type === "CallExpression" || n?.type === "OptionalCallExpression";
/** The called name: `foo` for foo(), `bar` for x.bar(). */
function calleeName(n: Node): string | undefined {
  const c = n.callee;
  if (c.type === "Identifier") return c.name;
  if ((c.type === "MemberExpression" || c.type === "OptionalMemberExpression") && !c.computed && c.property.type === "Identifier") return c.property.name;
  return undefined;
}
const isFunction = (n: Node) => n?.type === "ArrowFunctionExpression" || n?.type === "FunctionExpression" || n?.type === "FunctionDeclaration";

/** Visit every node under `root`; `fn` returning false skips the node's children. */
function visit(root: Node, fn: (n: Node, parent: Node | undefined) => void | false, parent?: Node): void {
  if (!root || typeof root.type !== "string") return;
  if (fn(root, parent) === false) return;
  for (const key of Object.keys(root)) {
    if (key === "loc" || key === "comments" || key.endsWith("Comments") || key === "extra") continue;
    const value = root[key];
    if (Array.isArray(value)) for (const v of value) visit(v, fn, root);
    else if (value && typeof value === "object" && typeof value.type === "string") visit(value, fn, root);
  }
}

function contains(root: Node, test: (n: Node) => boolean): boolean {
  let hit = false;
  visit(root, (n) => {
    if (hit) return false;
    if (test(n)) hit = true;
  });
  return hit;
}

/** The JSX a callback returns: an expression body or the argument of a return. */
function returnsJsx(fn: Node): boolean {
  if (!isFunction(fn)) return false;
  const jsx = (e: Node): boolean => {
    if (!e) return false;
    if (e.type === "JSXElement" || e.type === "JSXFragment") return true;
    if (e.type === "ParenthesizedExpression") return jsx(e.expression);
    if (e.type === "ConditionalExpression") return jsx(e.consequent) || jsx(e.alternate);
    if (e.type === "LogicalExpression") return jsx(e.right);
    return false;
  };
  if (fn.body.type !== "BlockStatement") return jsx(fn.body);
  return contains(fn.body, (n) => n.type === "ReturnStatement" && jsx(n.argument));
}

/** The JSX element a `.map` callback returns, when it returns one directly. */
function returnedElement(fn: Node): Node | undefined {
  if (!isFunction(fn)) return undefined;
  const unwrap = (e: Node): Node | undefined => (e?.type === "ParenthesizedExpression" ? unwrap(e.expression) : e?.type === "JSXElement" ? e : undefined);
  if (fn.body.type !== "BlockStatement") return unwrap(fn.body);
  const ret = fn.body.body.find((s: Node) => s.type === "ReturnStatement");
  return unwrap(ret?.argument);
}

/** Static class strings of a className value: unconditional parts only, or every branch with `all`. */
function classStrings(v: Node | undefined, all: boolean, out: string[] = []): string[] {
  if (!v) return out;
  switch (v.type) {
    case "StringLiteral":
      out.push(v.value);
      break;
    case "TemplateLiteral":
      for (const q of v.quasis) out.push(q.value.cooked ?? "");
      if (all) for (const e of v.expressions) classStrings(e, all, out);
      break;
    case "JSXExpressionContainer":
    case "ParenthesizedExpression":
    case "TSAsExpression":
      classStrings(v.expression, all, out);
      break;
    case "CallExpression":
      for (const a of v.arguments) classStrings(a, all, out);
      break;
    case "ArrayExpression":
      for (const e of v.elements) classStrings(e, all, out);
      break;
    case "ConditionalExpression":
      if (all) {
        classStrings(v.consequent, all, out);
        classStrings(v.alternate, all, out);
      }
      break;
    case "LogicalExpression":
      if (all) classStrings(v.right, all, out);
      break;
    case "ObjectExpression":
      if (all) for (const p of v.properties) if (p.type === "ObjectProperty") out.push(p.key.type === "StringLiteral" ? p.key.value : p.key.name ?? "");
      break;
  }
  return out;
}
const classesOf = (open: Node, all: boolean): string[] => {
  const attr = attrOf(open, "className") ?? attrOf(open, "class");
  return attr ? classStrings(attr.value, all).flatMap((s) => s.split(/\s+/)).filter(Boolean) : [];
};
const bare = (cls: string) => splitVariants(cls).utility.replace(/^!|!$/g, "");
const isBase = (cls: string) => splitVariants(cls).variants.length === 0;

/** A class that hides an element in its base style: opacity 0, invisible, moved or scaled to nothing. */
function hidingClass(cls: string): boolean {
  if (!isBase(cls)) return false;
  const u = bare(cls);
  if (u === "opacity-0" || u === "invisible" || /^scale-[xy]?-?0$/.test(u)) return true;
  return /^-?translate-[xy]-/.test(u) && !/^-?translate-[xy]-0$/.test(u);
}
/** A class that ties the element's animation to scroll. */
const scrollRevealClass = (cls: string) => /^scroll-reveal(-|$)/.test(bare(cls)) || /^\[animation-timeline:/.test(bare(cls));

// --- TSX ----------------------------------------------------------------------------------------

export function checkImmersive(ast: Node, code: string, ctx: CheckContext): Finding[] {
  const findings: Finding[] = [];
  const m = coreMessages().drift;
  const index = ctx.immersive ?? emptyImmersiveIndex();
  const seen = new Set<string>();
  const push = (rule: ImmersiveRule, node: Node, message: string, text: string, advisory = false) => {
    const severity = ctx.rules.severity[rule as RuleId];
    if (!severity || severity === "off" || !immersiveApplies(ctx.file, rule)) return;
    const loc = node.loc?.start ?? { line: 1, column: 0 };
    const key = `${rule}:${loc.line}:${loc.column}:${message}`;
    if (seen.has(key)) return;
    seen.add(key);
    const review = advisory && !hasExplicitLevel(ctx.rules, rule);
    findings.push({ rule: rule as RuleId, severity: review ? "warn" : severity, ...(review && { designReview: true as const }), file: ctx.file, line: loc.line, column: loc.column + 1, message, text });
  };
  if (immersiveScope(ctx.file) === "runtime") return findings;
  const slice = (n: Node) => code.slice(n.start ?? 0, n.end ?? 0);
  const body: Node[] = ast.program?.body ?? [];

  // Imports: local name → source and imported name.
  const imports = new Map<string, { source: string; imported: string }>();
  for (const stmt of body) {
    if (stmt.type !== "ImportDeclaration" || stmt.importKind === "type") continue;
    for (const spec of stmt.specifiers) {
      if (spec.importKind === "type") continue;
      const imported = spec.type === "ImportSpecifier" ? (spec.imported.name ?? spec.imported.value) : spec.type === "ImportDefaultSpecifier" ? "default" : "*";
      imports.set(spec.local.name, { source: stmt.source.value, imported });
    }
  }

  // Functions by name, for handlers and callbacks passed by name.
  const fnByName = new Map<string, Node>();
  visit(ast, (n) => {
    if (n.type === "FunctionDeclaration" && n.id) fnByName.set(n.id.name, n);
    if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && isFunction(n.init)) fnByName.set(n.id.name, n.init);
  });
  const resolveFn = (n: Node | undefined): Node | undefined => (isFunction(n) ? n : n?.type === "Identifier" ? fnByName.get(n.name) : undefined);

  // Effect layers: imported from `<alias>/effects/<name>`, or made here with layer(defineEffect({ tier })).
  const EFFECT_SOURCE = /(?:^|\/)effects\/([a-z][a-z0-9-]*)$/;
  const localTiers = new Map<string, Tier | undefined>();
  const localLayers = new Map<string, Tier | undefined>();
  visit(ast, (n) => {
    if (n.type !== "VariableDeclarator" || n.id.type !== "Identifier" || !isCall(n.init)) return;
    const name = calleeName(n.init);
    if (name === "defineEffect") {
      const tier = n.init.arguments[0]?.properties?.find((p: Node) => p.type === "ObjectProperty" && (p.key.name ?? p.key.value) === "tier");
      const value = stringOf(tier?.value);
      localTiers.set(n.id.name, value && TIERS.has(value) ? (value as Tier) : undefined);
    } else if (name === "layer") {
      const arg = n.init.arguments[0];
      localLayers.set(n.id.name, arg?.type === "Identifier" ? localTiers.get(arg.name) : stringOf(arg?.properties?.find((p: Node) => (p.key?.name ?? p.key?.value) === "tier")?.value) as Tier | undefined);
    }
  });
  const layerOf = (name: string): { tier?: Tier; budgetWhen?: BudgetWhen[] } | undefined => {
    const imp = imports.get(name);
    if (imp && !/(^|\/)lib\/effects/.test(imp.source)) {
      const effect = EFFECT_SOURCE.exec(imp.source)?.[1];
      if (effect) return { tier: index.effects.get(effect), budgetWhen: index.budgets?.get(effect) };
    }
    if (localLayers.has(name)) return { tier: localLayers.get(name) };
    return undefined;
  };
  const isCanvas = (name: string) => imports.get(name)?.imported === "EffectCanvas";
  const isScrollScene = (name: string) => imports.get(name.split(".")[0])?.imported === "ScrollScene";

  const appScreen = ctx.marketing ? undefined : ctx.appScreen ? m.appPathReason : undefined;

  // A <ScrollScene> the file renders is reported where it is rendered. Once the index says its recipe is a
  // marketing one, the import would report the same scene a second time, so the element's finding stands for it.
  const renderedScenes = new Set<string>();
  if (appScreen) {
    visit(ast, (n) => {
      if (n.type !== "JSXOpeningElement") return;
      const name = elementName(n.name);
      if (isScrollScene(name)) renderedScenes.add(imports.get(name.split(".")[0])!.source);
    });
  }

  // --- Imports: immersive-import, scene-in-app (recipes), motion-config-reduced ---
  const providesMotionConfig = MOTION_CONFIG.test(code);
  for (const stmt of body) {
    const source: string | undefined = stmt.source?.value;
    if (!source || !["ImportDeclaration", "ExportNamedDeclaration", "ExportAllDeclaration"].includes(stmt.type)) continue;
    const typeOnly = stmt.importKind === "type" || stmt.exportKind === "type" || (stmt.specifiers?.length > 0 && stmt.specifiers.every((s: Node) => s.importKind === "type"));
    if (typeOnly) continue;
    if (IMMERSIVE_PACKAGE.test(source)) push("immersive-import", stmt, m.immersiveImport(source), source);
    if (stmt.type === "ImportDeclaration" && MOTION_PACKAGE.test(source) && !providesMotionConfig) push("motion-config-reduced", stmt, m.motionConfigReduced(source), source);
    const recipe = /(?:^|\/)recipes\/([a-z][a-z0-9-]*)$/.exec(source)?.[1];
    const reportedAtElement = stmt.type === "ImportDeclaration" && renderedScenes.has(source);
    if (appScreen && recipe && recipeSurface(recipe, index) === "marketing" && !reportedAtElement) push("scene-in-app", stmt, m.sceneInApp(recipe, appScreen), source);
  }

  // --- Effect canvases: layer props, nesting and the page budget ---
  interface LayerNode {
    el: Node;
    name: string;
    tier?: Tier;
    visible: boolean;
    children: LayerNode[];
  }
  /**
   * The tier a layer counts as: its effect's, or lower when the props written on the element match a
   * `budgetWhen` entry. Only literals match (`levels={1}`); a prop left out or computed counts as the full tier,
   * so the budget is never undercounted.
   */
  const budgetTier = (open: Node, info: { tier?: Tier; budgetWhen?: BudgetWhen[] }): Tier | undefined => {
    if (!info.tier || !info.budgetWhen || hasSpread(open)) return info.tier;
    const literal = (name: string): number | boolean | string | undefined => {
      const attr = attrOf(open, name);
      if (!attr) return undefined;
      if (attr.value === null) return true;
      const v = valueOf(attr);
      if (v?.type === "NumericLiteral" || v?.type === "BooleanLiteral") return v.value;
      if (v?.type === "UnaryExpression" && v.operator === "-" && v.argument.type === "NumericLiteral") return -v.argument.value;
      return stringOf(v);
    };
    for (const entry of info.budgetWhen) if (Object.entries(entry.props).every(([prop, want]) => literal(prop) === want)) return entry.as;
    return info.tier;
  };

  /** Layer elements among JSX children, as readLayers sees them: fragments flattened, `cond && <X />` kept. */
  const readLayers = (children: Node[]): LayerNode[] => {
    const out: LayerNode[] = [];
    const add = (c: Node) => {
      if (!c) return;
      if (c.type === "JSXFragment") for (const k of c.children) add(k);
      else if (c.type === "JSXExpressionContainer") add(c.expression);
      else if (c.type === "LogicalExpression" && c.operator === "&&") add(c.right);
      else if (c.type === "ParenthesizedExpression") add(c.expression);
      else if (c.type === "JSXElement") {
        const name = elementName(c.openingElement.name);
        const info = layerOf(name);
        if (!info) return;
        const visible = valueOf(attrOf(c.openingElement, "visible"));
        out.push({ el: c, name, tier: budgetTier(c.openingElement, info), visible: !(visible?.type === "BooleanLiteral" && visible.value === false), children: readLayers(c.children) });
      }
    };
    for (const c of children) add(c);
    return out;
  };

  /** effect-nesting: a layer whose children could be its siblings, below it, with the same picture. */
  const checkNesting = (list: LayerNode[]) => {
    let below = false;
    for (const L of list) {
      if (!L.visible) continue;
      if (L.children.length && !below) {
        const open = L.el.openingElement;
        const blend = stringOf(valueOf(attrOf(open, "blend")));
        const opacity = valueOf(attrOf(open, "opacity"));
        const plain =
          !hasSpread(open) &&
          (blend === undefined ? !attrOf(open, "blend") : blend === "normal") &&
          !attrOf(open, "mask") &&
          !attrOf(open, "transform") &&
          (!opacity || (opacity.type === "NumericLiteral" && opacity.value === 1));
        if (plain) push("effect-nesting", open, m.effectNesting(L.name), `<${L.name}>`);
      }
      checkNesting(L.children);
      below = true;
    }
  };

  const unapproved = (text: string) => {
    if (!REMOTE.test(text)) return false;
    const url = text.trim().replace(/^url\(\s*['"]?/i, "").replace(/['"]?\)$/, "");
    try { return !ctx.effectOrigins?.includes(new URL(url).origin); }
    catch { return true; }
  };
  const canvasLimit = ctx.effectBudget?.canvasCost ?? CANVAS_BUDGET;
  const tiers = ctx.effectBudget?.tierLimits !== false;
  let t3 = 0;
  const checkBudget = (canvas: LayerNode[]) => {
    let t2 = 0;
    let cost = 0;
    let overBudget = false;
    const count = (list: LayerNode[]) => {
      for (const L of list) {
        if (!L.visible) continue;
        if (L.tier) {
          cost += TIER_COST[L.tier];
          const open = L.el.openingElement;
          if (tiers && L.tier === "T2" && ++t2 === 2) push("effect-page-budget", open, m.effectBudgetT2(L.name), `<${L.name}>`);
          if (tiers && L.tier === "T3" && ++t3 === 2) push("effect-page-budget", open, m.effectBudgetT3(L.name), `<${L.name}>`);
          if (cost > canvasLimit && !overBudget) {
            overBudget = true;
            push("effect-page-budget", open, m.effectBudgetCost(cost, canvasLimit), `<${L.name}>`);
          }
        }
        count(L.children);
      }
    };
    count(canvas);
  };

  /** effect-color-literal and effect-remote-asset: strings in a layer's own props. */
  const checkLayerProps = (open: Node, name: string) => {
    for (const attr of open.attributes) {
      if (attr.type !== "JSXAttribute" || typeof attr.name.name !== "string" || COMMON_LAYER_PROPS.has(attr.name.name)) continue;
      const prop = attr.name.name;
      const strings: Node[] = [];
      const collect = (v: Node) => {
        if (!v) return;
        if (v.type === "StringLiteral") strings.push(v);
        else if (v.type === "TemplateLiteral") strings.push(...v.quasis);
        else if (v.type === "JSXExpressionContainer" || v.type === "TSAsExpression" || v.type === "ParenthesizedExpression") collect(v.expression);
        else if (v.type === "ArrayExpression") v.elements.forEach(collect);
        else if (v.type === "ObjectExpression") for (const p of v.properties) if (p.type === "ObjectProperty") collect(p.value);
        else if (v.type === "ConditionalExpression") {
          collect(v.consequent);
          collect(v.alternate);
        }
      };
      collect(attr.value);
      for (const s of strings) {
        const text = s.type === "TemplateElement" ? (s.value.cooked ?? "") : s.value;
        if (unapproved(text)) push("effect-remote-asset", s, m.effectRemoteAsset(name, prop, text.trim()), text.trim());
        else if (s.type === "StringLiteral" && !/^\s*(--|var\()/.test(text) && isColor(text.trim())) push("effect-color-literal", s, m.effectColorLiteral(name, prop, text.trim()), `${prop}="${text}"`);
      }
    }
    const opacity = valueOf(attrOf(open, "opacity"));
    if ((opacity?.type === "NumericLiteral" && opacity.value === 0) || (opacity?.type === "StringLiteral" && Number(opacity.value) === 0 && opacity.value.trim() !== "")) {
      push("effect-hidden-by-opacity", attrOf(open, "opacity"), m.effectHiddenByOpacity(name), "opacity={0}");
    }
  };

  // --- split-without-sr-text ---
  /** An aria-hidden piece that carries text: letters or digits, or an expression such as `{char}`. */
  const textPiece = (c: Node): boolean => {
    if (c.type !== "JSXElement" || !isAriaHidden(c.openingElement)) return false;
    const name = elementName(c.openingElement.name);
    if (name === "svg" || /Icon$/.test(name)) return false;
    return c.children.some(
      (k: Node) => (k.type === "JSXText" && /[\p{L}\p{N}]/u.test(k.value)) || (k.type === "JSXExpressionContainer" && k.expression.type !== "JSXEmptyExpression" && k.expression.type !== "JSXElement"),
    );
  };
  const mapOfHidden = (e: Node): boolean => isCall(e) && calleeName(e) === "map" && !!returnedElement(e.arguments[0]) && isAriaHidden(returnedElement(e.arguments[0])!.openingElement);
  const mapOfElements = (e: Node): boolean => isCall(e) && calleeName(e) === "map" && returnsJsx(e.arguments[0]);
  // Repeated SVG geometry in a decorative logo does not split a word.
  // Keep SVG text and unknown renderers eligible for the original check.
  const mappedShape = (e: Node): boolean => {
    const fn = e.arguments[0];
    // A block may return text on an earlier branch. Only exempt a direct shape expression.
    if (!isFunction(fn) || fn.body.type === "BlockStatement") return false;
    const shape = returnedElement(fn);
    return !!shape && /^(path|circle|ellipse|rect|polygon|polyline|line)$/.test(elementName(shape.openingElement.name));
  };
  /** A visible element with text, or an sr-only one: the original the hidden pieces stand for. */
  const original = (c: Node): boolean => {
    if (c.type !== "JSXElement") return false;
    const open = c.openingElement;
    if (classesOf(open, true).includes("sr-only") || /VisuallyHidden$/.test(elementName(open.name))) return true;
    if (isAriaHidden(open)) return false;
    return contains(c, (n) => (n.type === "JSXText" && /[\p{L}\p{N}]/u.test(n.value)) || (n.type === "JSXExpressionContainer" && n.expression.type !== "JSXEmptyExpression"));
  };
  const checkSplit = (n: Node, ancestors: Node[]) => {
    const open = n.openingElement;
    const kids: Node[] = n.children;
    const pieces = kids.filter(textPiece);
    const mapped = kids.some((k) => k.type === "JSXExpressionContainer" && mapOfHidden(k.expression));
    const hiddenWrapper = kids.find(
      (k) => k.type === "JSXElement" && isAriaHidden(k.openingElement) && k.children.some((g: Node) =>
        g.type === "JSXExpressionContainer" && mapOfElements(g.expression) &&
        !(elementName(k.openingElement.name) === "svg" && mappedShape(g.expression))),
    );
    if (pieces.length < 2 && !mapped && !hiddenWrapper) return;
    if (attrSet(open, "aria-label") || attrSet(open, "aria-labelledby")) return;
    // Hidden itself or by an ancestor (a marquee's copy): nothing here is read anyway.
    if (isAriaHidden(open) || ancestors.some((a) => a.type === "JSXElement" && isAriaHidden(a.openingElement))) return;
    const group = new Set([...pieces, hiddenWrapper]);
    const parent = [...ancestors].reverse().find((a) => a.type === "JSXElement");
    const around = [...kids, ...(parent?.children ?? []).filter((k: Node) => k !== n)];
    if (around.some((k) => !group.has(k) && original(k))) return;
    const name = elementName(open.name);
    push("split-without-sr-text", open, m.splitWithoutSrText(name), `<${name}>`);
  };

  // --- Walk ---
  let rafCallbacks: Node[] = [];
  const scrollHandlers: Node[] = [];
  const ancestors: Node[] = [];
  const walk = (n: Node): void => {
    if (!n || typeof n.type !== "string") return;

    if (n.type === "JSXElement") {
      const open = n.openingElement;
      const name = elementName(open.name);
      const layer = layerOf(name);
      if (layer) checkLayerProps(open, name);
      if (isCanvas(name)) {
        const poster = valueOf(attrOf(open, "poster"));
        const src = stringOf(poster) ?? stringOf(poster?.properties?.find((p: Node) => p.type === "ObjectProperty" && (p.key.name ?? p.key.value) === "src")?.value);
        if (src !== undefined && unapproved(src)) push("effect-remote-asset", attrOf(open, "poster"), m.effectRemoteAsset("EffectCanvas", "poster", src.trim()), src.trim());
        const layers = readLayers(n.children);
        checkNesting(layers);
        checkBudget(layers);
      }
      if (appScreen && isScrollScene(name)) push("scene-in-app", open, m.sceneInApp(`<${name}>`, appScreen), `<${name}>`);
      if (name === "canvas" && !hasSpread(open)) {
        const role = stringOf(valueOf(attrOf(open, "role")));
        const labelled = attrSet(open, "aria-label") || attrSet(open, "aria-labelledby");
        if (!isAriaHidden(open) && role !== "presentation" && role !== "none" && !(labelled && (role === "img" || role === "application" || keyboardCanvas(open, role)))) push("canvas-unlabeled", open, m.canvasUnlabeled(), "<canvas>");
      }
      checkSplit(n, ancestors);
      checkClasses(open, name);
      for (const attr of open.attributes) {
        if (attr.type !== "JSXAttribute") continue;
        const attrName = attr.name.name;
        if (attrName === "style" && valueOf(attr)?.type === "ObjectExpression") checkStyleObject(valueOf(attr), open);
        if (attrName === "onScroll") scrollHandlers.push(valueOf(attr));
        if (SCROLL_PROPS.has(attrName)) {
          const fn = resolveFn(valueOf(attr));
          if (fn && callsPreventDefault(fn)) push("non-passive-scroll-listener", attr, m.nonPassiveScrollListener(attrName, "prevent"), attrName);
        }
        if (POINTER_PROPS.has(attrName) && !POINTER_GATE.test(code)) {
          const fn = resolveFn(valueOf(attr));
          if (fn && movesWithPointer(fn)) push("pointer-effect-ungated", attr, m.pointerEffectUngated(attrName), attrName);
        }
      }
      ancestors.push(n);
      for (const attr of open.attributes) walk(attr);
      for (const c of n.children) walk(c);
      ancestors.pop();
      return;
    }

    if (n.type === "ImportExpression" || (isCall(n) && n.callee.type === "Import") || (isCall(n) && n.callee.type === "Identifier" && n.callee.name === "require")) {
      const source = stringOf(n.source ?? n.arguments?.[0]);
      if (source && IMMERSIVE_PACKAGE.test(source)) push("immersive-import", n, m.immersiveImport(source), source);
    }

    if (isCall(n)) {
      const callee = calleeName(n);
      if (callee === "getContext") {
        const kind = stringOf(n.arguments[0]);
        if (kind && WEBGL_KIND.test(kind)) push("raw-webgl", n, m.rawWebgl(kind), slice(n));
      }
      if (callee === "requestAnimationFrame") {
        const fn = resolveFn(n.arguments[0]);
        if (fn) rafCallbacks.push(fn);
      }
      if (callee === "addEventListener") {
        const event = stringOf(n.arguments[0]);
        const handler = n.arguments[1];
        const opts = n.arguments[2];
        if (event === "scroll" && handler) scrollHandlers.push(handler);
        if (event && SCROLL_EVENTS.has(event)) {
          const passiveFalse = opts?.type === "ObjectExpression" && opts.properties.some((p: Node) => p.type === "ObjectProperty" && (p.key.name ?? p.key.value) === "passive" && p.value.type === "BooleanLiteral" && !p.value.value);
          const fn = resolveFn(handler);
          const modifiedOnly = fn && contains(fn.body, node => isCall(node) && calleeName(node) === "preventDefault")
            && !callsPreventDefault(fn);
          if (passiveFalse && !modifiedOnly) push("non-passive-scroll-listener", n, m.nonPassiveScrollListener(event, "passive"), slice(n.arguments[0]));
          else if (fn && callsPreventDefault(fn)) push("non-passive-scroll-listener", n, m.nonPassiveScrollListener(event, "prevent"), slice(n.arguments[0]));
        }
        if (event && POINTER_EVENTS.has(event) && !POINTER_GATE.test(code)) {
          const fn = resolveFn(handler);
          if (fn && movesWithPointer(fn)) push("pointer-effect-ungated", n, m.pointerEffectUngated(event), event);
        }
      }
      // document.body.style.setProperty(…), Object.assign(document.body.style, …)
      if (callee === "setProperty" && memberPath(n.callee.object) === "document.body.style") {
        const prop = stringOf(n.arguments[0]);
        if (prop === "cursor") {
          if (stringOf(n.arguments[1])?.trim() === "none") push("cursor-hidden", n, m.cursorHidden("document.body.style.cursor"), slice(n));
        }
        else push("global-side-effect", n, m.globalSideEffect("document.body.style", "style"), slice(n));
      }
      if (callee === "assign" && memberPath(n.callee) === "Object.assign" && memberPath(n.arguments[0] ?? {}) === "document.body.style") {
        push("global-side-effect", n, m.globalSideEffect("document.body.style", "style"), "Object.assign(document.body.style, …)");
      }
      if (EFFECT_HOOKS.test(callee ?? "") && isFunction(n.arguments[0])) checkRafCleanup(n, n.arguments[0]);
      if (callee === "map") checkNaiveSplit(n);
    }

    if (n.type === "AssignmentExpression") {
      const path = memberPath(n.left) ?? "";
      const rhs = n.right;
      const restores = stringOf(rhs) === "" || (rhs.type === "Identifier" && /prev|orig|saved|initial|old|before/i.test(rhs.name));
      if (/^(window|document|globalThis|self)\.on[a-z]+$/.test(path)) push("global-side-effect", n, m.globalSideEffect(path, "handler"), path);
      else if (/^document\.(body|documentElement)\.style\.cursor$/.test(path)) {
        if (stringOf(rhs)?.trim() === "none") push("cursor-hidden", n, m.cursorHidden(path), slice(n));
      } else if (/^document\.body\.style(\.|$)/.test(path) && !restores) push("global-side-effect", n, m.globalSideEffect(path, "style"), path);
    }

    if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && n.init && naiveSplit(n.init)) naiveVars.set(n.id.name, n.init);

    if (isFunction(n)) checkScrollLinked(n);

    for (const key of Object.keys(n)) {
      if (key === "loc" || key === "comments" || key.endsWith("Comments") || key === "extra") continue;
      const value = n[key];
      if (Array.isArray(value)) for (const v of value) walk(v);
      else if (value && typeof value === "object" && typeof value.type === "string") walk(value);
    }
  };

  // --- Class and style checks ---
  function customPointer(open: Node) {
    return !hasSpread(open) && stringOf(valueOf(attrOf(open, "role"))) === "application" &&
      (attrSet(open, "aria-label") || attrSet(open, "aria-labelledby")) &&
      (attrSet(open, "onPointerMove") || attrSet(open, "onMouseMove"));
  }
  function decoration(open: Node) {
    const hidden = attrOf(open, "aria-hidden");
    const value = valueOf(hidden);
    return !!hidden && (!value || value.value === true || value.value === "true") &&
      !hasSpread(open) && !attrOf(open, "tabIndex") && /^(?:motion\.)?(?:div|span|svg|path|img|i|canvas)$/.test(elementName(open.name));
  }
  function checkClasses(open: Node, name: string) {
    const attr = attrOf(open, "className") ?? attrOf(open, "class");
    if (attr) {
      for (const cls of classesOf(open, true)) if (bare(cls) === "cursor-none") push("cursor-hidden", attr, m.cursorHidden(cls), cls, customPointer(open));
      const base = classesOf(open, false);
      const marker = base.find(scrollRevealClass);
      const hiding = base.find(hidingClass);
      if (marker && hiding) push("scroll-hidden-base", attr, m.scrollHiddenBase(hiding, marker), hiding, decoration(open));
      const timeline = base.find((c) => /^\[animation-timeline:/.test(bare(c)));
      const shorthand = base.find((c) => (/^animate-/.test(bare(c)) && bare(c) !== "animate-none") || /^\[animation:/.test(bare(c)));
      if (timeline && shorthand) push("animation-timeline-order", attr, m.animationTimelineClasses(shorthand, timeline), `${shorthand} ${timeline}`);
    }
    // Motion: `initial={{ opacity: 0 }}` with whileInView hides the element in the server HTML.
    const initial = valueOf(attrOf(open, "initial"));
    if (attrOf(open, "whileInView") && initial?.type === "ObjectExpression") {
      const hidden = initial.properties.find(
        (p: Node) => p.type === "ObjectProperty" && (p.key.name ?? p.key.value) === "opacity" && p.value.type === "NumericLiteral" && p.value.value === 0,
      );
      if (hidden) push("scroll-hidden-base", hidden, m.scrollHiddenBase("initial={{ opacity: 0 }}", "whileInView"), "initial={{ opacity: 0 }}", decoration(open));
    }
    void name;
  }

  function checkStyleObject(obj: Node, open: Node) {
    let timeline: Node | undefined;
    let hidden: string | undefined;
    for (const p of obj.properties) {
      if (p.type !== "ObjectProperty") continue;
      const key = p.key.name ?? p.key.value;
      const value = stringOf(p.value);
      if (key === "cursor" && value === "none") push("cursor-hidden", p, m.cursorHidden("cursor: none"), "cursor: none", customPointer(open));
      if (key === "animationTimeline" && value !== "auto" && value !== "none") timeline = p;
      if (key === "animation" && timeline) push("animation-timeline-order", p, m.animationTimelineOrder(), "animation");
      if ((key === "opacity" && (p.value.value === 0 || value === "0")) || (key === "visibility" && value === "hidden")) hidden = `${key}: ${slice(p.value)}`;
    }
    if (timeline && hidden) push("scroll-hidden-base", timeline, m.scrollHiddenBase(hidden, "animationTimeline"), hidden, decoration(open));
  }

  // --- Handler bodies ---
  function callsPreventDefault(fn: Node): boolean {
    // A canvas may own modified zoom while leaving ordinary scrolling available.
    const cancel = (n: Node) => isCall(n) && calleeName(n) === "preventDefault";
    const param = fn.params?.[0]?.name;
    if (param && fn.body.type === "BlockStatement") {
      return fn.body.body.some((stmt: Node) => {
        if (stmt.type === "IfStatement" && !stmt.alternate &&
          [param + ".ctrlKey", param + ".metaKey"].includes(memberPath(stmt.test) ?? "")) return false;
        return contains(stmt, cancel);
      });
    }
    return contains(fn.body, cancel);
  }
  /** Writes a transform, a position or a CSS variable, or sets a motion value. */
  function movesWithPointer(fn: Node): boolean {
    return contains(fn.body, (n) => {
      if (n.type === "AssignmentExpression") return /\.style\.(transform|translate|rotate|scale|left|top|right|bottom|cssText)$/.test(memberPath(n.left) ?? "");
      if (!isCall(n)) return false;
      const name = calleeName(n);
      if (name === "setProperty") return /\.style$/.test(memberPath(n.callee.object) ?? "") || n.callee.object?.property?.name === "style";
      if (name === "set" && n.callee.object?.type === "Identifier") return motionValues.has(n.callee.object.name);
      return false;
    });
  }
  const motionValues = new Set<string>();
  visit(ast, (n) => {
    if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && isCall(n.init) && /^use(MotionValue|Spring)$/.test(calleeName(n.init) ?? "")) motionValues.add(n.id.name);
  });

  // --- raf-without-cleanup ---
  /** Functions that schedule themselves: `function tick() { …; requestAnimationFrame(tick) }`. */
  const loops = new Map<string, Node>();
  visit(ast, (n) => {
    const fn = n.type === "FunctionDeclaration" ? n : n.type === "VariableDeclarator" && isFunction(n.init) ? n.init : n.type === "FunctionExpression" && n.id ? n : undefined;
    const name = n.type === "VariableDeclarator" ? n.id?.name : fn?.id?.name;
    if (!fn || !name) return;
    if (contains(fn.body, (c) => isCall(c) && calleeName(c) === "requestAnimationFrame" && c.arguments[0]?.type === "Identifier" && c.arguments[0].name === name)) loops.set(name, fn);
  });
  function checkRafCleanup(call: Node, effect: Node) {
    if (!loops.size) return;
    const started = [...loops].filter(([name, fn]) => contains(effect.body, (n) => n === fn || (n.type === "Identifier" && n.name === name)));
    if (!started.length) return;
    if (contains(effect.body, (n) => isCall(n) && calleeName(n) === "cancelAnimationFrame")) return;
    // A cleanup that flips a flag the loop reads also stops it.
    const cleanup = effect.body.type === "BlockStatement" ? effect.body.body.find((s: Node) => s.type === "ReturnStatement" && isFunction(s.argument))?.argument : undefined;
    const flags = new Set<string>();
    if (cleanup) visit(cleanup.body, (n) => void (n.type === "AssignmentExpression" && n.left.type === "Identifier" && flags.add(n.left.name)));
    if (started.some(([, fn]) => contains(fn.body, (n) => n.type === "Identifier" && flags.has(n.name)))) return;
    push("raf-without-cleanup", call, m.rafWithoutCleanup(), calleeName(call) ?? "useEffect");
  }

  // --- naive-text-split ---
  const naiveVars = new Map<string, Node>();
  function textish(n: Node): boolean {
    if (!n) return false;
    if (n.type === "StringLiteral" || n.type === "TemplateLiteral") return true;
    if (n.type === "Identifier") return TEXTISH_NAME.test(n.name);
    if (n.type === "MemberExpression" && !n.computed) return TEXTISH_NAME.test(n.property.name ?? "");
    if (isCall(n)) {
      const name = calleeName(n);
      if (n.callee.type === "Identifier") return name === "String";
      return !!name && STRING_METHODS.has(name);
    }
    return false;
  }
  /** `.split("")`, `[...text]` or `Array.from(text)`: text cut into UTF-16 units. */
  function naiveSplit(n: Node): boolean {
    if (isCall(n) && calleeName(n) === "split" && n.callee.type !== "Identifier" && n.arguments.length === 1 && stringOf(n.arguments[0]) === "") return true;
    if (n.type === "ArrayExpression" && n.elements.length === 1 && n.elements[0]?.type === "SpreadElement") return textish(n.elements[0].argument);
    if (isCall(n) && memberPath(n.callee) === "Array.from" && n.arguments.length === 1) return textish(n.arguments[0]);
    return false;
  }
  function checkNaiveSplit(call: Node) {
    if (!returnsJsx(call.arguments[0])) return;
    const target = call.callee.object;
    if (!target) return;
    const split = naiveSplit(target) ? target : target.type === "Identifier" ? naiveVars.get(target.name) : undefined;
    if (split) push("naive-text-split", split, m.naiveTextSplit(slice(split)), slice(split));
  }

  // --- scroll-linked-motion-value ---
  function checkScrollLinked(fn: Node) {
    if (fn.body.type !== "BlockStatement") return;
    const scroll = new Set<string>();
    const derived = new Set<string>();
    const refs = (n: Node) => contains(n, (k) => k.type === "Identifier" && (scroll.has(k.name) || derived.has(k.name)));
    for (const stmt of fn.body.body) {
      if (stmt.type !== "VariableDeclaration") continue;
      for (const d of stmt.declarations) {
        if (!isCall(d.init)) continue;
        const name = calleeName(d.init);
        if (name === "useScroll") {
          if (d.id.type === "Identifier") scroll.add(d.id.name);
          else if (d.id.type === "ObjectPattern") for (const p of d.id.properties) if (p.value?.type === "Identifier") scroll.add(p.value.name);
        } else if (/^use(Transform|Spring|Velocity|MotionTemplate)$/.test(name ?? "") && d.id.type === "Identifier" && d.init.arguments.some(refs)) derived.add(d.id.name);
      }
    }
    if (!derived.size) return;
    if (contains(fn.body, (n) => (isCall(n) && /^use(ReducedMotion|ReducedMotionPreference|ReducedMotionConfig|Playback)$/.test(calleeName(n) ?? "")) || (n.type === "Identifier" && REDUCED_HINT.test(n.name)))) return;
    visit(fn.body, (n) => {
      if (n.type !== "JSXAttribute" || n.name.name !== "style" || valueOf(n)?.type !== "ObjectExpression") return;
      for (const p of valueOf(n).properties) {
        const key = p.type === "ObjectProperty" ? (p.key.name ?? p.key.value) : undefined;
        if (key && MOVING_STYLE_KEYS.has(key) && p.value.type === "Identifier" && derived.has(p.value.name)) push("scroll-linked-motion-value", p, m.scrollLinkedMotionValue(key, p.value.name), `${key}: ${p.value.name}`);
      }
    });
  }

  walk(ast);

  // scroll-style-read: layout reads in rAF loops and scroll handlers. A one-shot frame (measure after mount,
  // FLIP) reads once, not per frame, so only callbacks that schedule themselves count.
  const loopFns = new Set(loops.values());
  rafCallbacks = [...new Set(rafCallbacks)].filter((fn) => loopFns.has(fn));
  for (const fn of [...rafCallbacks, ...scrollHandlers.map(resolveFn).filter(Boolean)]) {
    const where = rafCallbacks.includes(fn) ? "raf" : "scroll";
    visit(fn.body ?? fn, (n) => {
      if (!isCall(n)) return;
      const name = calleeName(n);
      if (name === "getBoundingClientRect" || (name === "getComputedStyle" && (n.callee.type === "Identifier" || memberPath(n.callee) === "window.getComputedStyle"))) {
        push("scroll-style-read", n, m.scrollStyleRead(name, where), `${name}()`);
      }
    });
  }

  return findings;
}

// --- CSS ----------------------------------------------------------------------------------------

const inKeyframes = (node: ChildNode): boolean => {
  for (let p = node.parent as Container | undefined; p; p = p.parent as Container | undefined) {
    if (p.type === "atrule" && /keyframes$/i.test((p as AtRule).name)) return true;
  }
  return false;
};

/** immersive-import, animation-timeline-order, scroll-hidden-base and cursor-hidden in a stylesheet. */
export function checkImmersiveCss(root: Root, ctx: CheckContext): Finding[] {
  const findings: Finding[] = [];
  if (immersiveScope(ctx.file) === "runtime") return findings;
  const m = coreMessages().drift;
  const push = (rule: ImmersiveRule, node: ChildNode, message: string, text: string) => {
    const severity = ctx.rules.severity[rule as RuleId];
    if (!severity || severity === "off" || !immersiveApplies(ctx.file, rule)) return;
    findings.push({ rule: rule as RuleId, severity, file: ctx.file, line: node.source?.start?.line ?? 0, column: node.source?.start?.column ?? 0, message, text });
  };

  root.walkAtRules("import", (rule) => {
    const source = /^(?:url\()?\s*['"]([^'"]+)['"]/.exec(rule.params)?.[1];
    if (source && IMMERSIVE_PACKAGE.test(source)) push("immersive-import", rule, m.immersiveImport(source), source);
  });

  const blocks: Container[] = [];
  root.walk((node) => {
    if ((node.type === "rule" || node.type === "atrule") && (node as CssRule | AtRule).nodes && !inKeyframes(node)) blocks.push(node as Container);
  });
  for (const block of blocks) {
    const decls = (block.nodes ?? []).filter((n): n is Declaration => n.type === "decl");
    let timeline: Declaration | undefined;
    let hidden: Declaration | undefined;
    for (const d of decls) {
      const prop = d.prop.toLowerCase();
      const value = d.value.trim().toLowerCase();
      if (prop === "cursor" && value === "none") push("cursor-hidden", d, m.cursorHidden("cursor: none"), `${d.prop}: ${d.value}`);
      if (prop === "animation-timeline" && value !== "auto" && value !== "none") timeline = d;
      if (prop === "animation" && timeline) push("animation-timeline-order", d, m.animationTimelineOrder(), `${d.prop}: ${d.value}`);
      if (
        (prop === "opacity" && /^0(\.0+)?%?$/.test(value)) ||
        (prop === "visibility" && value === "hidden") ||
        (prop === "translate" && !/^(0|none|0px|0 0|0px 0px)$/.test(value) && !value.startsWith("var(")) ||
        (prop === "transform" && /translate|scale\(\s*0\s*\)/.test(value) && !/^none$/.test(value))
      ) {
        hidden ??= d;
      }
    }
    if (timeline && hidden) push("scroll-hidden-base", hidden, m.scrollHiddenBase(`${hidden.prop}: ${hidden.value}`, "animation-timeline"), `${hidden.prop}: ${hidden.value}`);
  }
  return findings;
}
