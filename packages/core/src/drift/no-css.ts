import { hasThemeVar, isDefined, type ThemeIndex } from "./theme.js";

/**
 * Utilities and variants that look their value up in the theme and make no CSS when it is not there. Pottery clears
 * Tailwind's default theme, so `tracking-tight` and `sm:` are plain text until the tokens or the product's @theme name
 * them. The theme keys and fixed values are Tailwind 4.3's; no-css.test.ts compares them with the real compiler.
 */
interface Lookup {
  /** Theme namespaces it reads. The first names the missing variable in the message. */
  keys: string[];
  /** Values Tailwind knows without a theme. */
  fixed?: string[];
  /** Other values that need no theme: whole numbers, fractions, percentages. */
  pattern?: RegExp;
  /** A number is a multiple of `--spacing`. */
  multiples?: boolean;
  /** The utility without a value reads this variable (`shadow`, `rounded`). */
  bare?: string;
  /** The prefix is an everyday word (`block-title`), so only a value from a size scale counts. */
  sizesOnly?: boolean;
}

const FRACTION = /^[\d.]+\/[\d.]+$/;
const MULTIPLE = /^\d+(?:\.(?:0|25|5|75))?$/;
const SIZE_NAME = /^(?:xs|sm|md|lg|xl|\d+x[sl])$/;
const COLOR_WORDS = ["current", "inherit", "transparent"];

const spaced = (keys: string[], more: Partial<Lookup> = {}): Lookup => ({ ...more, keys: [...keys, "spacing"], fixed: ["px", ...(more.fixed ?? [])], multiples: true });
const sides = (base: string, suffixes = ["", "x", "y", "s", "e", "bs", "be", "t", "r", "b", "l"]) => suffixes.map((s) => base + s);

const LOOKUPS: [string[], Lookup][] = [
  [["tracking"], { keys: ["tracking"] }],
  [["leading"], spaced(["leading"], { fixed: ["none"] })],
  [["blur"], { keys: ["blur"], fixed: ["none"], bare: "--blur" }],
  [["backdrop-blur"], { keys: ["backdrop-blur", "blur"], fixed: ["none"], bare: "--blur" }],
  [["drop-shadow"], { keys: ["drop-shadow", "color"], fixed: ["none", "initial", ...COLOR_WORDS], bare: "--drop-shadow" }],
  [["shadow"], { keys: ["shadow", "color"], fixed: ["none", "initial", ...COLOR_WORDS], bare: "--shadow" }],
  [["inset-shadow"], { keys: ["inset-shadow", "color"], fixed: ["none", "initial", ...COLOR_WORDS] }],
  [["rounded", ...["t", "r", "b", "l", "s", "e", "tl", "tr", "br", "bl", "ss", "se", "es", "ee"].map((s) => `rounded-${s}`)], { keys: ["radius"], fixed: ["none", "full"], bare: "--radius" }],
  [["animate"], { keys: ["animate"], fixed: ["none"] }],
  [["aspect"], { keys: ["aspect"], fixed: ["auto", "square"], pattern: FRACTION }],
  [["perspective"], { keys: ["perspective"], fixed: ["none"], pattern: /^origin-/ }],
  [["columns"], { keys: ["columns", "container"], fixed: ["auto"], pattern: /^\d+$/ }],
  [["basis"], spaced(["flex-basis", "container"], { fixed: ["auto", "full"], pattern: FRACTION })],
  [["inline", "min-inline", "max-inline"], spaced(["container"], { pattern: FRACTION, sizesOnly: true })],
  [["block", "min-block", "max-block"], spaced([], { pattern: FRACTION, sizesOnly: true })],
  [["auto-cols"], spaced(["grid-auto-columns"], { fixed: ["auto", "min", "max", "fr"] })],
  [["auto-rows"], spaced(["grid-auto-rows"], { fixed: ["auto", "min", "max", "fr"] })],
  [["translate", "translate-x", "translate-y", "translate-z"], spaced(["translate"], { fixed: ["full", "none", "3d"], pattern: FRACTION })],
  [["indent"], spaced(["text-indent"])],
  [["border-spacing", "border-spacing-x", "border-spacing-y"], spaced(["border-spacing"])],
  [sides("scroll-m"), spaced(["scroll-margin"])],
  [sides("scroll-p"), spaced(["scroll-padding"])],
  [["mbs", "mbe"], spaced(["margin"], { fixed: ["auto"] })],
  [["pbs", "pbe"], spaced(["padding"])],
  [
    ["t", "r", "b", "l", "x", "y", "linear", "radial", "conic"].flatMap((side) => [`mask-${side}-from`, `mask-${side}-to`]),
    { keys: ["color"], fixed: COLOR_WORDS, pattern: /^\d+%$/, multiples: true },
  ],
  [["scrollbar-thumb", "scrollbar-track"], { keys: ["color"], fixed: COLOR_WORDS }],
];

const BY_PREFIX = new Map(LOOKUPS.flatMap(([prefixes, lookup]) => prefixes.map((p) => [p, lookup] as const)));

/** The theme variable a utility needs and the checked theme lacks. */
function utilityGap(utility: string, theme: ThemeIndex): string | undefined {
  const bare = BY_PREFIX.get(utility)?.bare;
  if (bare) return hasThemeVar(theme, bare) ? undefined : bare;
  // The longest prefix owns the value: `translate-x-4` is not `translate` with `x-4`.
  let prefix = utility;
  do prefix = prefix.slice(0, Math.max(prefix.lastIndexOf("-"), 0));
  while (prefix && !BY_PREFIX.has(prefix));
  const lookup = BY_PREFIX.get(prefix);
  const value = utility.slice(prefix.length + 1);
  // `[…]` and `(…)` carry their own value.
  if (!lookup || !value || /[[(]/.test(value) || lookup.pattern?.test(value)) return undefined;
  const name = value.split("/")[0];
  if (lookup.fixed?.includes(name) || lookup.keys.some((key) => hasThemeVar(theme, `--${key}-${name}`))) return undefined;
  if (lookup.multiples && MULTIPLE.test(name)) return hasThemeVar(theme, "--spacing") ? undefined : "--spacing";
  if (lookup.sizesOnly && !SIZE_NAME.test(name)) return undefined;
  const key = lookup.keys.includes("color") && !SIZE_NAME.test(name) ? "color" : lookup.keys[0];
  return `--${key}-${name}`;
}

/** The breakpoint or container width a variant needs and the checked theme lacks. Other variants are not judged. */
function variantGap(variant: string, theme: ThemeIndex): string | undefined {
  const [, container, range, name] = /^(?:not-)*(@)?(min-|max-)?([\w.-]+)(?:\/.+)?$/.exec(variant) ?? [];
  // A bare word may be anyone's variant; one named like a size is meant as a breakpoint.
  if (!name || (!container && !range && !SIZE_NAME.test(name))) return undefined;
  const variable = `--${container ? "container" : "breakpoint"}-${name}`;
  return hasThemeVar(theme, variable) || isDefined(theme, `${variant.replace(/^(?:not-)+/, "")}:`) ? undefined : variable;
}

/** The theme variable that has to exist before the class makes any CSS, or undefined when nothing is known to be missing. */
export function missingThemeVar(variants: string[], utility: string, theme: ThemeIndex): string | undefined {
  if (theme.open) return undefined;
  for (const variant of variants) {
    const gap = variantGap(variant, theme);
    if (gap) return gap;
  }
  return isDefined(theme, utility) ? undefined : utilityGap(utility, theme);
}
