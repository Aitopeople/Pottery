import { toMs, toPx } from "../drift/suggest.js";
import { getLocale, localized } from "../i18n/index.js";
import { colorDistance, colorKey } from "../tokens/color.js";
import type { ResolvedToken } from "../tokens/types.js";
import type { CatalogChunk, CatalogComponent, CatalogEffect, CatalogRecipe, CatalogTemplate, FindCatalog } from "./catalog.js";
import { EN_SYNONYMS, KO_GLOSSARY, KO_NAMES, stripParticle } from "./glossary.js";
import { requestedConcepts, roleConcepts, type RoleConcept } from "./intent.js";
import { pagePurpose, purposeFactor } from "../templates/purpose.js";
import { HIDDEN_NAMESPACES, NAMESPACE_USAGE, tokenForms, tokenWrite } from "./usage.js";

export type FindKind = "token" | "component" | "template" | "effect" | "recipe" | "chunk";

export interface FindHit {
  kind: FindKind;
  /** Token path, the name of a component, template, effect or recipe, or the id of a GLSL chunk. */
  id: string;
  /** What to write: a utility, a variable form, an import line, for a template the command that installs it, or for a GLSL chunk the `uses` entry of `defineEffect`. */
  write: string;
  /** Other forms of the same token (`text-primary` next to `bg-primary`); for a component, what else the same file exports; for a GLSL chunk, the prototypes to call. */
  also?: string[];
  /** Components that ship several lib files: every file's import path and its exports (`@/lib/format` → `formatMoney`, …). */
  modules?: Record<string, string[]>;
  /** Only for an authored role match. Aliases are never inferred from a page example. */
  role?: { export: string; when: string };
  /** In the current language, falling back to English. */
  description?: string;
  /** Text search: weighted text or role relevance. Value lookup: 1 when equal, falling to 0.5 at the tolerance. */
  score: number;
  /** Tokens: the light value, and the dark one when it differs. */
  value?: string;
  dark?: string;
  /** Value lookup: equal to the value asked for, or the closest within the tolerance. */
  match?: "exact" | "nearest";
  /** Value lookup, nearest: how far the token is from the value (`+4px`, `-50ms`, `ΔE 0.031`). */
  distance?: string;
  /** Value lookup: matched only in this mode. */
  mode?: "light" | "dark";
  deprecated?: boolean;
  replacement?: string;
  /** Components and templates. */
  installed?: boolean;
  maturity?: string;
  /** Templates: the question the page answers, in the current language. */
  question?: string;
  /** Effects: the layer kind, the tier, mood tags and the props that take bindings. */
  effect?: { kind: string; tier: string; mood: string[]; bindable: Record<string, string[]> };
  /** Recipes: the surface it is for, its weight and whether it moves on its own. */
  recipe?: { surface: string; weight: string; loops: boolean };
}

export interface FindResult {
  query: string;
  value?: string;
  kind?: FindKind;
  /** The top two hits are too close to pick one: see `alternatives`. */
  ambiguous: boolean;
  /** When ambiguous: every hit within the margin of the top one. */
  alternatives: string[];
  hits: FindHit[];
}

export interface FindOptions {
  kind?: FindKind;
  /** Default 8. */
  limit?: number;
  /** Reverse lookup by value: `16px`, `1rem`, `#2f6fed`, `150ms`, `cubic-bezier(…)`, `0.95`. */
  value?: string;
  locale?: "en" | "ko";
}

/**
 * Two hits are ambiguous when the second scores at least this share of the first: within 10%, a
 * word in a description decides between them, which is not enough to pick one silently.
 */
export const AMBIGUITY_RATIO = 0.9;

/**
 * Match weights. A name says what a thing is; a description only mentions words. A template's keywords
 * weigh like a component's exports, its question like a description, and what it is not for like a spec
 * line: found, but never ahead of what it is for.
 */
const WEIGHT = { name: 10, path: 8, title: 8, exports: 8, keywords: 8, usage: 5, description: 4, question: 4, spec: 1.5, notFor: 1.5 } as const;
/** A query word that is a prefix of a field word (or the reverse) counts for this share. */
const PREFIX_FACTOR = 0.6;
/** A word translated through the glossary (Korean) or a synonym (English) counts for this share of a direct match. */
const GLOSSARY_FACTOR = 0.9;
/** Added in proportion to how much of the hit's own name the query covers: `primary` over `primary-hover`. */
const NAME_COVERAGE_BONUS = 5;
/** The whole query is the hit's id, class, variable or export. */
const EXACT_BONUS = 50;
const DEPRECATED_FACTOR = 0.5;
/**
 * A GLSL chunk (`sdf.box`, `coord.fit`) shares its words with ordinary UI. Unless it is named exactly it weighs
 * half, and while tokens, components and templates know every word of the query it stays under those that answer all
 * of it, or under the best of them, by more than `AMBIGUITY_RATIO`. A word none of them has (`simplex`) frees it.
 */
