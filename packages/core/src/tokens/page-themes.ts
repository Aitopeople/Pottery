import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import type { ResolvedConfig } from "../config.js";
import { pick } from "../i18n/index.js";
import { parseJson } from "../util.js";
import { assertUntouched, HandEditedError } from "./build.js";
import { contrastExact, isColor } from "./color.js";
import { renderPageThemesCss } from "./css.js";
import { flattenDefinitions, generatePrimitives, generateTokens } from "./generate.js";
import { mergeSeeds, sha256, type TokenSource } from "./source.js";
import { productThemeNames, withStylesheetImport, type ThemeFile } from "./stylesheet.js";
import type { ContrastResult, ModeValue, Overrides, SeedsPatch, TokenDefinition, TokenSet } from "./types.js";

/** One page's or campaign's own theme, applied where an element says `data-page-theme="<name>"`. */
export const PAGE_THEMES_DIR = "pottery/themes";
export const PAGE_THEMES_CSS = "pottery/themes.css";
export const pageThemeFile = (name: string) => `${PAGE_THEMES_DIR}/${name}.json`;

export interface PageTheme {
  name: string;
  /** The one scheme the page holds (its element also says `data-color-scheme`). Without it the page has both. */
  scheme?: "light" | "dark";
  seeds: SeedsPatch;
  overrides: Overrides;
}

export interface PageThemeContrast extends ContrastResult {
  theme: string;
  /** The closest step of the same color scale that meets the requirement, as an override takes it: `{palette.primary.70}`. */
  suggestion?: string;
}

export interface PageThemesPlan {
  themes: string[];
  files: ThemeFile[];
  /** Text, controls and focus under their requirement: the theme must not ship like this. */
  contrastFailures: PageThemeContrast[];
  /** Graphic colors under theirs. It matters where the page draws a chart with them, not in a picture. */
  graphicContrast: PageThemeContrast[];
  /** The import to add by hand, when the global stylesheet is missing or has no imports to follow. */
  manualImport?: string;
}

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const THEME_FILE = /^pottery\/themes\/([^/]+)\.json$/;
export const isPageThemeFile = (rel: string) => THEME_FILE.test(rel);
const REF = /^\{([^}]+)\}$/;
/** Tailwind reads these when it compiles, or the whole document uses them: a region of the page cannot change them. */
const FIXED = /^(?:breakpoint|container|default|animate)\./;

const problem = (name: string, en: string, ko: string) => new Error(`${pageThemeFile(name)}: ${pick({ en, ko })}`);
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

const GENERATED = /^\uFEFF?\/\* pottery:generated sha256=[0-9a-f]{64} \*\//;

/** Whether the project uses page themes. The generated sheet outlives the last theme file, and then needs to be emptied. */
export function hasPageThemes(root: string): boolean {
  const css = join(root, PAGE_THEMES_CSS);
  const dir = join(root, PAGE_THEMES_DIR);
  return (existsSync(dir) && readdirSync(dir).some((file) => file.endsWith(".json"))) || (existsSync(css) && GENERATED.test(readFileSync(css, "utf8")));
}

/** The project's page themes by name. `planned` holds files an install is about to write, by project path. */
export function readPageThemes(root: string, planned: ReadonlyMap<string, string> = new Map()): PageTheme[] {
  const dir = join(root, PAGE_THEMES_DIR);
  const texts = new Map<string, string>();
  if (existsSync(dir)) for (const file of readdirSync(dir)) if (file.endsWith(".json")) texts.set(file.slice(0, -5), readFileSync(join(dir, file), "utf8"));
  for (const [rel, text] of planned) {
    const name = THEME_FILE.exec(rel)?.[1];
    if (name) texts.set(name, text);
  }
  return [...texts].sort(([a], [b]) => a.localeCompare(b)).map(([name, text]) => parsePageTheme(name, text));
}

function parsePageTheme(name: string, text: string): PageTheme {
  if (!NAME.test(name)) throw problem(name, "name it in lowercase words joined by hyphens, as in summer-sale", "파일 이름은 summer-sale처럼 영어 소문자와 하이픈으로 쓴다");
  const data = parseJson<unknown>(text, pageThemeFile(name));
  if (!isRecord(data) || data.version !== 1) throw problem(name, 'it needs "version": 1', '"version": 1이 필요하다');
  const unknown = Object.keys(data).find((key) => !["version", "scheme", "seeds", "overrides"].includes(key));
  if (unknown) throw problem(name, `"${unknown}" is not a field. It takes scheme, seeds and overrides`, `"${unknown}" 필드는 없다. scheme, seeds, overrides를 쓴다`);
  const { scheme, seeds = {}, overrides = {} } = data;
  if (scheme !== undefined && scheme !== "light" && scheme !== "dark") throw problem(name, 'scheme is "light" or "dark"; leave it out for both', 'scheme은 "light"나 "dark"다. 둘 다 쓰면 뺀다');
  if (!isRecord(seeds) || !isRecord(overrides)) throw problem(name, "seeds and overrides are objects", "seeds와 overrides는 객체다");
  return { name, ...(scheme ? { scheme } : {}), seeds: seeds as SeedsPatch, overrides: overrides as Overrides };
}

