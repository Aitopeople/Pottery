import type { CatalogTemplate, FindCatalog } from "../find/catalog.js";
import { KO_NAMES } from "../find/glossary.js";
import { pagePurpose, purposeFactor, WORK, type PagePurpose } from "./purpose.js";
import type { TemplateContextField } from "./source.js";
import { AMBIGUITY_RATIO, find, parseQuery, scoreDoc, singular, templateDoc, tokenize, wordScores, type Doc, type FindHit, type QueryWord } from "../find/search.js";

/**
 * `pottery build "<idea>"`: whether a page template is worth looking at, ranked by the same engine as
 * `pottery find`. No model is asked; the idea's words are matched against each template's name, title,
 * keywords, question and description, and the words it shares with what a template is not for count
 * against that template. Templates are examples, so `approach` says first whether the words are enough to
 * start from one or the page is better composed from its own content (templates/README.md).
 */

/** The PageShell component: one layout a page composed without a template may use. */
export const PAGE_SHELL = "page-shell";

/** Below this, the best template is a guess: one keyword-level match (a keyword, a title word). */
export const MIN_TEMPLATE_SCORE = 8;
/**
 * Each `notFor` entry the idea touches costs as much as a keyword match earns: enough to put a template
 * that fits on one word below the bar, not so much that one long entry outweighs a good fit.
 */
export const NOT_FOR_PENALTY = 8;
/**
 * A missing part matches the idea by its name, title or exports; a component that only shares a word
 * with its description (utils mentions dates) is not a part the idea asks for.
 */
export const MIN_PART_SCORE = 8;

/** Words every page request uses; they say nothing about which page. */
const GENERIC = new Set([
  "page", "screen", "view", "template", "build", "make", "create", "new", "app", "ui", "ones", "before",
  "페이지", "화면", "템플릿", "앱", "만들기", "만들어", "만든다", "새", "한", "번", "더", "해", "전에", "찾기",
]);

export interface TemplateMismatch {
  /** The request in `notFor` the idea touches, as the template wrote it. */
  when: string;
  /** What the template says to start from instead: another template's name, or `page-shell`. */
  instead?: string;
  /** Whether `instead` is in this design system; a template of a later batch may not be yet. */
  insteadAvailable?: boolean;
  /** The idea's words that touch it. */
  words: string[];
}

export interface TemplatePick {
  workflow?: { task: string; success: string; recovery: string; stories: string[] };
  kind: "template" | "page-shell";
  /** Template name, or `page-shell`. */
  name: string;
  /** After the `notFor` penalty; what the picks are ordered by. */
  score: number;
  /** The find engine's score before the penalty. */
  fit: number;
  title?: string;
  description?: string;
  /** In the current language. */
  question?: string;
  /** The command that installs it. */
  install: string;
  installed?: boolean;
  maturity?: string;
  /** What in the idea the template is not for. */
  mismatches: TemplateMismatch[];
  /** Parts by role (`meta.template.parts`): kept, may be dropped, meant to be replaced. */
  required: string[];
  optional: string[];
  examples: string[];
  /**
   * What the page needs to know from the request (`meta.template.context`), keyed by the field of
   * content.ts it fills. A `required` one is asked about or marked as an assumption, never filled with the
   * example's value. Empty for PageShell, and for a template written before the batch-2 contract.
   */
  context: TemplateContextField[];
  /** Words of the template's example domain: none of them should survive in the page built from it. */
  sampleTerms: string[];
  /** Set when this pick is here because the template the idea looks most like is not for it and names this one instead. */
  insteadOf?: { template: string; when: string };
}

/**
 * `fits`: the words answer to a template. `one-word`: the best one shares a single word of several, usually
 * the kind of page. `other-purpose`: the request shows something and the best template is a work screen.
 * `not-for`: the closest template says the request is not for it. `no-match`, `low-score`, `no-templates`:
 * nothing scored enough.
 */
export type ApproachReason = "excluded" | "fits" | "one-word" | "other-purpose" | "not-for" | "no-match" | "low-score" | "no-templates";