const CHUNK_FACTOR = 0.5;
const CHUNK_UNDER = 0.8;

const STOP_WORDS = new Set(["a", "an", "the", "for", "of", "to", "in", "on", "with", "and", "or", "use", "using", "my", "i", "is", "it", "that", "this"]);
const HANGUL = /[가-힣]/;

/** Words for "a page". Every `*-page` template has one in its name, so they say nothing about which. */
const PAGE_WORDS = new Set(["page", "screen", "view", "template", "app", "ui", "페이지", "화면", "템플릿", "앱"]);

/** Lower-case words, split on spaces, punctuation, `-`, `_` and camelCase. */
export function tokenize(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([가-힣]{2,})(페이지|화면)(?=(?:을|를|이|가|은|는|의|에|에서|으로|로)?(?![가-힣]))/g, "$1 $2") // 랜딩페이지, 설정화면
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** `buttons` → `button`, `boxes` stays (rare in UI names), `radius` and `class` stay. */
export function singular(word: string): string {
  return word.length > 3 && word.endsWith("s") && !/(ss|us|is)$/.test(word) ? word.slice(0, -1) : word;
}

interface Field {
  words: Set<string>;
  weight: number;
  /** Korean text matched by substring: Korean words carry particles, so whole-word matching misses. */
  text?: string;
}

export interface Doc {
  kind: FindKind;
  id: string;
  fields: Field[];
  nameWords: string[];
  /** Whole-query forms that identify the hit exactly. */
  exact: Set<string>;
  deprecated: boolean;
  token?: ResolvedToken;
  component?: CatalogComponent;
  template?: CatalogTemplate;
  effect?: CatalogEffect;
  recipe?: CatalogRecipe;
  chunk?: CatalogChunk;
}

const words = (...texts: (string | undefined)[]) => new Set(texts.flatMap((t) => (t ? tokenize(t).map(singular) : [])));
const korean = (text: string | undefined) => (text ? { text: text.toLowerCase() } : {});

function tokenDoc(token: ResolvedToken): Doc {
  const ko = token.i18n?.ko?.description;
  return {
    kind: "token",
    id: token.path,
    nameWords: tokenize(token.name).map(singular),
    fields: [
      { words: words(token.name), weight: WEIGHT.name },
      { words: words(...token.path.split(".")), weight: WEIGHT.path },
      { words: words(...(NAMESPACE_USAGE[token.namespace]?.words ?? [])), weight: WEIGHT.usage },
      { words: words(token.description, ko), weight: WEIGHT.description, ...korean(ko) },
    ],
    exact: new Set(tokenForms(token).map((f) => f.toLowerCase())),
    deprecated: Boolean(token.deprecated),
    token,
  };
}

// A dashboard search changes its query more often than the indexed descriptions.
// Retain only per-object derived fields. A freshly loaded catalog is independent,
// and a translated spec or edited export invalidates its own entry even in place.
const componentDocs = new WeakMap<CatalogComponent, { fields: (string | undefined)[]; doc: Doc }>();

function componentDoc(component: CatalogComponent): Doc {
  const ko = component.i18n?.ko?.description;
  const fields = [
    component.name, component.title, component.description, ko, component.spec.en,
    component.spec.ko, component.maturity, ...component.exports,
  ];
  const cached = componentDocs.get(component);
  if (cached && cached.fields.length === fields.length && fields.every((field, i) => field === cached.fields[i])) return cached.doc;
  const doc: Doc = {
    kind: "component",
    id: component.name,
    nameWords: tokenize(component.name).map(singular),
    fields: [
      { words: words(component.name), weight: WEIGHT.name },
      { words: words(component.title), weight: WEIGHT.title },
      { words: words(...component.exports), weight: WEIGHT.exports },
      { words: words(component.description, ko), weight: WEIGHT.description, ...korean(ko) },
      { words: words(component.spec.en, component.spec.ko), weight: WEIGHT.spec, ...korean(component.spec.ko) },
    ],
    exact: new Set([component.name, component.title, ...component.exports].map((f) => f.toLowerCase())),
    deprecated: component.maturity === "deprecated",
    component,
  };
  componentDocs.set(component, { fields, doc });
  return doc;
}

const koText = (...texts: (string | undefined)[]) => korean(texts.filter(Boolean).join("\n") || undefined);

/**
 * An effect's or a recipe's searchable fields: like a component's, plus what the agent filters by (an
 * effect's mood tags and kind, a recipe's surface) at a keyword's weight.
 */