/** The generator skips a path it does not know, so a misspelled one would change nothing without a word. */
function checkValues(theme: PageTheme, base: TokenSource, definitions: Map<string, TokenDefinition>, primitives: Record<string, string>): void {
  const { name } = theme;
  for (const [group, value] of Object.entries(theme.seeds)) {
    const known = (base.seeds as unknown as Record<string, unknown>)[group];
    if (known === undefined) throw problem(name, `there is no seed named ${group}`, `${group} 시드는 없다`);
    if (isRecord(known)) for (const [key, seed] of Object.entries(isRecord(value) ? value : { "": value })) {
      const at = key ? `${group}.${key}` : group;
      if (!(key in known)) throw problem(name, `there is no seed named ${at}`, `${at} 시드는 없다`);
      const hue = isRecord(seed) && typeof seed.hue === "number" && typeof seed.chroma === "number";
      const ok = group === "color" ? hue || (typeof seed === "string" && isColor(seed))
        : key === "radius" ? ["square", "medium", "round"].includes(seed as string)
        : typeof seed === typeof known[key] && (typeof seed !== "number" || seed > 0);
      if (!ok) throw problem(name, `${at} cannot be ${JSON.stringify(seed)}`, `${at}에 ${JSON.stringify(seed)} 값은 쓸 수 없다`);
    } else if (group === "density" && value !== "regular" && value !== "compact") throw problem(name, "density is regular or compact", "density는 regular나 compact다");
  }
  for (const [path, value] of Object.entries(theme.overrides)) {
    if (FIXED.test(path)) throw problem(name, `${path} belongs to the whole site and cannot change on one page`, `${path} 값은 사이트 전체의 것이라 한 페이지에서만 바꿀 수 없다`);
    const definition = definitions.get(path);
    if (!definition && !(path in primitives)) throw problem(name, `there is no token named ${path}`, `${path} 토큰은 없다`);
    if (!definition && typeof value !== "string") throw problem(name, `${path} is one value for both schemes`, `${path}에는 두 모드가 함께 쓰는 값 하나를 쓴다`);
    const values = typeof value === "string" ? [value] : isRecord(value) ? [value.light, value.dark] : [];
    if (!values.length || values.some((v) => typeof v !== "string" || !v.trim() || /[;{}]/.test(v.replace(REF, "")))) {
      throw problem(name, `${path} is a value, or { "light": …, "dark": … }`, `${path}에는 값 하나나 { "light": …, "dark": … }를 쓴다`);
    }
    for (const v of values) {
      const target = REF.exec((v as string).trim())?.[1];
      if (target && !definitions.has(target) && !(target in primitives)) throw problem(name, `${path}: there is no token named ${target}`, `${path}: ${target} 토큰은 없다`);
    }
    if (definition?.$type === "color") for (const v of values) {
      if (!REF.test(v.trim()) && !isColor(v)) throw problem(name, `${path}: ${v} is not a color. For two schemes write { "light": …, "dark": … }`, `${path}: ${v}는 색이 아니다. 두 모드는 { "light": …, "dark": … }로 쓴다`);
    }
  }
}

/** Primitive paths a token's own definition reaches, in either mode. */
function reaches(value: ModeValue, definitions: Map<string, TokenDefinition>, primitives: Record<string, string>, seen = new Set<string>()): string[] {
  return (typeof value === "string" ? [value] : [value.light, value.dark]).flatMap((v) => {
    const target = REF.exec(v.trim())?.[1];
    if (!target || seen.has(target)) return [];
    if (target in primitives) return [target];
    const definition = definitions.get(target);
    return definition ? reaches(definition.$value, definitions, primitives, new Set([...seen, target])) : [];
  });
}

/**
 * The product's tokens with the page's on top. A page seed is a newer decision than a single value the product set on
 * the same scale: with a page brand color, a product override of `color.primary.hover` would leave the old brand on hover.
 */
export function pageThemeTokens(base: TokenSource, theme: PageTheme): TokenSet {
  const definitions = flattenDefinitions(base.definitions);
  const before = generatePrimitives(base.seeds);
  checkValues(theme, base, definitions, before);
  const seeds = mergeSeeds(base.seeds, theme.seeds);
  const after = generatePrimitives(seeds);
  const moved = new Set(Object.keys(after).filter((path) => after[path] !== before[path]));
  const kept = Object.entries(base.overrides).filter(([path]) => {
    const definition = definitions.get(path);
    return !moved.has(path) && !(definition && reaches(definition.$value, definitions, before).some((p) => moved.has(p)));
  });
  return generateTokens({ ...base, seeds, overrides: { ...Object.fromEntries(kept), ...theme.overrides } });
}

