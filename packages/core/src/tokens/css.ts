import { tailwindDefaults } from "./tailwind.js";
import type { ResolvedToken, TokenSet } from "./types.js";

/** Namespaces whose px values are emitted in rem so they follow the user's font size. */
const REM_NAMESPACES = new Set(["spacing", "text", "radius", "breakpoint", "container", "layout"]);
/** Tailwind namespaces the generator must always emit, because `--*: initial` removes the defaults. */
export const REQUIRED_NAMESPACES = ["breakpoint", "container"];

/**
 * The widths `max-w-md` and its siblings have in Tailwind's default theme. Tailwind reads `--max-width-*` before
 * `--spacing-*`, so without them `max-w-md` is the 16px of spacing.md. `w-md` and the other sizes read spacing.
 */
export const MAX_WIDTHS: Record<string, string> = {
  "3xs": "16rem", "2xs": "18rem", xs: "20rem", sm: "24rem", md: "28rem", lg: "32rem", xl: "36rem", "2xl": "42rem",
  "3xl": "48rem", "4xl": "56rem", "5xl": "64rem", "6xl": "72rem", "7xl": "80rem", prose: "65ch",
};

export function pxToRem(value: string): string {
  const match = /^(-?\d+(?:\.\d+)?)px$/.exec(value.trim());
  if (!match) return value;
  const px = Number(match[1]);
  if (px === 0) return "0";
  return `${Number((px / 16).toFixed(4))}rem`;
}

function formatValue(token: ResolvedToken, mode: "light" | "dark"): string {
  const value = token[mode];
  return REM_NAMESPACES.has(token.namespace) ? pxToRem(value) : value;
}

export function tokenCssValue(token: ResolvedToken): string {
  // `--x: inherit` would inherit the variable. Without a value, `font-family: var(--x)` falls back to the text around it.
  if (token.light === "inherit") return "initial";
  if (token.type === "color" && token.light !== token.dark) {
    return `light-dark(${token.light}, ${token.dark})`;
  }
  return formatValue(token, "light");
}

/**
 * A component token keeps its reference as a variable (`var(--radius-md)`), so it follows mode and
 * density changes of the semantic token where the component sits.
 */
export function componentTokenValue(token: ResolvedToken, set: TokenSet): string {
  const ref = typeof token.ref === "string" ? /^\{([^}]+)\}$/.exec(token.ref.trim())?.[1] : undefined;
  const target = ref ? set.semantic.find((t) => t.path === ref) : undefined;
  if (target) return `var(${target.cssVar})`;
  return token.type === "dimension" ? pxToRem(token.light) : token.light;
}

/**
 * `[data-slot="button"] { --button-radius: var(--radius-md); }` blocks, one per component slot, each followed by
 * the rules that let a value set on an ancestor (`<div style="--button-radius: 0">`) through. The query reads the
 * parent, where the token has no value unless something set it. A browser without style queries keeps the default.
 */
export function componentRules(set: TokenSet, important = false, slots?: ReadonlySet<string>): string[] {
  const bySlot = new Map<string, ResolvedToken[]>();
  for (const t of set.semantic) if (t.namespace === "component" && t.slot && (slots?.has(t.slot) ?? true)) bySlot.set(t.slot, [...(bySlot.get(t.slot) ?? []), t]);
  const flag = important ? " !important" : "";
  return [...bySlot].flatMap(([slot, tokens]) => [
    `[data-slot="${slot}"] { ${tokens.map((t) => `${t.cssVar}: ${componentTokenValue(t, set)}${flag};`).join(" ")} }`,
    ...tokens.map((t) => `@container style(${t.cssVar}) { [data-slot="${slot}"] { ${t.cssVar}: inherit${flag}; } }`),
  ]);
}

const KEYFRAMES: Record<string, string> = {
  spin: "to { transform: rotate(360deg); }",
  pulse: "50% { opacity: 0.5; }",
  // A bar a third of the track wide enters from the left edge and leaves past the right one.
  "progress-slide": "from { translate: -100% 0; } to { translate: 300% 0; }",
};

/**
 * `dark:`, `motion-reduce:` and `motion-safe:` read the same two sources as the tokens: the system setting, and
 * `data-color-scheme` / `data-motion` on an ancestor. Without the attribute the system setting decides.
 * `:where()` keeps the specificity of Tailwind's media-only variants. Tailwind cannot negate a variant with two
 * rules, so the `not-` forms its own variants allow are written out.
 */