function catalogItemDoc(kind: "effect" | "recipe", item: CatalogEffect | CatalogRecipe, tags: string[]): Doc {
  const ko = item.i18n?.ko;
  return {
    kind,
    id: item.name,
    nameWords: tokenize(item.name).map(singular),
    fields: [
      { words: words(item.name), weight: WEIGHT.name },
      { words: words(item.title, ko?.title), weight: WEIGHT.title, ...koText(ko?.title) },
      { words: words(...item.exports), weight: WEIGHT.exports },
      { words: words(...tags), weight: WEIGHT.keywords },
      { words: words(item.description, ko?.description), weight: WEIGHT.description, ...koText(ko?.description) },
      { words: words(item.spec.en, item.spec.ko), weight: WEIGHT.spec, ...korean(item.spec.ko) },
    ],
    exact: new Set([item.name, item.title, ...item.exports].map((f) => f.toLowerCase())),
    deprecated: item.maturity === "deprecated",
    ...(kind === "effect" ? { effect: item as CatalogEffect } : { recipe: item as CatalogRecipe }),
  };
}

const effectDoc = (effect: CatalogEffect) => catalogItemDoc("effect", effect, [...effect.effect.mood, effect.effect.kind, "effect", "shader"]);
const recipeDoc = (recipe: CatalogRecipe) => catalogItemDoc("recipe", recipe, [recipe.recipe.surface, "recipe"]);