/**
 * A tinted surface takes contrast from colors the scale made for a plain one, so the way out is usually a step or two
 * further along the same scale.
 */
function passingStep(c: ContrastResult, set: TokenSet, definitions: Map<string, TokenDefinition>): string | undefined {
  const primitives = Object.fromEntries(set.primitives.map((p) => [p.path, p.value]));
  const own = set.semantic.find((t) => t.path === c.foreground)!;
  const surface = set.semantic.find((t) => t.path === c.background)![c.mode as "light" | "dark"];
  const definition = definitions.get(c.foreground)!.$value;
  const from = reaches(typeof definition === "string" ? definition : definition[c.mode as "light" | "dark"], definitions, primitives)[0];
  const scale = /^palette\.[^.]+\./.exec(from ?? "")?.[0];
  if (!scale) return undefined;
  const at = Number(from.slice(scale.length));
  return Object.keys(primitives)
    .filter((path) => path.startsWith(scale) && primitives[path] !== own[c.mode as "light" | "dark"] && contrastExact(primitives[path], surface) >= c.required)
    .sort((a, b) => Math.abs(Number(a.slice(scale.length)) - at) - Math.abs(Number(b.slice(scale.length)) - at))
    .map((path) => `{${path}}`)[0];
}

/**
 * What `pottery/themes.css` and its import should be. The sheet holds only what each page changes against the product's
 * own tokens, so it is made again whenever those change.
 */
export function planPageThemes(config: ResolvedConfig, base: TokenSource, options: { force?: boolean; planned?: ReadonlyMap<string, string> } = {}): PageThemesPlan {
  const themes = readPageThemes(config.root, options.planned);
  const css = join(config.root, PAGE_THEMES_CSS);
  const plan: PageThemesPlan = { themes: themes.map((t) => t.name), files: [], contrastFailures: [], graphicContrast: [] };
  if (!themes.length && !hasPageThemes(config.root)) return plan;

  const product = generateTokens(base);
  const failing = new Set(product.contrast.filter((c) => !c.pass).map((c) => `${c.mode} ${c.foreground} ${c.background}`));
  const definitions = flattenDefinitions(base.definitions);
  const sets = themes.map((theme) => ({ theme, set: pageThemeTokens(base, theme) }));
  for (const { theme, set } of sets) for (const c of set.contrast) {
    if (c.pass || (theme.scheme && c.mode !== theme.scheme) || failing.has(`${c.mode} ${c.foreground} ${c.background}`)) continue;
    (c.foreground.startsWith("color.graphic.") ? plan.graphicContrast : plan.contrastFailures).push({ theme: theme.name, ...c, suggestion: passingStep(c, set, definitions) });
  }

  const before = existsSync(css) ? readFileSync(css, "utf8") : undefined;
  if (!options.force) try {
    if (before?.trim() && !GENERATED.test(before)) throw new HandEditedError(PAGE_THEMES_CSS);
    assertUntouched(config.root, PAGE_THEMES_CSS);
  } catch (error) {
    if (!(error instanceof HandEditedError)) throw error;
    throw new HandEditedError(pick({
      en: `${PAGE_THEMES_CSS} was edited or written by hand. Keep what you need elsewhere, move theme values to a file in ${PAGE_THEMES_DIR}, then run pottery tokens build --force`,
      ko: `${PAGE_THEMES_CSS}를 직접 만들었거나 고쳤다. 필요한 내용을 다른 곳에 두고 테마 값은 ${PAGE_THEMES_DIR}의 파일로 옮긴 뒤 pottery tokens build --force를 실행한다`,
    }));
  }
  const global = resolve(config.root, config.styles.global);
  // The tokens' own names are left out as well, so what matters here is what the product adds.
  const body = renderPageThemesCss(product, sets, productThemeNames(global, new Set([css, resolve(config.systemDir, "dist/tokens.css")])));
  const after = `/* pottery:generated sha256=${sha256(body)} */\n${body}`;
  // A checkout may have changed the line endings, not the content.
  if (before?.replace(/\r\n/g, "\n") !== after) plan.files.push({ display: PAGE_THEMES_CSS, abs: css, before: before ?? "", after, created: before === undefined });

  // A stylesheet shared from outside the project is not this project's to write.
  const inside = !relative(config.root, global).startsWith("..") && !isAbsolute(relative(config.root, global));
  const imported = inside && existsSync(global) ? withStylesheetImport(readFileSync(global, "utf8"), config, PAGE_THEMES_CSS) : undefined;
  if (imported?.text === undefined) plan.manualImport = withStylesheetImport("", config, PAGE_THEMES_CSS).statement;
  else if (imported.text !== readFileSync(global, "utf8")) plan.files.push({ display: config.styles.global, abs: global, before: readFileSync(global, "utf8"), after: imported.text, created: false });
  return plan;
}