const variant = (name: string, ...rules: string[]) => [`@custom-variant ${name} {`, ...rules.map((r) => `  ${r}`), "}"];
const within = (attribute: string) => `:where([${attribute}], [${attribute}] *)`;

function schemeVariant(name: string, media: string, own: string, other: string): string[] {
  const [on, off] = [`data-color-scheme="${own}"`, `data-color-scheme="${other}"`];
  return variant(
    name,
    `@media ${media} { &:not(${within(off)}) { @slot; } }`,
    // A region of the other scheme inside this one keeps its own.
    `&${within(on)}:not(:where([${on}] [${off}], [${on}] [${off}] *)) { @slot; }`,
  );
}

const REDUCE = within('data-motion="reduce"');
const reduce = ["@media (prefers-reduced-motion: reduce) { @slot; }", `&${REDUCE} { @slot; }`];
const safe = [`@media (prefers-reduced-motion: no-preference) { &:not(${REDUCE}) { @slot; } }`];
const VARIANTS = [
  "/* Variants that follow the product's attributes as well as the system setting. */",
  ...schemeVariant("dark", "(prefers-color-scheme: dark)", "dark", "light"),
  ...schemeVariant("not-dark", "not (prefers-color-scheme: dark)", "light", "dark"),
  ...variant("motion-reduce", ...reduce),
  ...variant("not-motion-safe", ...reduce),
  ...variant("motion-safe", ...safe),
  ...variant("not-motion-reduce", ...safe),
  "",
];

export const GENERATED_BANNER = "Generated by `pottery tokens build`. Do not edit: change tokens/seeds.json, overrides.json or definitions.json instead.";

/**
 * Emit the Tailwind v4 token stylesheet. Semantic tokens go into @theme (they become utilities);
 * primitives go into :root only, so they are reachable as variables but never as utilities.
 */
export function renderTokensCss(set: TokenSet, includeDefaults = true): string {
  for (const ns of REQUIRED_NAMESPACES) {
    if (!set.semantic.some((t) => t.namespace === ns)) {
      throw new Error(`Token build: no "${ns}" tokens. Removing Tailwind's default theme also removes ${ns} utilities, so definitions.json must define them.`);
    }
  }
  const lines: string[] = [`/* ${GENERATED_BANNER} */`, "", "@theme {", "  --*: initial;", "}", "", "@theme {"];
  for (const [name, width] of Object.entries(MAX_WIDTHS)) lines.push(`  --max-width-${name}: ${width};`);
  for (const token of set.semantic) {
    if (token.namespace === "component") continue;
    lines.push(`  ${token.cssVar}: ${tokenCssValue(token)};`);
    if (token.lineHeight) lines.push(`  ${token.cssVar}--line-height: ${token.lineHeight};`);
  }
  // `--*: initial` also drops Tailwind's keyframes; restore the ones the animate tokens name.
  for (const token of set.semantic.filter((t) => t.namespace === "animate")) {
    const name = token.light.split(/\s+/)[0];
    if (KEYFRAMES[name]) lines.push(`  @keyframes ${name} { ${KEYFRAMES[name]} }`);
  }
  lines.push("}", "");
  // Fill unclaimed names at default priority. Semantic tokens and product @theme declarations win.
  if (includeDefaults) {
    const taken = new Set([...set.semantic.map(t => t.cssVar), ...Object.keys(MAX_WIDTHS).map(name => `--max-width-${name}`)]);
    lines.push(...tailwindDefaults(taken), "");
  }
  // Let the same utility select both the template and its track count. Arbitrary
  // templates produce a non-numeric value, so the fraction falls back to auto.
  lines.push(
    "@utility grid-cols-* { &:where([data-grid-cascade]) { --ptry-tracks: --value(integer, [*]); } }",
    "@layer base {",
    "  :where([data-slot=grid]) { --ptry-tracks: initial; }",
    "  :where([data-grid-fraction]) { grid-column: span round(up, calc(var(--ptry-tracks) * var(--ptry-fraction) / 12), 1); }",
    "}",
  );
  // Let Tailwind apply its actual cascade (including custom container queries)
  // to the spacing used by subgrid slots. Never reserve a gap for an empty track.
  const owners = ':where([data-card-align], [data-slot="card"], [data-slot="card-header"], [data-slot="stat"], [data-slot="stat-grid"])';
  lines.push(
    `@layer base { ${owners} { --ptry-row: initial; }`,
    '  :where([data-card-align]) { --cards-row-gap: var(--ptry-row, var(--spacing-md)); }',
    '  :where([data-slot="card"]) { --card-body-gap: var(--ptry-row, var(--spacing-md)); }',
    '  :where([data-slot="card-header"]) { --card-header-gap: var(--ptry-row, 0px); }',
    '  :where([data-slot="stat-grid"]) { --stats-row-gap: var(--ptry-row, var(--spacing-lg)); }',
    '  :where([data-slot="stat"]) { --ptry-stat-gap: var(--ptry-row, var(--stat-gap)); }',
    "}",
  );
  for (const utility of ["gap", "gap-y"]) {
    lines.push(`@utility ${utility}-* { &${owners} {`,
      ...(includeDefaults ? ["  --ptry-row: calc(--value(number) * var(--spacing, 0.25rem));"] : []),
      "  --ptry-row: --value(--spacing-*, [*]);",
      "} }", `@utility ${utility}-px { &${owners} { --ptry-row: 1px; } }`);
  }
  // Only automatic CardGroup tracks wait for their two-column breakpoint.
  lines.push(...variant("ptry-peer",
    "&:where([data-card-custom]) { @slot; }",
    "@container cards (width >= 34rem) { &:where(:not([data-card-custom])) { @slot; } }"));
  lines.push(...VARIANTS, ":root {", "  color-scheme: light dark;");
  for (const p of set.primitives) lines.push(`  ${p.cssVar}: ${p.value};`);
  lines.push(
    "}",
    "",
    '[data-color-scheme="light"] { color-scheme: light; }',
    '[data-color-scheme="dark"] { color-scheme: dark; }',
    // Inherited text keeps the colour computed outside the region. In the base layer without specificity, the
    // element's own classes and the product's base styles win.
    ...(set.semantic.some((t) => t.cssVar === "--color-fg") ? ["@layer base { :where([data-color-scheme]) { color: var(--color-fg); } }"] : []),
    "",
    ...reducedMotionRules(set),
    "/* Component tokens: declared on the component root so references resolve where the component sits. */",
    ...componentRules(set),
    "",
  );
  return lines.join("\n");
}