function chunkDoc(chunk: CatalogChunk): Doc {
  const ko = chunk.i18n?.ko?.description;
  // `simplex2` is simplex noise in 2D: people search for the word without the dimension.
  const name = chunk.name.replace(/\d+$/, "");
  const functions = chunk.signatures.flatMap((s) => /(\w+)\s*\(/.exec(s)?.[1] ?? []);
  return {
    kind: "chunk",
    id: chunk.name,
    nameWords: tokenize(name).map(singular),
    fields: [
      { words: words(name, chunk.name), weight: WEIGHT.name },
      { words: words(...functions), weight: WEIGHT.exports },
      { words: words("shader", "glsl"), weight: WEIGHT.keywords },
      { words: words(chunk.description, ko), weight: WEIGHT.description, ...korean(ko) },
    ],
    exact: new Set([chunk.name, ...functions].map((f) => f.toLowerCase())),
    deprecated: false,
    chunk,
  };
}

/**
 * A template's searchable fields. `notFor: false` leaves out what the template is not for: `pottery
 * build` weighs those words against the template instead of for it.
 */
export function templateDoc(template: CatalogTemplate, options: { notFor?: boolean } = {}): Doc {
  const ko = template.i18n?.ko;
  const fields: Field[] = [
    { words: words(template.name), weight: WEIGHT.name },
    { words: words(template.title, ko?.title), weight: WEIGHT.title, ...koText(ko?.title) },
    { words: words(...template.keywords), weight: WEIGHT.keywords, ...koText(...template.keywords.filter((k) => HANGUL.test(k))) },
    // Part names say what the page has (BulkActions, KpiStrip), as a component's exports do.
    { words: words(...Object.keys(template.parts)), weight: WEIGHT.exports },
    { words: words(template.question, ko?.question), weight: WEIGHT.question, ...koText(ko?.question) },
    { words: words(template.description, ko?.description), weight: WEIGHT.description, ...koText(ko?.description) },
  ];
  if (options.notFor !== false) fields.push({ words: words(...template.notFor.map((n) => n.when)), weight: WEIGHT.notFor });
  return {
    kind: "template",
    id: template.name,
    nameWords: tokenize(template.name).map(singular),
    fields,
    exact: new Set([template.name, template.title].map((f) => f.toLowerCase())),
    deprecated: template.maturity === "deprecated",
    template,
  };
}

/** A query word and the forms it also matches as: singular, without a Korean particle, English through the glossary. */
export interface QueryWord {
  word: string;
  variants: { word: string; factor: number }[];
}

export function parseQuery(query: string): QueryWord[] {
  return tokenize(query)
    .filter((w) => !STOP_WORDS.has(w))
    .map((word) => {
      const variants = [{ word: singular(word), factor: 1 }];
      if (HANGUL.test(word)) {
        const stem = stripParticle(word);
        if (stem) variants.push({ word: stem, factor: 1 });
        for (const ko of [word, stem]) for (const en of (ko && KO_GLOSSARY[ko]) || []) variants.push({ word: en, factor: GLOSSARY_FACTOR });
      } else if (Object.hasOwn(EN_SYNONYMS, variants[0].word)) {
        for (const en of EN_SYNONYMS[variants[0].word]) variants.push({ word: en, factor: GLOSSARY_FACTOR });
      }
      return { word, variants };
    });
}

function fieldScore(field: Field, word: string): number {
  if (field.words.has(word)) return field.weight;
  if (HANGUL.test(word)) {
    // A single syllable such as 표 names a component but is also part of unrelated words
    // like 일정표 and 목표. Keep full-word and glossary matches for these short queries.
    if (word.length === 1) return 0;
    // Korean: a substring of the text, also with spaces dropped (`날짜선택` finds `날짜 선택`).
    if (field.text && (field.text.includes(word) || field.text.replace(/\s+/g, "").includes(word))) return field.weight;
    return 0;
  }
  if (word.length < 3) return 0;
  for (const w of field.words) if (w.length >= 3 && (w.startsWith(word) || word.startsWith(w))) return field.weight * PREFIX_FACTOR;
  return 0;
}

/** Each query word's best match in the doc, and the doc's name words the query covers. */
export function wordScores(doc: Doc, query: QueryWord[]): { scores: number[]; namesHit: Set<string> } {
  const namesHit = new Set<string>();
  const scores = query.map((q) => {
    let best = 0;
    for (const v of q.variants) {
      for (const field of doc.fields) best = Math.max(best, fieldScore(field, v.word) * v.factor);
      for (const n of doc.nameWords) if (n === v.word || (v.word.length >= 3 && n.length >= 3 && (n.startsWith(v.word) || v.word.startsWith(n)))) namesHit.add(n);
    }
    return best;
  });
  return { scores, namesHit };
}

export function scoreDoc(doc: Doc, query: QueryWord[], whole: string): number {
  const { scores, namesHit } = wordScores(doc, query);
  let total = scores.reduce((a, b) => a + b, 0);
  if (total === 0 && !doc.exact.has(whole)) return 0;
  // In a longer request a lone prefix or mention in prose is weak evidence.
  // Check before the name bonus, keeping whole titles, exports and translations.
  if (doc.component && query.length >= 3 && !doc.exact.has(whole) && total < WEIGHT.title * GLOSSARY_FACTOR) {
    const matches = scores.filter(score => score > 0);
    if (matches.length < 2 || matches.every(score => score < WEIGHT.spec)) return 0;
  }
  if (doc.nameWords.length) total += (NAME_COVERAGE_BONUS * namesHit.size) / doc.nameWords.length;
  if (doc.exact.has(whole)) total += EXACT_BONUS;
  if (doc.deprecated) total *= DEPRECATED_FACTOR;
  return Math.round(total * 10) / 10;
}

function tokenHit(token: ResolvedToken, score: number, hints: string[], locale?: "en" | "ko"): FindHit {
  const { write, also } = tokenWrite(token, hints);
  const description = localized(token.description, token.i18n, "description", locale);
  return {
    kind: "token",
    id: token.path,
    write,
    ...(also.length ? { also } : {}),
    ...(description ? { description } : {}),
    score,
    value: token.light,
    ...(token.dark !== token.light ? { dark: token.dark } : {}),
    ...(token.deprecated ? { deprecated: true, ...(token.replacement ? { replacement: token.replacement } : {}) } : {}),
  };
}

/**
 * The import line of a component. A component file is `<alias>/<name>`. An export of a lib file is imported
 * from that file under `@/lib` (`cn` from `@/lib/utils`, `formatMoney` from `@/lib/format`), and since one
 * item can ship several lib files, the line names the export the query asked for.
 */
function componentHit(component: CatalogComponent, alias: string, score: number, locale?: "en" | "ko", hints: string[] = [], symbol?: string, role?: FindHit["role"]): FindHit {
  const modules = Object.entries(component.modules ?? {});
  const inLib = new Set(modules.flatMap(([, names]) => names));
  const asked = new Set(hints);
  // How many of the name's words the query has: "money format" is `formatMoney` (2), not `formatLocale` (1).
  const matched = (name: string) => (asked.has(name.toLowerCase()) ? Infinity : tokenize(name).filter((w) => asked.has(w) || asked.has(singular(w))).length);
  // A lib item has no one main export: `utils` is `cn`, but a search for money wants `formatMoney`. Ties keep the declared order.
  const best = component.exports.filter((e) => inLib.has(e)).reduce<{ name?: string; n: number }>((b, e) => (matched(e) > b.n ? { name: e, n: matched(e) } : b), { n: 0 });
  const first = symbol ?? best.name ?? component.exports[0];
  const home = first === undefined ? undefined : modules.find(([, names]) => names.includes(first));
  const from = home ? home[0] : `${alias}/${component.name}`;
  // From a lib file: what else that file gives. Otherwise the component's other exports, without the lib ones.
  const also = (home ? home[1] : component.exports.filter((e) => !inLib.has(e))).filter((e) => e !== first);
  return {
    kind: "component",
    id: component.name,
    ...(role && { role }),
    write: `import { ${first ?? component.title} } from "${from}"`,
    ...(also.length ? { also } : {}),
    ...(modules.length > 1 ? { modules: component.modules } : {}),
    description: localized(component.description, component.i18n, "description", locale),
    score,
    installed: component.installed,
    ...(component.maturity ? { maturity: component.maturity } : {}),
    ...(component.maturity === "deprecated" ? { deprecated: true } : {}),
  };
}

function templateHit(template: CatalogTemplate, score: number, locale?: "en" | "ko"): FindHit {
  const question = locale === "ko" ? (template.i18n?.ko?.question ?? template.question) : template.question;
  return {
    kind: "template",
    id: template.name,
    write: `pottery info ${template.name}`,
    description: localized(template.description, template.i18n, "description", locale),
    question,
    score,
    installed: template.installed,
    ...(template.maturity ? { maturity: template.maturity } : {}),
    ...(template.maturity === "deprecated" ? { deprecated: true } : {}),
  };
}

/** An effect or a recipe: the import line of its component (the PascalCase export), from its folder under the alias. */
function catalogItemHit(kind: "effect" | "recipe", item: CatalogEffect | CatalogRecipe, alias: string, score: number, locale?: "en" | "ko"): FindHit {
  const main = item.exports.find((e) => /^[A-Z]/.test(e)) ?? item.exports[0];
  const folder = kind === "effect" ? "effects" : "recipes";
  const effect = kind === "effect" ? (item as CatalogEffect).effect : undefined;
  const recipe = kind === "recipe" ? (item as CatalogRecipe).recipe : undefined;
  return {
    kind,
    id: item.name,
    write: main ? `import { ${main} } from "${alias}/${folder}/${item.name}"` : `pottery add ${item.name}`,
    description: localized(item.description, item.i18n, "description", locale),
    score,
    installed: item.installed,
    ...(item.maturity ? { maturity: item.maturity } : {}),
    ...(item.maturity === "deprecated" ? { deprecated: true } : {}),
    ...(effect ? { effect: { kind: effect.kind, tier: effect.tier, mood: effect.mood, bindable: effect.bindable } } : {}),
    ...(recipe ? { recipe: { surface: recipe.surface, weight: recipe.weight, loops: recipe.loops } } : {}),
  };
}

function chunkHit(chunk: CatalogChunk, score: number, locale?: "en" | "ko"): FindHit {
  return {
    kind: "chunk",
    id: chunk.name,
    write: `uses: ["${chunk.name}"]`,
    ...(chunk.signatures.length ? { also: chunk.signatures } : {}),
    description: localized(chunk.description, chunk.i18n, "description", locale),
    score,
  };
}

function ambiguity(hits: { id: string; score: number }[]): Pick<FindResult, "ambiguous" | "alternatives"> {
  if (hits.length < 2 || hits[0].score <= 0) return { ambiguous: false, alternatives: [] };
  const floor = hits[0].score * AMBIGUITY_RATIO;
  if (hits[1].score < floor) return { ambiguous: false, alternatives: [] };
  return { ambiguous: true, alternatives: hits.filter((h) => h.score >= floor).map((h) => h.id) };
}

const compact = (text: string) => text.toLowerCase().normalize("NFC").replace(/[\s_-]+/gu, "");
// Only expand a common Korean verb ending on a multi-syllable stem.
// These forms affect suggestions, never the exact alias or exported symbol.
function purposeWord(word: string) {
  const verb = word.match(/^([가-힣]{2,})하(?:는|면|고|기|거나)$/u) ?? word.match(/^([가-힣]{2,})(?:해도|해서|한|할)$/u);
  return verb?.[1] ?? stripParticle(word) ?? singular(word);
}

type Role = NonNullable<CatalogComponent["roles"]>[number];
type IndexedRole = {
  phrases: string[];
  keys: Set<string>;
  terms: Set<string>;
  cues: string[][];
  concepts: Set<RoleConcept>[];
};
const roleIndexes = new WeakMap<Role, IndexedRole>();

// Only pair these forms with another word in the same authored phrase.
// Broad suffix removal would also turn "table" and "stable" into stems.
const TABLE_NOUN = /^(표|행|열)(?:을|를|이|가|은|는|의|에|에서|으로|로)?$/u;
const ACTION = /^(expand|sort|search|scroll)able$/;
const roleCue = (word: string) => TABLE_NOUN.exec(word)?.[1] ?? word.replace(ACTION, "$1");

function roleIndex(role: Role): IndexedRole {
  const cached = roleIndexes.get(role);
  if (cached && cached.phrases.length === role.en.length + role.ko.length
    && role.en.every((v, i) => cached.phrases[i] === v)
    && role.ko.every((v, i) => cached.phrases[role.en.length + i] === v)) return cached;
  const phrases = [...role.en, ...role.ko];
  const tokens = phrases.map(phrase => tokenize(phrase).map(purposeWord));
  const index = {
    phrases,
    keys: new Set(phrases.map(compact)),
    terms: new Set(tokens.flat()),
    concepts: tokens.map(roleConcepts),
    cues: tokens
      .filter(words => words.some(word => TABLE_NOUN.test(word) || ACTION.test(word)))
      .map(words => [...new Set(words.map(roleCue))]),
  };
  roleIndexes.set(role, index);
  return index;
}

interface RoleQuery {
  key: string;
  plain: string;
  terms: Set<string>;
  cues: Set<string>;
  requested?: RoleConcept[];
}

function roleQuery(whole: string, parsed: QueryWord[]): RoleQuery {
  const key = compact(whole);
  const purpose = parsed.map(({ word }) => purposeWord(word));
  const terms = new Set(purpose.filter(word => word.length > 1));
  return {
    key,
    plain: HANGUL.test(whole) ? compact(whole.split(/\s+/).map(w => stripParticle(w) ?? w).join(" ")) : key,
    terms,
    cues: new Set(purpose.filter(word => word.length > 1 || TABLE_NOUN.test(word)).map(roleCue)),
    requested: requestedConcepts(terms),
  };
}

// A whole phrase identifies a particular export. Two distinct words in the
// same role can help rank a longer request, but never choose a subcomponent.
// Count only the words the caller used, not unrelated glossary expansions.
function matchRole(component: CatalogComponent, { key, plain, terms, cues, requested }: RoleQuery) {
  let shared = 0;
  let samePurpose = false;
  for (const role of component.roles ?? []) {
    if (!component.exports.includes(role.export)) continue;
    const index = roleIndex(role);
    if (index.keys.has(key) || index.keys.has(plain)) return { role, bonus: 0 };
    if (requested && index.concepts.some(phrase => requested.every(term => phrase.has(term)))) samePurpose = true;
    if (terms.size < 2 && cues.size < 2) continue;
    let matches = 0;
    for (const term of terms) if (index.terms.has(term)) matches++;
    shared = Math.max(shared, matches);
    for (const phrase of index.cues) {
      if (phrase.length <= shared) continue;
      const matched = phrase.filter(word => cues.has(word));
      if (matched.some(word => word.length > 1)) shared = Math.max(shared, matched.length);
    }
  }
  return { role: undefined, samePurpose, bonus: shared < 2 ? 0 : Math.min(EXACT_BONUS / 2, shared * WEIGHT.keywords) };
}

/** Search tokens, components, page templates, effects, recipes and GLSL chunks by words, in English or Korean. */
export function find(catalog: FindCatalog, query: string, options: FindOptions = {}): FindResult {
  if (options.value !== undefined) return findByValue(catalog, options.value, { ...options, query });
  const limit = options.limit ?? 8;
  const parsed = parseQuery(query);
  const whole = query.trim().toLowerCase();
  const hints = parsed.flatMap((q) => q.variants.map((v) => v.word));
  const noSpaces = whole.replace(/\s/g, "");
  const wants = (kind: FindKind) => !options.kind || options.kind === kind;
  const docs = [
    ...(wants("token") ? catalog.tokens.filter((t) => !HIDDEN_NAMESPACES.has(t.namespace)).map(tokenDoc) : []),
    ...(wants("component") ? catalog.components.map(componentDoc) : []),
    ...(wants("template") ? (catalog.templates ?? []).map((t) => templateDoc(t)) : []),
    ...(wants("effect") ? (catalog.effects ?? []).map(effectDoc) : []),
    ...(wants("recipe") ? (catalog.recipes ?? []).map(recipeDoc) : []),
    ...(wants("chunk") ? (catalog.chunks ?? []).map(chunkDoc) : []),
  ];
  const telling = parsed.filter((q) => !q.variants.some((v) => v.factor === 1 && PAGE_WORDS.has(v.word)));
  const forTemplates = telling.length ? telling : parsed;
  const purpose = pagePurpose(query);
  const literal = docs.some(doc => doc.exact.has(whole));
  const request = !literal && wants("component") ? roleQuery(whole, parsed) : undefined;
  const candidates = docs.map((doc) => {
    const named = (doc.component || doc.token) && Object.hasOwn(KO_NAMES, doc.id)
      && KO_NAMES[doc.id].some(name => name.replace(/\s/g, "") === noSpaces);
    // A role can resolve a subcomponent (e.g. CardGroup). Prefer literal exports over role aliases.
    const exact = doc.component?.exports.find(e => e.toLowerCase() === whole);
    const match = request && doc.component?.roles ? matchRole(doc.component, request) : undefined;
    const entry = match?.role;
    const role = entry ? { export: entry.export, when: entry.when[options.locale ?? getLocale()] } : undefined;
    const strength = (named || role) && !doc.exact.has(whole) ? EXACT_BONUS : match?.bonus ?? 0;
    const bonus = strength * (doc.deprecated ? DEPRECATED_FACTOR : 1);
    const text = !doc.template ? scoreDoc(doc, parsed, whole)
      : Math.round(scoreDoc(doc, forTemplates, whole) * (doc.exact.has(whole) ? 1 : purposeFactor(purpose, doc.template.surface)) * 10) / 10;
    const lexical = text + bonus;
    return { id: doc.id, doc, symbol: exact ?? role?.export, role, text, lexical, score: lexical, named, samePurpose: match?.samePurpose };
  });
  // A coherent role phrase takes precedence over words scattered across
  // aliases. Use lexical evidence to order equally relevant role suggestions.
  const byPurpose = request?.requested && candidates.some(hit => hit.samePurpose)
    && !candidates.some(hit => hit.role || hit.named);
  if (byPurpose) {
    for (const hit of candidates) {
      hit.score = hit.samePurpose
        ? EXACT_BONUS * GLOSSARY_FACTOR * (hit.doc.deprecated ? DEPRECATED_FACTOR : 1)
        : hit.text;
    }
  }
  const chunks = candidates.filter((c) => c.doc.chunk && c.score > 0 && !c.doc.exact.has(whole));
  if (chunks.length) {
    const ui = candidates
      .filter((c) => c.score > 0 && (c.doc.token || c.doc.component || c.doc.template))
      .map((c) => ({ score: c.score, words: wordScores(c.doc, parsed).scores }));
    const full = ui.filter((c) => c.words.every((s) => s > 0));
    const known = ui.length > 0 && parsed.every((_, i) => ui.some((c) => c.words[i] > 0));
    const under = !known ? Infinity : CHUNK_UNDER * (full.length ? Math.min(...full.map((c) => c.score)) : Math.max(...ui.map((c) => c.score)));
    for (const c of chunks) {
      // One word of a longer request (a rounded card, a color for errors) is not a request for a chunk.
      const answers = wordScores(c.doc, parsed).scores.every((s) => s > 0);
      c.score = answers ? Math.round(Math.min(c.score * CHUNK_FACTOR, under) * 10) / 10 : 0;
    }
  }
  const ranked = candidates
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.lexical - a.lexical);
  const hits = ranked
    .slice(0, limit)
    .map(({ doc, score, role, symbol }) =>
      doc.token
        ? tokenHit(doc.token, score, hints, options.locale)
        : doc.template
          ? templateHit(doc.template, score, options.locale)
          : doc.effect
            ? catalogItemHit("effect", doc.effect, catalog.alias, score, options.locale)
            : doc.recipe
              ? catalogItemHit("recipe", doc.recipe, catalog.alias, score, options.locale)
              : doc.chunk
                ? chunkHit(doc.chunk, score, options.locale)
                : componentHit(doc.component!, catalog.alias, score, options.locale, hints, symbol, role),
    );
  // Judged on the full ranking, so --limit 1 still says when the pick was a coin toss.
  return { query, ...(options.kind ? { kind: options.kind } : {}), ...ambiguity(ranked), hits };
}

