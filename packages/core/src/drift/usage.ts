import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { splitVariants } from "./classes.js";
import { hasName, type ThemeIndex } from "./theme.js";

/**
 * What a class changes about a component's look. `layout-only-classname` reports these on a
 * design-system component; a component can accept some through `meta.classNameAccepts`.
 */
export type ClassGroup = "color" | "background" | "border" | "radius" | "shadow" | "typography" | "padding" | "opacity" | "outline" | "motion";

export const CLASS_GROUPS: ClassGroup[] = ["color", "background", "border", "radius", "shadow", "typography", "padding", "opacity", "outline", "motion"];

/** Export name → class groups its `className` takes beyond placement; `*` for an export with no look of its own. */
export type ClassNameAccepts = Record<string, (ClassGroup | "*")[]>;

/** Parts a composable export needs in its subtree, or props that stand in for them. */
export interface CompositionRule {
  /** Export names that must all appear: `["DialogTitle"]`. */
  requires: string[];
  /** Props on the element that make the parts unnecessary: `["aria-label", "aria-labelledby"]` for a title. */
  orProps?: string[];
}

/** How a design-system component is meant to be used, from `meta` in its registry item. */
export interface ComponentUsage {
  /** Box takes background and border; a bare primitive part such as PopoverTrigger takes everything. */
  classNameAccepts?: ClassNameAccepts;
  /** Export name → the parts it requires: DialogContent requires DialogTitle. */
  composition?: Record<string, CompositionRule>;
}

/** Registry item name → usage metadata. */
export type UsageIndex = Map<string, ComponentUsage>;

/** Usage metadata from the design system's built registry index, as `registry build` writes it. */
export function loadUsageIndex(systemDir: string): UsageIndex {
  const usage: UsageIndex = new Map();
  const file = join(systemDir, "registry", "index.json");
  if (!existsSync(file)) return usage;
  try {
    const index = JSON.parse(readFileSync(file, "utf8")) as { items?: ({ name: string } & ComponentUsage)[] };
    for (const item of index.items ?? []) {
      if (item.classNameAccepts || item.composition) usage.set(item.name, { classNameAccepts: item.classNameAccepts, composition: item.composition });
    }
  } catch {
    // A broken index fails `registry build` and `add`; here it only means no usage metadata.
  }
  return usage;
}

/** `@/components/ui/<name>`, the alias the design system's own sources import each other with. */
export function defaultComponentOf(source: string): string | undefined {
  const m = /^@\/components\/ui\/(.+)$/.exec(source);
  if (!m) return undefined;
  // Catalog effects and recipes live one folder down: `effects/grain` is the item `grain`.
  const [first, second] = m[1].split("/");
  return (first === "effects" || first === "recipes") && second ? second : first;
}

const bareUtility = (cls: string) => splitVariants(cls).utility.replace(/^!/, "").replace(/!$/, "").replace(/^-/, "");

const TEXT_ALIGN = /^(left|center|right|justify|start|end)$/;
const TEXT_LAYOUT = /^(wrap|nowrap|balance|pretty|ellipsis|clip)$/;
const COLOR_VALUE = /^(#|rgb|hsl|oklch|oklab|lab|lch|color\(|color-mix|var\(--color)/i;

const COLOR_PREFIXES = [
  "bg", "text", "border", "border-x", "border-y", "border-t", "border-r", "border-b", "border-l", "border-s", "border-e", "divide",
  "outline", "ring", "ring-offset", "inset-ring", "fill", "stroke", "decoration", "caret", "accent", "placeholder", "from", "via", "to", "shadow", "inset-shadow",
].sort((a, b) => b.length - a.length);

/** A variant that applies only in one colour scheme: `dark:`, `[.dark_&]:`, `in-data-[color-scheme=dark]:`. */
const isSchemeVariant = (variant: string) => variant === "dark" || /\[[^\]]*\bdark\b/.test(variant);

/**
 * A colour utility under a dark-scheme variant (`dark:bg-surface-muted`, `[[data-color-scheme=dark]_&]:text-[#fff]`).
 * Only values that are clearly colours count: theme colours, palette names, colour keywords and colour
 * literals. `dark:hidden` or `dark:border-2` are not colour overrides.
 */
export function isThemeOverride(cls: string, theme: ThemeIndex): boolean {
  const { variants } = splitVariants(cls);
  if (!variants.some(isSchemeVariant)) return false;
  const u = bareUtility(cls);
  const prefix = COLOR_PREFIXES.find((p) => u.startsWith(`${p}-`));
  if (!prefix) return false;
  const rest = u.slice(prefix.length + 1);
  const arbitrary = /^\[(.+)\]$/.exec(rest)?.[1] ?? /^\((?:[a-z-]+:)?(--[\w-]+)(?:,[^)]+)?\)$/.exec(rest)?.[1];
  if (arbitrary !== undefined) return COLOR_VALUE.test(arbitrary.replace(/^color:/, "")) || arbitrary.startsWith("--color");
  const name = rest.split("/")[0];
  return !!hasName(theme, "color", name) || !!theme.productVars?.has(`--color-${name}`) || /^(transparent|current|white|black)$/.test(name) || /^[a-z]+-\d{2,3}$/.test(name);
}