/**
 * Movement tokens under reduced motion: the system preference, and `data-motion="reduce"` on an ancestor
 * (a product setting or the dashboard preview's switch). Unlayered, so they beat the @theme values.
 */
function reducedMotionRules(set: TokenSet, important = false): string[] {
  const reduced = set.semantic.filter((t) => t.reducedMotion !== undefined && t.namespace !== "component");
  if (!reduced.length) return [];
  const decls = reduced.map((t) => `${t.cssVar}: ${t.reducedMotion}${important ? " !important" : ""};`).join(" ");
  return [
    "/* Reduced motion: movement tokens fall back so components only fade. */",
    `@media (prefers-reduced-motion: reduce) { :root { ${decls} } }`,
    `[data-motion="reduce"] { ${decls} }`,
    "",
  ];
}

/** Package consumers load this small delta after the package theme. Keep slot references live. */
export function renderProjectCss(base: TokenSet, set: TokenSet): string {
  const original = new Map(base.semantic.map(t => [t.path, t]));
  const primitives = new Map(base.primitives.map(t => [t.path, t.value]));
  const changed = set.semantic.filter(t => {
    const old = original.get(t.path);
    if (!old) return true;
    if (t.slot) return componentTokenValue(t, set) !== componentTokenValue(old, base);
    return tokenCssValue(t) !== tokenCssValue(old) || t.lineHeight !== old.lineHeight || t.reducedMotion !== old.reducedMotion;
  });
  const theme = changed.filter(t => !t.slot).flatMap(t => [
    `  ${t.cssVar}: ${tokenCssValue(t)};`,
    ...(t.lineHeight ? [`  ${t.cssVar}--line-height: ${t.lineHeight};`] : []),
  ]);
  const root = set.primitives.filter(t => primitives.get(t.path) !== t.value).map(t => `  ${t.cssVar}: ${t.value};`);
  const slots = new Set(changed.flatMap(t => t.slot ?? []));
  return [
    ...(theme.length ? ["@theme static {", ...theme, "}"] : []),
    ...(root.length ? [":root {", ...root, "}"] : []),
    ...reducedMotionRules({ ...set, semantic: changed }),
    ...componentRules(set, false, slots),
    "",
  ].join("\n");
}