export interface BuildPlan {
  idea: string;
  /** Direct component matches for the whole request, independent of optional page examples. */
  components?: { name: string; description?: string; inspect: string }[];
  /**
   * How to use the picks. `template`: the first one answers this kind of request, an example worth reading.
   * `compose`: lay the page out from its content; the picks are only the closest examples.
   */
  approach: { kind: "template" | "compose"; reason: ApproachReason };
  /** Other templates within 10% of the first pick's score: the words do not decide between them. */
  close: string[];
  /** The first pick: the best template, or PageShell (one possible layout) when none scores enough. */
  recommendation: TemplatePick;
  /**
   * Up to two more, best first. What the template the idea looks most like names `instead` for the request
   * comes first (it may make the list longer); PageShell is one of them when fewer than two templates match.
   */
  alternatives: TemplatePick[];
  /** Why PageShell is the first pick: there are no templates, or none scored `MIN_TEMPLATE_SCORE`. */
  fallback?: "no-templates" | "low-score";
  /** The idea's words the first pick does not cover. */
  uncovered: string[];
  /** Components `pottery find` gives for the uncovered words, leaving out what the pick already installs. */
  missing: FindHit[];
}

export interface BuildOptions {
  locale?: "en" | "ko";
}

/** A doc of one plain text, to ask which of the idea's words it mentions. */
function textDoc(id: string, text: string): Doc {
  const words = new Set(tokenize(text).map(singular));
  // Match 통합검색 and 통합 검색 without treating every syllable as an exclusion.
  for (const phrase of text.match(/[가-힣]+(?:\s+[가-힣]+)+/g) ?? []) words.add(phrase.replace(/\s+/g, ""));
  return { kind: "template", id, fields: [{ words, weight: 1 }], nameWords: [], exact: new Set(), deprecated: false };
}

const HANGUL = /[가-힣]/;

/** Short English words ("by", "of") say nothing about the page. */
const telling = (q: QueryWord) => q.word.length >= 3 || HANGUL.test(q.word);

function isGeneric(q: QueryWord): boolean {
  return GENERIC.has(q.word) || q.variants.some((v) => v.factor === 1 && GENERIC.has(v.word));
}

function partsByRole(template: CatalogTemplate | undefined) {
  const entries = Object.entries(template?.parts ?? {});
  const of = (role: string) => entries.filter(([, r]) => r === role).map(([name]) => name);
  return { required: of("required"), optional: of("optional"), examples: of("example") };
}

interface Scored {
  template: CatalogTemplate;
  doc: Doc;
  fit: number;
  score: number;
  /** How many words of the template's name the request says. */
  named: number;
  mismatches: TemplateMismatch[];
}

function scoreTemplate(template: CatalogTemplate, query: QueryWord[], whole: string, terms: Set<string>, purpose: PagePurpose | undefined): Scored {
  // A shared ListError or OverviewFilters is not a reason to start an invoice list
  // from billing or a filterable list from a dashboard. Still recognize named parts.
  const parts = Object.fromEntries(Object.entries(template.parts).filter(([name]) =>
    tokenize(name).every((word) => terms.has(singular(word))),
  ));
  // A sample noun alone (상품 in 상품 등록) cannot establish an intent.
  // Keep the verb as a keyword and still match the joined form 상품등록을.
  const keywords = template.keywords.filter((keyword) => {
    const [first, second] = keyword.split(/\s+/);
    if (!second || !HANGUL.test(first) || !template.sampleTerms.includes(first)) return true;
    return whole.replace(/\s+/g, "").includes(keyword.replace(/\s+/g, ""));
  });
  const doc = templateDoc({ ...template, parts, keywords }, { notFor: false });
  const fit = Math.round(scoreDoc(doc, query, whole) * purposeFactor(purpose, template.surface) * 10) / 10;
  const { scores, namesHit } = wordScores(doc, query);
  // A word counts against the template only when nothing the template is for uses it too:
  // "records" is in list-page's keywords and in its "one record's detail", and it is a list word.
  const free = query.filter((q, i) => scores[i] === 0 && telling(q));
  const mismatches: TemplateMismatch[] = [];
  for (const { when, instead } of template.notFor) {
    const { scores: hit } = wordScores(textDoc(when, when), free);
    const words = [...new Set(free.filter((_, i) => hit[i] > 0).map((q) => q.word))];
    if (words.length) mismatches.push({ when, ...(instead ? { instead } : {}), words });
  }
  const score = Math.round((fit - NOT_FOR_PENALTY * mismatches.length) * 10) / 10;
  return { template, doc, fit, score, named: namesHit.size, mismatches };
}

