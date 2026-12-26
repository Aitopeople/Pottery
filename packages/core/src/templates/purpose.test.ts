import { join, resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { loadCatalog, loadContext, type FindCatalog } from "../find/catalog.js";
import { find } from "../find/search.js";
import { pagePurpose } from "./purpose.js";
import { planBuild } from "./recommend.js";

const shipped = resolve(import.meta.dirname, "../../../../design-system");
let catalog: FindCatalog;
beforeAll(async () => {
  catalog = loadCatalog({ ...(await loadContext(shipped))!, registryDir: join(shipped, "registry-not-built") });
});
const WORK_SCREENS = () => new Set(catalog.templates!.filter((t) => t.surface !== "marketing").map((t) => t.name));

describe("what a page is for", () => {
  it.each([
    ["landing for project management", "show"],
    ["프로젝트 관리 도구의 랜딩 페이지", "show"],
    ["landing page with a queue number", "show"],
    ["marketing page with a feature list", "show"],
    ["마케팅 페이지, 기능 목록과 가격표", "show"],
    ["커뮤니티 멤버 모집 페이지", "show"],
    ["브랜드 이야기", "show"],
    ["캠페인 대시보드", "work"],
    ["campaign analytics", "work"],
    ["랜딩 페이지 목록", "work"],
    ["랜딩페이지 관리", "work"],
    ["랜딩 페이지를 편집하는 화면", "work"],
    ["landing page editor", "work"],
    ["landing page builder with a queue of drafts to approve", "work"],
    ["member permissions", undefined],
    ["music streaming", undefined],
  ] as const)("%s reads as %s", (request, want) => expect(pagePurpose(request)).toBe(want));

  // The same nouns, two pages.
  it.each([
    ["커뮤니티 멤버 모집을 위한 브랜드 랜딩 페이지", "커뮤니티 멤버의 권한을 관리하는 운영 페이지"],
    ["Brand landing page to recruit community members", "Operations page to manage community members' permissions"],
  ])("tells a recruiting page from a permissions screen: %s", (landing, admin) => {
    const shown = find(catalog, landing, { kind: "template" }).hits.map((h) => h.id);
    expect(WORK_SCREENS().has(shown[0]!)).toBe(false);
    expect(planBuild(catalog, landing)).toMatchObject({ approach: { kind: "compose" } });
    expect(WORK_SCREENS().has(planBuild(catalog, landing).recommendation.name)).toBe(false);
    expect(find(catalog, admin, { kind: "template" }).hits[0]!.id).toBe("members-page");
    expect(planBuild(catalog, admin)).toMatchObject({ approach: { kind: "template" }, recommendation: { name: "members-page" } });
  });

  it.each([
    ["인물 사진작가의 포트폴리오", "A portrait photographer's portfolio"],
    ["온라인 매거진의 장문 인터뷰", "A long interview in an online magazine"],
    ["생성형 AI 채팅 화면", "A generative AI chat screen"],
    ["지도 중심의 여행 앱", "A map-centered travel app"],
    ["음악 스트리밍 앱의 재생 화면", "The player of a music streaming app"],
    ["인터랙티브 출시 페이지", "An interactive launch page"],
    ["고급 패션 쇼핑몰", "A premium fashion store"],
  ])("sends a page no template answers to its own content: %s", (...ideas) => {
    for (const idea of ideas) expect.soft(planBuild(catalog, idea).approach.kind, idea).toBe("compose");
  });

  it.each([
    ["주문 검색과 상태 필터", "Search orders and filter by status", "list-page"],
    ["작업 단계별 칸반 보드", "Kanban board for tracking tasks by stage", "kanban-board"],
    ["로그인 화면", "Sign in page", "auth-page"],
    ["설정화면", "Settings page", "settings-page"],
    ["원데이 클래스 행사 페이지", "Landing page for a print workshop", "landing-event"],
  ])("keeps a template for the request it answers: %s", (ko, en, want) => {
    for (const idea of [ko, en]) expect.soft(planBuild(catalog, idea), idea).toMatchObject({ approach: { kind: "template", reason: "fits" }, recommendation: { name: want } });
  });

  it.each(["캠페인 관리", "브랜드 관리 화면", "landing page editor", "랜딩페이지 관리", "landing page management screen", "마케팅 페이지, 기능 목록과 가격표"])("does not call one shared word a match: %s", (idea) => {
    expect(planBuild(catalog, idea).approach.kind).toBe("compose");
  });

  it.each([["support inbox", "inbox-page"], ["customer support inbox", "inbox-page"], ["vendor contract approval queue", "queue-page"]])("keeps a page asked for by its name, whatever it is about: %s", (idea, want) => {
    expect(planBuild(catalog, idea)).toMatchObject({ approach: { kind: "template" }, recommendation: { name: want } });
  });

  it("keeps the event page for an event that has a schedule to show", () => {
    expect(find(catalog, "print workshop schedule and registration page", { kind: "template" }).hits.map((h) => h.id)).toContain("landing-event");
    expect(planBuild(catalog, "event registration page")).toMatchObject({ approach: { kind: "template" }, recommendation: { name: "landing-event" } });
  });

  it("names the templates the words do not decide between", () => {
    const plan = planBuild(catalog, "dashboard");
    expect([plan.recommendation.name, ...plan.close].sort()).toEqual(["dashboard-comparison", "dashboard-overview"]);
  });

  it("does not take the word page for a match with every -page template", () => {
    const hits = find(catalog, "투명한 유리 페이지", { kind: "template" }).hits;
    expect(hits.filter((h) => h.id.endsWith("-page"))).toEqual([]);
    expect(find(catalog, "list page", { kind: "template" }).hits[0]).toMatchObject({ id: "list-page", write: "pottery info list-page" });
  });
});

it.each(["카드 없이 그래프만 있는 대시보드", "히어로와 CTA 없는 제품 소개 페이지", "헤더와 푸터 없는 제품 랜딩 페이지", "Sales dashboard without cards", "No template for this landing page"])("respects layout exclusions: %s", idea => {
  expect(planBuild(catalog, idea)).toMatchObject({ approach: { kind: "compose", reason: "excluded" }, alternatives: [] });
});