/** Drop nested `[…]` and `(…)` groups, innermost first, so only the outer selector is left. */
function stripGroups(selector: string): string {
  let out = selector;
  for (let prev = ""; prev !== out; ) {
    prev = out;
    out = out.replace(/\[[^[\]]*\]|\([^()]*\)/g, "");
  }
  return out;
}

/**
 * A variant that styles what is inside or next to the element: `*:`, `**:`, or an arbitrary variant with a
 * combinator after `&` (`[&_svg]:`, `[&>*]:`, `[&+p]:`). `[&:hover]:`, an ancestor such as `[.dark_&]:`,
 * and named variants (`has-[…]:`, `group-hover:`, `data-[…]:`) are not reach-ins. Escaped characters and
 * combinators inside nested brackets or parentheses (`[&:is(>svg)]`, `[&[data-x="a_b"]]`) do not count.
 */
export function isReachIn(cls: string): boolean {
  return splitVariants(cls).variants.some((v) => {
    if (v === "*" || v === "**") return true;
    if (!v.startsWith("[") || !v.endsWith("]")) return false;
    const selector = stripGroups(v.slice(1, -1).replace(/\\./g, ""));
    return /&.*[_>+~]/.test(selector);
  });
}

/** `p-0!`, or `!p-0` as Tailwind 3 wrote it. */
export function isImportant(cls: string): boolean {
  const { utility } = splitVariants(cls);
  return utility.startsWith("!") || utility.endsWith("!");
}

/**
 * The look a class changes, or undefined for a class that only places the element (margin, size,
 * position, display, flex and grid item properties) or that Drift does not know. Unknown classes are
 * never reported: a false "restyles" verdict on a project's own class would be noise.
 */
export function restyleGroup(cls: string, theme: ThemeIndex): ClassGroup | undefined {
  const u = bareUtility(cls);
  if (/^p[xytrblse]?-/.test(u)) return "padding";
  if (/^rounded(-|$)/.test(u)) return "radius";
  if (/^(inset-)?shadow(-|$)/.test(u)) return "shadow";
  if (/^opacity-/.test(u)) return "opacity";
  if (/^(outline|ring|ring-offset|inset-ring)(-|$)/.test(u)) return "outline";
  if (/^(transition|duration|ease|delay|animate)(-|$)/.test(u)) return "motion";
  if (/^(font|leading|tracking)-/.test(u) && !/^font-(stretch|features)/.test(u)) return "typography";
  if (/^(uppercase|lowercase|capitalize|normal-case|italic|not-italic|underline|overline|line-through|no-underline)$/.test(u)) return "typography";
  if (/^bg-/.test(u)) return "background";
  if (/^(border|divide)(-|$)/.test(u) && !/^border-(collapse|separate|spacing)/.test(u)) return "border";
  if (/^(fill|stroke|caret|accent|placeholder|decoration|from|via|to)-/.test(u)) return "color";
  if (u.startsWith("text-")) {
    const rest = u.slice(5);
    if (TEXT_ALIGN.test(rest)) return "typography";
    if (TEXT_LAYOUT.test(rest)) return undefined;
    const arbitrary = /^\[(.+)\]$/.exec(rest)?.[1] ?? /^\((?:[a-z-]+:)?(--[\w-]+)(?:,[^)]+)?\)$/.exec(rest)?.[1];
    if (arbitrary !== undefined) return COLOR_VALUE.test(arbitrary) || arbitrary.startsWith("--color") ? "color" : "typography";
    const name = rest.split("/")[0];
    if (hasName(theme, "text", name) || theme.productVars?.has(`--text-${name}`)) return "typography";
    if (hasName(theme, "color", name) || theme.productVars?.has(`--color-${name}`) || /^(transparent|current|inherit|white|black)$/.test(name) || /-\d+$/.test(name)) return "color";
    return "typography";
  }
  return undefined;
}