function templatePick(s: Scored, locale: "en" | "ko" | undefined): TemplatePick {
  const t = s.template;
  const ko = locale === "ko" ? t.i18n?.ko : undefined;
  return {
    kind: "template",
    name: t.name,
    score: s.score,
    fit: s.fit,
    title: ko?.title ?? t.title,
    description: ko?.description ?? t.description,
    question: ko?.question ?? t.question,
    install: `pottery add ${t.name}`,
    ...(t.installed !== undefined ? { installed: t.installed } : {}),
    ...(t.maturity ? { maturity: t.maturity } : {}),
    mismatches: s.mismatches,
    ...partsByRole(t),
    workflow: t.workflow && { ...t.workflow[locale ?? "en"], stories: t.workflow.stories },
    context: t.context,
    sampleTerms: t.sampleTerms,
  };
}

function pageShellPick(catalog: FindCatalog, locale: "en" | "ko" | undefined): TemplatePick {
  const component = catalog.components.find((c) => c.name === PAGE_SHELL);
  const description = component ? (locale === "ko" ? (component.i18n?.ko?.description ?? component.description) : component.description) : undefined;
  return {
    kind: "page-shell",
    name: PAGE_SHELL,
    score: 0,
    fit: 0,
    title: component?.title ?? "Page shell",
    ...(description ? { description } : {}),
    install: `pottery add ${PAGE_SHELL}`,
    ...(component?.installed !== undefined ? { installed: component.installed } : {}),
    ...(component?.maturity ? { maturity: component.maturity } : {}),
    mismatches: [],
    required: [],
    optional: [],
    examples: [],
    context: [],
    sampleTerms: [],
  };
}