/** What a scheme of its own, a font of its own or a moving token needs besides the variables. */
function pageThemeRules(name: string, scheme: "light" | "dark" | undefined, base: TokenSet, set: TokenSet): string[] {
  const at = `[data-page-theme="${name}"]`;
  const original = new Map(base.semantic.map((t) => [t.path, t]));
  // The breakpoints and containers are compiled into media queries, and the defaults belong to the document.
  const changed = set.semantic.filter((t) => {
    const old = original.get(t.path)!;
    if (["breakpoint", "container", "default", "animate"].includes(t.namespace)) return false;
    if (t.slot) return componentTokenValue(t, set) !== componentTokenValue(old, base);
    return tokenCssValue(t) !== tokenCssValue(old) || t.lineHeight !== old.lineHeight || t.reducedMotion !== old.reducedMotion;
  });
  const own = changed.filter((t) => !t.slot).flatMap((t) => [
    `  ${t.cssVar}: ${tokenCssValue(t)};`,
    ...(t.lineHeight ? [`  ${t.cssVar}--line-height: ${t.lineHeight};`] : []),
  ]);
  // An inherited font was computed outside the region.
  if (changed.some((t) => t.cssVar === "--font-sans")) own.push("  font-family: var(--font-sans);");
  const slots = new Map<string, ResolvedToken[]>();
  for (const t of changed) if (t.slot) slots.set(t.slot, [...(slots.get(t.slot) ?? []), t]);
  // The page's value would win over the reduced one set further out.
  const reduced = changed.filter((t) => !t.slot && t.reducedMotion !== undefined).map((t) => `${t.cssVar}: ${t.reducedMotion};`).join(" ");
  return [
    `${at} {`, ...own, "}",
    // An element with a scheme of its own keeps it: a popup from a light section of a dark page carries both attributes.
    ...(scheme ? [`${at}:not([data-color-scheme]) { color-scheme: ${scheme}; }`] : []),
    // As for the product's own values, one set on an ancestor inside the page comes through (componentRules).
    ...[...slots].flatMap(([slot, tokens]) => [
      `${at} [data-slot="${slot}"] { ${tokens.map((t) => `${t.cssVar}: ${componentTokenValue(t, set)};`).join(" ")} }`,
      ...tokens.map((t) => `@container style(${t.cssVar}) { ${at} [data-slot="${slot}"] { ${t.cssVar}: inherit; } }`),
    ]),
    ...(reduced ? [
      `@media (prefers-reduced-motion: reduce) { ${at} { ${reduced} } }`,
      `[data-motion="reduce"] ${at}, ${at}[data-motion="reduce"], ${at} [data-motion="reduce"] { ${reduced} }`,
    ] : []),
    "",
  ];
}

/**
 * `pottery/themes.css`: each page theme's tokens where they differ from the product's, on the element that carries
 * `data-page-theme`. Utilities and components read the variables, so they follow without classes of their own.
 * `product` holds the theme variables the product's own stylesheets name.
 */
export function renderPageThemesCss(base: TokenSet, themes: { theme: { name: string; scheme?: "light" | "dark" }; set: TokenSet }[], product: ReadonlySet<string> = new Set()): string {
  const taken = new Set([...base.semantic.map((t) => t.cssVar), ...Object.keys(MAX_WIDTHS).map((name) => `--max-width-${name}`), ...product]);
  return [
    "/* Generated by `pottery tokens build` from pottery/themes/*.json. Do not edit. */",
    // Tailwind's own scale (`text-7xl`, `py-24`, `bg-amber-400`), which tokens.css clears, for marketing pages. The theme
    // is one for the whole document, so Drift is what keeps these names off app screens.
    ...(themes.length ? ["/* Tailwind's default theme where neither the tokens nor the product name a value. For marketing pages. */", ...tailwindDefaults(taken), ""] : []),
    // Inherited text keeps the color computed outside the region, as with data-color-scheme.
    ...(themes.length ? ["@layer base { :where([data-page-theme]) { color: var(--color-fg); } }", ""] : []),
    ...themes.flatMap(({ theme, set }) => pageThemeRules(theme.name, theme.scheme, base, set)),
  ].join("\n");
}

/** Stylesheet for the live preview: every token, marked important so it wins over the built CSS. */
export function previewCss(set: TokenSet): string {
  const root: string[] = [];
  for (const token of set.semantic) {
    if (token.namespace === "component") continue;
    const value = token.namespace === "breakpoint" || token.namespace === "container" ? undefined : tokenCssValue(token);
    if (value) root.push(`${token.cssVar}: ${value} !important;`);
    if (token.lineHeight) root.push(`${token.cssVar}--line-height: ${token.lineHeight} !important;`);
  }
  for (const p of set.primitives) root.push(`${p.cssVar}: ${p.value} !important;`);
  return [`:root { ${root.join(" ")} }`, ...reducedMotionRules(set, true), ...componentRules(set, true)].join("\n");
}
