import { singular, tokenize } from "../find/search.js";
import { stripParticle } from "../find/glossary.js";

/**
 * What a request that mentions something to show (a landing, a campaign, a brand) is for: the page that
 * shows it, or a screen for working on it ("landing page editor", "campaign list"). The same noun belongs to
 * both kinds: "community members" is the audience of a recruiting page and the rows of a permissions screen.
 * Undefined when nothing to show is mentioned; the templates' own words decide then.
 */
export type PagePurpose = "show" | "work";

const words = (...list: string[]) => new Set(list.map(singular));

/** Kinds of page that are named outright. They decide even when the thing shown is a work tool. */
const SHOW_PAGE = words("landing", "lookbook", "microsite", "랜딩", "룩북");
/** Words that lean toward showing; a word for work outweighs them ("campaign dashboard"), unless a page is named by them ("marketing page"). */
const SHOW = words(
  "brand", "campaign", "marketing", "launch", "promo", "promotion", "recruit", "recruiting", "recruitment", "portfolio", "magazine", "article", "essay", "interview", "editorial",
  "브랜드", "캠페인", "마케팅", "출시", "프로모션", "홍보", "모집", "포트폴리오", "매거진", "잡지", "기사", "에세이", "인터뷰", "화보",
);
export const WORK = words(
  "manage", "management", "admin", "dashboard", "list", "table", "queue", "inbox", "setting", "permission", "role", "approve", "approval", "edit", "editor", "search", "filter", "analytics", "register", "invoice", "schedule", "calendar",
  "관리", "관리자", "운영", "대시보드", "목록", "표", "대기열", "설정", "권한", "역할", "승인", "편집", "편집기", "수정", "검색", "필터", "분석", "조회", "등록", "일정", "현황",
);
/** Right after a page that shows, these name a screen for working on such pages: "landing page editor", "랜딩 페이지 목록". */
const WORK_ON = words(
  "admin", "analytics", "approval", "builder", "dashboard", "editor", "inbox", "list", "management", "manager", "queue", "setting", "table",
  "관리", "관리자", "대기열", "대시보드", "목록", "분석", "빌더", "설정", "승인", "제작", "편집", "편집기", "현황",
);
const PAGE = words("page", "site", "website", "페이지", "사이트", "웹사이트", "홈페이지");

/** A word as asked, and without its Korean particle or verb ending: `페이지를`, `관리하는`. */
const forms = (word: string) => [singular(word), stripParticle(word), stripParticle(word.replace(/(?:하는|하기|할)$/, "") + "을")].filter((w): w is string => !!w);

export function pagePurpose(request: string): PagePurpose | undefined {
  const all = tokenize(request).map(forms);
  const is = (i: number, set: Set<string>) => !!all[i]?.some((w) => set.has(w));
  const any = (set: Set<string>) => all.some((_, i) => is(i, set));
  for (let i = 0; i < all.length; i++) {
    let next = i + 1;
    while (is(next, PAGE)) next++;
    if (!is(i, SHOW_PAGE) && !(is(i, SHOW) && next > i + 1)) continue;
    return is(next, WORK_ON) ? "work" : "show";
  }
  if (!any(SHOW)) return undefined;
  return any(WORK) ? "work" : "show";
}

/** A template for the other purpose keeps this share of its score: found, but behind one that fits. */
export const OFF_PURPOSE_FACTOR = 0.5;

/** Only the marketing templates show; the ones written before `surface` existed are app screens. */
export function purposeFactor(purpose: PagePurpose | undefined, surface: string | undefined): number {
  return purpose && (purpose === "show") !== (surface === "marketing") ? OFF_PURPOSE_FACTOR : 1;
}