/** Rank the templates for an idea and say what is missing from the first pick. */
export function planBuild(catalog: FindCatalog, idea: string, options: BuildOptions = {}): BuildPlan {
  // Repeating a noun in a longer request does not add evidence for the example domain.
  // Never turn a negative layout instruction into positive evidence for a template.
  // This is a conservative EN/KO vocabulary, not a general language parser.
  const positive = idea.replace(/(?:카드|헤더|푸터|바닥글|내비게이션|메뉴|히어로|버튼|사이드바|템플릿|프레임|여백|대시보드|CTA)(?:형|을|를|은|는)?\s*(?:없|빼|제외|말고|대신|쓰지|사용하지)|\b(?:without|no|omit|exclude|avoid|not)\s+(?:(?:a|any|the|an)\s+)?(?:cards?|headers?|footers?|hero|cta|navigation|sidebars?|templates?|dashboard|buttons?|page[- ]?shell)\b/giu, " ");
  const excluded = positive !== idea;
  const terms = new Set(tokenize(idea).map(singular));
  const seen = new Set<string>();
  const query = parseQuery(positive).filter((q) => {
    const term = singular(q.word);
    if (isGeneric(q) || seen.has(term)) return false;
    seen.add(term);
    return true;
  });
  const whole = idea.trim().toLowerCase();
  // A prefix alone ("tab" in "table") or multiple mentions in a spec can score highly.
  // Require a name, title or UI export match before ranking independent components.
  const words = new Set(query.flatMap(q => q.variants.map(v => v.word)));
  const candidates = catalog.components.filter(component => {
    const lib = new Set(Object.values(component.modules ?? {}).flat());
    const ui = component.exports.filter(name => !lib.has(name));
    if (lib.size && !ui.length) return false;
    return [component.name, component.title, ...ui, ...KO_NAMES[component.name] ?? []]
      .some(name => tokenize(name).some(word => words.has(singular(word))));
  });
  const components = find({ ...catalog, components: candidates }, query.map(q => q.word).join(" "), { kind: "component", limit: 5, locale: options.locale })
    .hits.filter(hit => !hit.deprecated && hit.score >= MIN_PART_SCORE)
    .map(hit => ({ name: hit.id, description: hit.description, inspect: `pottery info ${hit.id} --json --brief --spec` }));
  if (excluded) return { idea, approach: { kind: "compose", reason: "excluded" }, close: [], components, recommendation: pageShellPick(catalog, options.locale), alternatives: [], uncovered: [], missing: [] };
  const templates = catalog.templates ?? [];
  const purpose = pagePurpose(idea);
  // Between equal scores the template named by the request comes first ("설정 화면": settings-page, not a page that
  // mentions 재설정), then the catalog's (alphabetical) order.
  const ranked = templates.map((t) => scoreTemplate(t, query, whole, terms, purpose)).sort((a, b) => b.score - a.score || b.fit - a.fit || b.named - a.named);
  const matched = ranked.filter((s) => s.fit > 0);
  const best = ranked[0];
  // A single keyword left after an explicit PageShell exclusion is weak evidence.
  const borderline = best?.score === MIN_TEMPLATE_SCORE && best.mismatches.some((m) => m.instead === PAGE_SHELL);
  const fallback = !best ? ("no-templates" as const) : best.score < MIN_TEMPLATE_SCORE || borderline ? ("low-score" as const) : undefined;

  // `instead` names a template of this design system or PageShell; a later batch's template may not be here yet.
  const byName = new Map(ranked.map((s) => [s.template.name, s]));
  for (const s of ranked) for (const m of s.mismatches) if (m.instead) m.insteadAvailable = m.instead === PAGE_SHELL || byName.has(m.instead);
  // The template the idea looks most like (by fit, before the penalty) says what to start from instead.
  const nearest = [...matched].sort((a, b) => b.fit - a.fit)[0];
  const redirects = (nearest?.mismatches ?? []).filter((m) => m.instead && m.insteadAvailable);
  const insteadPick = (m: TemplateMismatch): TemplatePick => {
    const pick = m.instead === PAGE_SHELL ? pageShellPick(catalog, options.locale) : templatePick(byName.get(m.instead!)!, options.locale);
    return { ...pick, insteadOf: { template: nearest!.template.name, when: m.when } };
  };

  let recommendation: TemplatePick;
  let rest: TemplatePick[];
  let covering: Scored | undefined;
  if (fallback) {
    recommendation = pageShellPick(catalog, options.locale);
    rest = matched.slice(0, 2).map((s) => templatePick(s, options.locale));
  } else {
    covering = best;
    recommendation = templatePick(best, options.locale);
    rest = matched.slice(1, 3).map((s) => templatePick(s, options.locale));
  }
  const firsts: TemplatePick[] = [];
  for (const m of redirects) {
    if (m.instead === recommendation.name) recommendation = { ...recommendation, insteadOf: insteadPick(m).insteadOf };
    else if (!firsts.some((p) => p.name === m.instead)) firsts.push(insteadPick(m));
  }
  let alternatives = [...firsts, ...rest.filter((p) => !firsts.some((f) => f.name === p.name))].slice(0, Math.max(2, firsts.length));
  if (!fallback && alternatives.length < 2 && !alternatives.some((p) => p.name === PAGE_SHELL)) alternatives = [...alternatives, pageShellPick(catalog, options.locale)];

  const scores = covering ? wordScores(covering.doc, query).scores : query.map(() => 0);
  const uncovered = [...new Set(query.filter((q, i) => scores[i] === 0 && telling(q)).map((q) => q.word))];
  const have = new Set([PAGE_SHELL, ...(covering?.template.registryDependencies ?? [])]);
  const missing = uncovered.length
    ? find(catalog, uncovered.join(" "), { kind: "component", limit: 8, locale: options.locale }).hits.filter((h) => !have.has(h.id) && h.score >= MIN_PART_SCORE).slice(0, 5)
    : [];

  const covered = new Set(query.filter((q, i) => scores[i] > 0 && telling(q)).map((q) => q.word));
  const close = fallback ? [] : ranked.slice(1).filter((s) => s.score >= best!.score * AMBIGUITY_RATIO).map((s) => s.template.name);
  // "customer support inbox": the one word is the name of the page, and only one template has that name.
  const heads = (s: Scored) => s.doc.nameWords.filter((n) => query.some((q) => q.variants.some((v) => v.word === n)));
  const named = !!best && heads(best).some((n) => WORK.has(n) && ranked.every((s) => s === best || !s.doc.nameWords.includes(n)));
  const oneWord = covered.size < 2 && !named && uncovered.length > (purpose || close.length ? 0 : 1);
  const reason: ApproachReason = fallback === "no-templates" ? fallback
    : fallback ? (!matched.length ? "no-match" : redirects.some((m) => m.instead === PAGE_SHELL) ? "not-for" : "low-score")
    : purpose === "show" && best!.template.surface !== "marketing" ? "other-purpose"
    : oneWord ? "one-word"
    : "fits";
  const approach = { kind: reason === "fits" ? ("template" as const) : ("compose" as const), reason };
  return { idea, approach, close, components, recommendation, alternatives, ...(fallback ? { fallback } : {}), uncovered, missing };
}
