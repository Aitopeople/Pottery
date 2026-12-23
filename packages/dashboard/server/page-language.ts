import { t } from "./messages.js";
import type { VerifyFinding } from "./verify.js";

/**
 * `lang:page`: a page that is Korean only because its `<html lang>` says so. The preview's own language, which
 * `lang:ko` sets, exists nowhere in a product, so code that reads it looks translated in the preview and stays
 * English in use. What a story passes in is Korean in both (preview.ts, `storySample`), so text that is Korean
 * under `lang:ko` and English here was picked by product code.
 */

export interface PageText {
  text: string;
  /** `file:line:column` of the JSX around it, from the preview's `data-pottery-src`. */
  source?: string;
}

/** The text of each visible element, its placeholder and its accessible name, by place in the document. Runs in the page. */
export const READ_TEXTS = `(() => {
  const out = {};
  const visit = (el, path) => {
    if (/^(script|style|template|noscript)$/i.test(el.localName)) return;
    if (el.checkVisibility && el !== document.body && getComputedStyle(el).display !== "contents" && !el.checkVisibility({ visibilityProperty: true })) return;
    const source = el.closest("[data-pottery-src]")?.getAttribute("data-pottery-src") ?? undefined;
    const add = (key, text) => { if (text && text.trim()) out[key] = { text: text.replace(/\\s+/g, " ").trim(), source }; };
    add(path, [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(""));
    for (const name of ["placeholder", "aria-label"]) add(path + "@" + name, el.getAttribute(name));
    [...el.children].forEach((child, i) => visit(child, path + "/" + i));
  };
  visit(document.body, "");
  return out;
})()`;

export type PageTexts = Record<string, PageText>;

/** English words on their own: not part of an id, a file name or a unit after a number. */
const words = (text = "") => new Set(text.match(/(?<![A-Za-z0-9_./@-])[A-Za-z]{2,}(?![A-Za-z0-9_/@-]|\.[A-Za-z0-9])/g) ?? []);

/**
 * Text that is English at a place where the preview's Korean render writes Korean. A name both renders keep is
 * not one, nor is a word the English render does not have there (random or live data).
 */
export function englishOnKoreanPage(page: PageTexts, korean: PageTexts, english?: PageTexts): (PageText & { korean: string })[] {
  const out = new Map<string, PageText & { korean: string }>();
  for (const [place, { text, source }] of Object.entries(page)) {
    const ko = korean[place]?.text;
    if (!ko || !/[가-힣]/.test(ko)) continue;
    const kept = words(ko);
    const known = english && words(english[place]?.text);
    if ([...words(text)].some((w) => !kept.has(w) && (!known || known.has(w))) && !out.has(text)) out.set(text, { text, korean: ko, ...(source && { source }) });
  }
  return [...out.values()];
}

/** How many texts one finding quotes. */
const QUOTED = 5;

/** `read` renders the same story in the preview's Korean or English and returns its texts. */
export async function pageLanguageFindings(page: PageTexts, read: (lang: "ko" | "en") => Promise<PageTexts>): Promise<VerifyFinding[]> {
  const korean = await read("ko");
  // The English render costs a page load, so only a suspect asks for it.
  if (!englishOnKoreanPage(page, korean).length) return [];
  const found = englishOnKoreanPage(page, korean, await read("en"));
  if (!found.length) return [];
  const cut = (s: string) => (s.length > 60 ? `${s.slice(0, 59)}…` : s);
  const quoted = found.slice(0, QUOTED).map((f) => `"${cut(f.text)}" ("${cut(f.korean)}")`).join(", ");
  const nodes = [...new Set(found.flatMap((f) => f.source ?? []))].slice(0, QUOTED);
  return [{ kind: "language", severity: "warn", message: t().verify.pageLanguage(found.length, quoted), ...(nodes.length ? { nodes } : {}) }];
}
