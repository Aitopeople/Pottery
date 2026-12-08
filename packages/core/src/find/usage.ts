import type { ResolvedToken } from "../tokens/types.js";

/**
 * How code applies a token of each namespace. `{name}` is the token's utility name, `{var}` its CSS
 * variable. Namespaces Tailwind looks up by name get utilities (`bg-primary`); the rest are reached
 * through the variable (`(--motion-scale-enter)`, the v4 shorthand for `[var(--motion-scale-enter)]`).
 */
export interface NamespaceUsage {
  /** Forms to write, the usual one first. */
  write: string[];
  /** Words that name what the namespace styles, so "background" or "padding" finds it. */
  words: string[];
}

export const NAMESPACE_USAGE: Record<string, NamespaceUsage> = {
  color: { write: ["bg-{name}", "text-{name}", "border-{name}"], words: ["color", "colour", "background", "bg", "fill", "text", "foreground", "border"] },
  spacing: { write: ["p-{name}", "gap-{name}", "m-{name}"], words: ["spacing", "space", "padding", "margin", "gap"] },
  radius: { write: ["rounded-{name}"], words: ["radius", "rounded", "corner"] },
  text: { write: ["text-{name}"], words: ["text", "font", "size", "type", "typography"] },
  font: { write: ["font-{name}"], words: ["font", "family", "typeface"] },
  "font-weight": { write: ["font-{name}"], words: ["font", "weight", "bold"] },
  shadow: { write: ["shadow-{name}"], words: ["shadow", "elevation"] },
  breakpoint: { write: ["{name}:"], words: ["breakpoint", "responsive", "screen", "media"] },
  // Tailwind reads spacing names before container names for widths, so containers go by variable.
  container: { write: ["max-w-({var})"], words: ["container", "width", "max", "page"] },
  layout: { write: ["({var})"], words: ["layout", "page", "section", "gutter"] },
  "transition-duration": { write: ["duration-{name}"], words: ["duration", "transition", "motion", "animation", "time", "speed"] },
  ease: { write: ["ease-{name}"], words: ["ease", "easing", "timing", "curve", "transition", "motion"] },
  motion: { write: ["({var})"], words: ["motion", "animation", "scale", "offset", "slide"] },
  animate: { write: ["animate-{name}"], words: ["animate", "animation", "keyframes", "loading"] },
  // Component tokens are declared on the component's root; products override them there.
  component: { write: ["var({var})"], words: ["component"] },
};

/** Tailwind's own defaults (`--default-transition-duration` and the like): set by the theme, never written in code. */
export const HIDDEN_NAMESPACES = new Set(["default"]);

/** What each utility prefix styles, to put the form a query asks for first ("text color" → `text-*`). */
const PREFIX_WORDS: Record<string, string[]> = {
  bg: ["background", "bg", "fill", "surface"],
  text: ["text", "foreground", "fg", "label"],
  border: ["border", "line", "divider", "stroke"],
  outline: ["outline", "focus", "ring"],
  p: ["padding", "inset"],
  gap: ["gap", "between"],
  m: ["margin"],
  h: ["height", "control"],
};

const fill = (template: string, token: ResolvedToken) => template.replace("{name}", token.name).replace("{var}", token.cssVar);

/**
 * Color forms ordered by what the token's name says it is for: `fg` and `on-*` are text, `line` a
 * border, `focus` an outline. `fixed` when the name decides, so a query word cannot reorder them
 * (`bg-on-primary` is never the answer).
 */
function colorTemplates(name: string): { templates: string[]; fixed: boolean } {
  if (name === "focus") return { templates: ["outline-{name}", "ring-{name}"], fixed: true };
  if (name === "overlay") return { templates: ["bg-{name}"], fixed: true };
  if (/(^|-)fg(-|$)|^on-/.test(name)) return { templates: ["text-{name}", "bg-{name}", "border-{name}"], fixed: true };
  if (/(^|-)line(-|$)/.test(name)) return { templates: ["border-{name}", "bg-{name}", "text-{name}"], fixed: true };
  return { templates: NAMESPACE_USAGE.color.write, fixed: false };
}

function templatesFor(token: ResolvedToken): { templates: string[]; fixed: boolean } {
  if (token.namespace === "color") return colorTemplates(token.name);
  // Control heights live in spacing so h-control-md works; padding with them would be odd.
  if (token.namespace === "spacing" && token.name.startsWith("control-")) return { templates: ["h-{name}", "min-h-{name}"], fixed: true };
  return { templates: NAMESPACE_USAGE[token.namespace]?.write ?? ["var({var})"], fixed: false };
}

/** The usual form of a token as a template (`text-{name}` for `color.fg.default`). */
export function tokenTemplate(token: ResolvedToken): string {
  return templatesFor(token).templates[0];
}

export interface TokenWrite {
  /** The form to write. */
  write: string;
  /** Other forms for the same token. */
  also: string[];
}

/**
 * The utility (or variable form) for a token. `hints` are query words: a form whose prefix styles what
 * they name moves to the front, so "primary text" gives `text-primary` and "primary background" `bg-primary`.
 */
export function tokenWrite(token: ResolvedToken, hints: Iterable<string> = []): TokenWrite {
  const { templates, fixed } = templatesFor(token);
  const forms = templates.map((t) => ({ prefix: /^([a-z-]+?)-[{(]/.exec(t)?.[1] ?? "", form: fill(t, token) }));
  const words = new Set(hints);
  const preferred = fixed ? -1 : forms.findIndex((f) => PREFIX_WORDS[f.prefix]?.some((w) => words.has(w)));
  if (preferred > 0) forms.unshift(...forms.splice(preferred, 1));
  return { write: forms[0].form, also: forms.slice(1).map((f) => f.form) };
}

/** Every form a token can be written in, for matching a query that is itself a class (`bg-primary`). */
export function tokenForms(token: ResolvedToken): string[] {
  const { write, also } = tokenWrite(token);
  return [write, ...also, token.cssVar, `var(${token.cssVar})`, token.path];
}