// ── Reverse lookup by value ────────────────────────────────────────────────────────────────────────

type ValueKind = "color" | "length" | "duration" | "easing" | "number";

interface ParsedValue {
  kind: ValueKind;
  /** Comparable form: px, ms, a number, the four bezier numbers, or the color key. */
  number?: number;
  bezier?: number[];
  color?: string;
}

function bezierNumbers(value: string): number[] | undefined {
  const m = /^cubic-bezier\(([^)]*)\)$/i.exec(value.trim());
  const n = m?.[1].split(",").map((x) => Number(x.trim()));
  return n?.length === 4 && n.every(Number.isFinite) ? n : undefined;
}

export function parseValue(value: string): ParsedValue | undefined {
  const v = value.trim();
  const ms = toMs(v);
  if (ms !== undefined) return { kind: "duration", number: ms };
  const bezier = bezierNumbers(v);
  if (bezier) return { kind: "easing", bezier };
  if (/^-?\d*\.?\d+$/.test(v)) return { kind: "number", number: Number(v) };
  const px = toPx(v);
  if (px !== undefined) return { kind: "length", number: px };
  const color = colorKey(v);
  if (color) return { kind: "color", color: v };
  return undefined;
}

const TOKEN_TYPES: Record<ValueKind, string[]> = {
  color: ["color"],
  length: ["dimension"],
  duration: ["duration"],
  easing: ["cubicBezier"],
  // A bare number is a scale or a weight, or a length written without its unit.
  number: ["number", "fontWeight", "dimension"],
};

