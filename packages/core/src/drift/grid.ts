import type { Node } from "../registry/analysis.js";

export const tracks = ["base", "md", "lg"];

export function unwrapGrid(node?: Node) {
  while (node && ["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression", "JSXExpressionContainer"].includes(node.type)) {
    node = node.expression;
  }
  return node;
}

// Classes that replace the grid, move a cell out of flow or set its own tracks. Do not
// confuse a parent flex-item utility (flex-1) with a display utility (flex).
function affectsTracks(classes: string, item: boolean) {
  if (/\[(?:display|position):/.test(classes)) return true;
  const placement = item ? /\bcol-(?:auto\b|start-|end-|span-|\[)|\[grid-(?:column|area)/ : /\bgrid-cols-|\[grid(?:-template(?:-columns)?)?:/;
  if (placement.test(classes)) return true;
  return classes.split(/\s+/).some(value => {
    const utility = value.split(":").at(-1)?.replace(/^!|!$/g, "") ?? "";
    if (utility === "hidden" || utility === "contents") return true;
    return item ? /^(absolute|fixed)$/.test(utility) : /^(?:inline(?:-block|-flex|-table)?|block|flex|flow-root|table|list-item)$/.test(utility);
  });
}

/** Numeric tracks cascade at md and lg. An unknown track stays unresolved until a later explicit value. */
export function gridSize(open: Node, prop: "columns" | "span" | "containerSpan", literal: (name: string) => string | undefined, local = false) {
  const item = prop !== "columns";
  const defaults = item ? [1, 1, 1] : local ? [1, 2, 12] : [4, 8, 12];
  const unknown = [NaN, NaN, NaN];
  const attrs = open.attributes as Node[];
  const value = (name: string) => unwrapGrid(attrs.findLast(a => a.name?.name === name)?.value);
  if (attrs.some(a => a.type === "JSXSpreadAttribute" || a.name?.name === "hidden")) return unknown;
  const classes = value("className");
  if (classes) {
    const text = classes.type === "StringLiteral" ? classes.value
      : classes.type === "Identifier" ? literal(classes.name) : undefined;
    if (text === undefined || affectsTracks(text, item)) return unknown;
  }
  const style = value("style");
  const overrides = item ? /^(?:display|position|grid(?:Column(?:Start|End)?|Area))$/ : /^(?:display|grid(?:Template(?:Columns)?)?)$/;
  if (style && (style.type !== "ObjectExpression" || style.properties.some((p: Node) =>
    p.type !== "ObjectProperty" || p.computed || overrides.test(p.key.name ?? p.key.value)))) return unknown;
  const source = attrs.findLast(a => a.name?.name === prop);
  if (!source) return defaults;
  const expr = unwrapGrid(source.value?.expression);
  if (expr?.type === "Identifier" && expr.name === "undefined") return defaults;
  const number = (n: Node | undefined) => n?.type === "NumericLiteral" && Number.isInteger(n.value) && n.value > 0 && n.value <= 12 ? n.value : NaN;
  if (expr?.type === "NumericLiteral") {
    // Numeric local spans fill the first track and split or fill the middle track.
    if (prop === "containerSpan") return [1, 1, number(expr)];
    return tracks.map(() => number(expr));
  }
  if (expr?.type !== "ObjectExpression") return unknown;
  let last = item ? 1 : NaN;
  return tracks.map(key => {
    const field = (expr.properties as Node[]).findLast(p => p.type !== "ObjectProperty" || p.computed || (p.key.name ?? p.key.value) === key);
    if (field) last = field.type === "ObjectProperty" && !field.computed ? number(unwrapGrid(field.value)) : NaN;
    return last;
  });
}