/** How close counts as "nearest", for a value asked for. */
function tolerance(parsed: ParsedValue): number {
  switch (parsed.kind) {
    case "color":
      return 0.06; // OKLab; about three just-noticeable differences
    case "easing":
      return 0.1; // largest difference between the four control numbers
    case "duration":
      return Math.max(25, Math.abs(parsed.number!) * 0.3);
    case "length":
      return Math.min(8, Math.max(1, Math.abs(parsed.number!) * 0.25));
    case "number":
      return Math.max(0.01, Math.abs(parsed.number!) * 0.1);
  }
}

/** Signed distance from the asked value to a token value, in the kind's unit. Undefined when not comparable. */
function compare(parsed: ParsedValue, tokenType: string, tokenValue: string): number | undefined {
  switch (parsed.kind) {
    case "color": {
      if (colorKey(tokenValue) === colorKey(parsed.color!)) return 0;
      return colorDistance(parsed.color!, tokenValue);
    }
    case "easing": {
      const b = bezierNumbers(tokenValue);
      return b ? Math.max(...b.map((n, i) => Math.abs(n - parsed.bezier![i]))) : undefined;
    }
    case "duration": {
      const ms = toMs(tokenValue);
      return ms === undefined ? undefined : ms - parsed.number!;
    }
    case "length": {
      const px = toPx(tokenValue);
      return px === undefined ? undefined : px - parsed.number!;
    }
    case "number": {
      const n = tokenType === "dimension" ? toPx(tokenValue) : Number(tokenValue);
      return n === undefined || !Number.isFinite(n) ? undefined : n - parsed.number!;
    }
  }
}

function distanceText(parsed: ParsedValue, d: number, tokenType: string): string {
  if (parsed.kind === "color") return `ΔE ${d.toFixed(3)}`;
  if (parsed.kind === "easing") return `±${Number(d.toFixed(3))}`;
  const sign = d > 0 ? "+" : "-";
  const n = Number(Math.abs(d).toFixed(3));
  const unit = parsed.kind === "duration" ? "ms" : parsed.kind === "length" || tokenType === "dimension" ? "px" : "";
  return `${sign}${n}${unit}`;
}

/** Namespaces in the order a value usually means them: spacing before the layout tokens that share its values. */
const NAMESPACE_ORDER = ["spacing", "color", "text", "radius", "transition-duration", "ease", "font-weight", "motion", "shadow", "layout", "container", "breakpoint"];
const nsRank = (ns: string) => (NAMESPACE_ORDER.includes(ns) ? NAMESPACE_ORDER.indexOf(ns) : NAMESPACE_ORDER.length);

/**
 * Tokens whose value equals `value` (exact), then those within the tolerance (nearest, with the
 * distance). Component tokens are left out: product code applies semantic tokens, and a component token
 * is the component's own extension point. Words in `query` rank among equal values (`16px padding`).
 */
export function findByValue(catalog: FindCatalog, value: string, options: FindOptions & { query?: string } = {}): FindResult {
  const limit = options.limit ?? 8;
  const query = options.query ?? "";
  const base: FindResult = { query, value, kind: "token", ambiguous: false, alternatives: [], hits: [] };
  const parsed = parseValue(value);
  if (!parsed || (options.kind && options.kind !== "token")) return base;
  const types = TOKEN_TYPES[parsed.kind];
  const words = parseQuery(query);
  const hints = words.flatMap((q) => q.variants.map((v) => v.word));
  const tol = tolerance(parsed);

  const matches: { token: ResolvedToken; d: number; mode?: "light" | "dark"; text: number }[] = [];
  for (const token of catalog.tokens) {
    if (token.namespace === "component" || HIDDEN_NAMESPACES.has(token.namespace) || !types.includes(token.type)) continue;
    const light = compare(parsed, token.type, token.light);
    const dark = token.dark !== token.light ? compare(parsed, token.type, token.dark) : light;
    const best = [
      { d: light, mode: "light" as const },
      { d: dark, mode: "dark" as const },
    ]
      .filter((x): x is { d: number; mode: "light" | "dark" } => x.d !== undefined && Math.abs(x.d) <= tol)
      .sort((a, b) => Math.abs(a.d) - Math.abs(b.d))[0];
    if (!best) continue;
    // Report the mode only when the other one does not match as well.
    const both = light !== undefined && dark !== undefined && Math.abs(light) === Math.abs(dark);
    matches.push({ token, d: best.d, ...(both ? {} : { mode: best.mode }), text: words.length ? scoreDoc(tokenDoc(token), words, "") : 0 });
  }
  matches.sort(
    (a, b) =>
      Number(a.d !== 0) - Number(b.d !== 0) ||
      b.text - a.text ||
      Number(Boolean(a.token.deprecated)) - Number(Boolean(b.token.deprecated)) ||
      Math.abs(a.d) - Math.abs(b.d) ||
      nsRank(a.token.namespace) - nsRank(b.token.namespace),
  ); // stable: equal values keep the order the design system defines its tokens in

  const hits = matches.slice(0, limit).map(({ token, d, mode }) => ({
    ...tokenHit(token, Math.round((1 - Math.abs(d) / (2 * tol)) * 1000) / 1000, hints, options.locale),
    match: d === 0 ? ("exact" as const) : ("nearest" as const),
    ...(d !== 0 ? { distance: distanceText(parsed, d, token.type) } : {}),
    ...(mode ? { mode } : {}),
  }));

  // Ambiguous: several tokens hold the same value (and the query words do not separate them), or the
  // value sits halfway between two steps.
  const top = matches[0];
  const rivals = top ? matches.filter((m) => Math.abs(m.d) === Math.abs(top.d) && m.text >= top.text * AMBIGUITY_RATIO && !m.token.deprecated) : [];
  const ambiguous = rivals.length > 1;
  return {
    ...base,
    ambiguous,
    alternatives: ambiguous ? rivals.map((m) => m.token.path) : [],
    hits,
  };
}
