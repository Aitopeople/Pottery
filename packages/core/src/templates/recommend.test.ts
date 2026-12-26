import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { NO_TOKENS, removeTemp, system, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { loadCatalog, loadContext, type FindCatalog } from "../find/catalog.js";
import { find } from "../find/search.js";
import { collectInfo } from "../info/info.js";
import { buildRegistry, type RegistryIndex } from "../registry/build.js";
import { installComponents } from "../registry/install.js";
import { planBuild, PAGE_SHELL } from "./recommend.js";

afterEach(removeTemp);

async function systemCatalog(root: string): Promise<FindCatalog> {
  const context = (await loadContext(root)) ?? { root, systemDir: root, inSystem: true, registryDir: join(root, "registry"), alias: "@/components/ui", implementation: "base-ui" };
  return loadCatalog(context, NO_TOKENS);
}

describe("find and info with templates", () => {
  it("reads templates from the built index, or from the sources before a build", async () => {
    const root = system();
    const before = await systemCatalog(root);
    expect(before.templates?.map((t) => t.name)).toEqual(["metric-overview", "preference-settings", "record-list"]);
    expect(before.templates?.find((t) => t.name === "record-list")?.i18n?.ko?.question).toBe("어떤 레코드가 있고, 그것으로 무엇을 할 수 있나?");
    buildRegistry(root);
    const after = await systemCatalog(root);
    expect(after.templates).toEqual(before.templates);
  });

  it("finds a template by its keywords in English and Korean, and by its question", async () => {
    const catalog = await systemCatalog(system());
    expect(find(catalog, "list of records").hits[0]).toMatchObject({ kind: "template", id: "record-list", write: "pottery info record-list" });
    expect(find(catalog, "대시보드", { kind: "template" }).hits.map((h) => h.id)).toEqual(["metric-overview"]);
    expect(find(catalog, "how are we doing", { kind: "template" }).hits[0].id).toBe("metric-overview");
    const ko = find(catalog, "목록", { kind: "template", locale: "ko" }).hits[0];
    expect(ko).toMatchObject({ id: "record-list", question: "어떤 레코드가 있고, 그것으로 무엇을 할 수 있나?" });
    expect(find(catalog, "table", { kind: "component" }).hits.every((h) => h.kind === "component")).toBe(true);
    expect(find(catalog, "", { kind: "template", value: "16px" }).hits).toEqual([]);
  });

  it("finds what a template is not for, below what it is for", async () => {
    const catalog = await systemCatalog(system());
    const hits = find(catalog, "onboarding form", { kind: "template" }).hits;
    expect(hits[0].id).toBe("preference-settings");
    expect(hits[0].score).toBeLessThan(5);
  });

  it("lists templates in info, and installed templates apart from components", async () => {
    const systemDir = system();
    cpSync(resolve(import.meta.dirname, "../../../../design-system/tokens"), join(systemDir, "tokens"), { recursive: true });
    buildRegistry(systemDir);
    const root = temp("pottery-product-");
    write(join(root, "pottery.config.ts"), `export default { system: { source: ${JSON.stringify(systemDir.replace(/\\/g, "/"))} } };\n`);
    installComponents(resolveConfig(root, { system: { source: systemDir } }), ["record-list"]);
    const context = (await loadContext(root))!;
    const info = await collectInfo(context, { version: "0.0.0", commands: [] });
    expect(info.templates.available.map((t) => t.name)).toEqual(["metric-overview", "preference-settings", "record-list"]);
    expect(info.templates.available.find((t) => t.name === "record-list")).toMatchObject({ question: expect.any(String), questionKo: expect.stringContaining("레코드"), parts: { ListToolbar: "required" } });
    expect(info.templates.installed.map((t) => t.name)).toEqual(["record-list"]);
    expect(info.components.installed.map((c) => c.name)).not.toContain("record-list");
    const brief = await collectInfo(context, { version: "0.0.0", commands: [], brief: true });
    expect(brief.templates.available[0]).toEqual({ name: "metric-overview", maturity: "experimental", question: "How are we doing this period?" });
  });
});

describe("planBuild", () => {
  it("keeps positively requested components when a layout is excluded", async () => {
    const catalog = await systemCatalog(system());
    const table = catalog.components.find(c => c.name === "table")!;
    catalog.components.push({ ...table, name: "card", title: "Card", exports: ["Card"] });
    const plan = planBuild(catalog, "table without cards");
    expect(plan.components?.map(c => c.name)).toEqual(["table"]);
    expect(plan.approach.kind).toBe("compose");
  });

  it("keeps a whole component match ahead of incidental prefixes and library helpers", async () => {
    const catalog = await systemCatalog(system());
    const table = catalog.components.find(c => c.name === "table")!;
    catalog.components.push(
      { ...table, name: "tabs", title: "Tabs", exports: ["Tabs"] },
      { ...table, name: "helpers", title: "Helpers", exports: ["useTable"], modules: { "@/lib/query": ["useTable"] } },
    );
    catalog.templates = catalog.templates?.map(t => ({ ...t, keywords: [...t.keywords, "일정표"] }));
    for (const idea of ["table", "표"]) {
      const plan = planBuild(catalog, idea);
      expect(plan.components?.map(c => c.name)).toEqual(["table"]);
      if (idea === "표") expect(plan.recommendation.name).toBe(PAGE_SHELL);
    }
  });

  it("recommends the best template, with two alternatives and its parts by role", async () => {
    const catalog = await systemCatalog(system());
    const plan = planBuild(catalog, "A searchable list of orders with filters");
    expect(plan.recommendation).toMatchObject({ kind: "template", name: "record-list", install: "pottery add record-list", required: ["ListToolbar"], optional: ["BulkActions"], examples: [] });
    expect(plan.fallback).toBeUndefined();
    // No other template matches, so the way out fills in; a template that shares no word is not a runner-up.
    expect(plan.alternatives.map((a) => a.name)).toEqual([PAGE_SHELL]);
    const both = planBuild(catalog, "account settings with a list of notification records");
    expect([both.recommendation, ...both.alternatives].map((a) => a.name)).toEqual(["preference-settings", "record-list", PAGE_SHELL]);
  });

  it("reads a Korean idea and answers with the Korean question", async () => {
    const catalog = await systemCatalog(system());
    const plan = planBuild(catalog, "이번 달 매출 대시보드 페이지", { locale: "ko" });
    expect(plan.recommendation).toMatchObject({ name: "metric-overview", question: "이번 기간에 우리는 어떻게 하고 있나?", examples: ["TrendChart"] });
  });

  it("says what in the idea a template is not for, and ranks it lower for it", async () => {
    const catalog = await systemCatalog(system());
    const plan = planBuild(catalog, "dashboard comparing two periods side by side");
    const overview = [plan.recommendation, ...plan.alternatives].find((p) => p.name === "metric-overview")!;
    // "periods" is not held against it: its description is about a period.
    expect(overview.mismatches).toEqual([{ when: "comparing two periods side by side", instead: "page-shell", insteadAvailable: true, words: ["comparing", "two", "side"] }]);
    expect(overview.score).toBeLessThan(overview.fit);
    expect(plan.recommendation.name).toBe(PAGE_SHELL);
    expect(plan.fallback).toBe("low-score");
    // The template it looks most like names PageShell instead, which is already the first pick.
    expect(plan.recommendation.insteadOf).toEqual({ template: "metric-overview", when: "comparing two periods side by side" });
  });

  it("puts what the nearest template names instead first among the alternatives", async () => {
    const catalog = await systemCatalog(system());
    const plan = planBuild(catalog, "metrics dashboard for editing records");
    expect(plan.recommendation.name).toBe("metric-overview");
    expect(plan.recommendation.mismatches).toEqual([{ when: "editing records", instead: "record-list", insteadAvailable: true, words: ["editing", "records"] }]);
    expect(plan.alternatives[0]).toMatchObject({ name: "record-list", insteadOf: { template: "metric-overview", when: "editing records" } });
  });

  it("says when what a template names instead is not in the design system yet", async () => {
    const catalog = await systemCatalog(system());
    const plan = planBuild(catalog, "record list showing one record's detail");
    const list = [plan.recommendation, ...plan.alternatives].find((p) => p.name === "record-list")!;
    expect(list.mismatches).toEqual([expect.objectContaining({ when: "one record's detail", instead: "record-detail", insteadAvailable: false })]);
    expect([plan.recommendation, ...plan.alternatives].map((p) => p.name)).not.toContain("record-detail");
  });

  it("lists the context the pick needs from the brief and the example words to replace", async () => {
    const catalog = await systemCatalog(system());
    const plan = planBuild(catalog, "A searchable list of tickets with filters");
    expect(plan.recommendation.context).toEqual([
      { key: "entity", required: true, en: "What one row is", ko: "한 행이 무엇인지" },
      { key: "fields", required: true, en: "The columns people scan and search by", ko: "훑어보고 검색하는 열" },
      { key: "rowActions", required: false, en: "What can be done to one row", ko: "한 행에 할 수 있는 작업" },
    ]);
    expect(plan.recommendation.sampleTerms).toEqual(["order", "orders", "주문", "주문번호"]);
    expect(plan.alternatives.find((p) => p.kind === "page-shell")).toMatchObject({ context: [], sampleTerms: [] });
  });

  it("reads a registry index built before structured notFor", async () => {
    const root = system();
    buildRegistry(root);
    const file = join(root, "registry", "index.json");
    const index = JSON.parse(readFileSync(file, "utf8")) as RegistryIndex;
    for (const t of index.templates!) t.template = { ...t.template, notFor: t.template.notFor.map((n) => n.when) as never, context: undefined as never, sampleTerms: undefined as never };
    writeFileSync(file, JSON.stringify(index));
    const plan = planBuild(await systemCatalog(root), "dashboard comparing two periods side by side");
    const overview = [plan.recommendation, ...plan.alternatives].find((p) => p.name === "metric-overview")!;
    expect(overview.mismatches).toEqual([{ when: "comparing two periods side by side", words: ["comparing", "two", "side"] }]);
    expect(overview.context).toEqual([]);
  });

  it("starts from PageShell when no template fits, and finds the parts the idea needs", async () => {
    const catalog = await systemCatalog(system());
    const plan = planBuild(catalog, "a booking page with a date picker");
    expect(plan.recommendation).toMatchObject({ kind: "page-shell", name: PAGE_SHELL, install: "pottery add page-shell", description: "The frame a page starts from" });
    expect(plan.fallback).toBe("low-score");
    expect(plan.uncovered).toEqual(["booking", "date", "picker"]);
    expect(plan.missing.map((h) => h.id)).toEqual(["date-picker"]);
  });

  it("names the parts a template lacks for the idea, leaving out what it already installs", async () => {
    const catalog = await systemCatalog(system());
    const plan = planBuild(catalog, "list of invoices with a table and a due date picker");
    expect(plan.recommendation.name).toBe("record-list");
    expect(plan.uncovered).toEqual(["invoices", "due", "date", "picker"]);
    expect(plan.missing.map((h) => h.id)).toEqual(["date-picker"]);
    expect(plan.components).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: "table", inspect: "pottery info table --json --brief --spec" }),
      expect.objectContaining({ name: "date-picker" }),
    ]));
    expect(planBuild({ ...catalog, templates: [] }, plan.idea).components).toEqual(plan.components);
  });

  it("reads what the page is for from the idea's verb, not from the example domain's nouns", async () => {
    // The shipped templates, from their sources (so the built registry's age does not matter): their keywords
    // carry what people call the act, their sampleTerms stay out of the score.
    const systemDir = resolve(import.meta.dirname, "../../../../design-system");
    const catalog = loadCatalog({ ...(await loadContext(systemDir))!, registryDir: join(systemDir, "registry-not-built") });
    const pick = (idea: string) => planBuild(catalog, idea, { locale: "ko" }).recommendation.name;
    // Issuing and surveying make a record: a form, whatever the record is about.
    expect(pick("회원 쿠폰 발급")).toBe("form-page");
    expect(pick("반품 설문")).toBe("form-page");
    // Looking up what was issued is a list.
    expect(pick("쿠폰 발급 내역 조회")).toBe("list-page");
    // "회원" is detail-page's example domain and "반품" is queue-page's: neither pulls the idea to its template.
    expect(pick("회원 목록")).toBe("list-page");
    expect(pick("반품")).toBe(PAGE_SHELL);
  });

  // Template batch 3's confusion cases (its design, §7.1). Each turns on a template the batch adds: until that
  // template is in the design system the case is a todo; once it is, the pick must be the one written here.
  // "회원 목록" → list-page is above, and must keep passing.
  const shipped = resolve(import.meta.dirname, "../../../../design-system");
  it("distinguishes record lists from adjacent tasks in both languages", async () => {
    const catalog = loadCatalog({ ...(await loadContext(shipped))!, registryDir: join(shipped, "registry-not-built") });
    const cases = [
      ["list-page", "쇼핑몰 VIP 회원 등급별 검색", "Search the list of VIP customers by grade"],
      ["members-page", "팀원 초대와 역할 변경", "Invite team members and change their roles"],
      ["list-page", "고객사 미수금 인보이스 검색과 필터", "Search and filter overdue customer invoices"],
      ["billing-page", "내 구독 결제 수단 변경", "Change my subscription payment method"],
      ["list-page", "인보이스 목록에서 청구서를 차례로 열어 원본 대조", "Browse an invoice list and inspect each invoice in turn"],
      ["queue-page", "승인 대기 중인 반품 요청 일괄 처리", "Bulk approve return requests in the queue"],
      ["detail-page", "주문 한 건의 상세 정보와 이력", "Order details and activity history"],
      ["card-grid", "사진으로 상품 고르기", "Choose products by picture"],
      ["unified-results", "고객 주문 문서 통합 검색", "Unified search across customers, orders and documents"],
      ["inbox-page", "안 읽은 메시지와 받은편지함", "Inbox with unread messages"],
      ["kanban-board", "작업 단계별 칸반 보드", "Kanban board for tracking tasks by stage"],
      ["calendar-page", "달력으로 예약과 일정 관리", "Manage bookings and deadlines on a calendar"],
      ["card-grid", "프로젝트 갤러리", "Project gallery"],
      ["unified-results", "워크스페이스 통합검색", "Global search"],
      ["list-page", "주문 검색과 상태 필터", "Search orders and filter by status"],
      ["form-page", "상품 등록", "Register a product"],
      ["dashboard-overview", "주문 현황 대시보드", "Order status dashboard"],
      ["billing-page", "내 구독과 청구서", "My subscription and invoices"],
      ["card-grid", "사진으로 상품을 찾아보는 갤러리", "Browse products by photo"],
      ["list-page", "청구서 목록 조회", "List of invoices"],
      ["unified-results", "통합 검색 필터", "Unified search with filters"],
      ["unified-results", "통합검색과 필터", "Unified search"],
      ["auth-page", "비밀번호를 찾고 싶어", "I forgot my password"],
      ["list-page", "목록에서 고르기", "Choose from a list"],
      ["form-page", "상품등록을 도와줘", "Product registration form"],
      ["form-page", "사진을 첨부해 상품 등록", "Register a product with a photo"],
      ["auth-page", "로그인", "SignInForm"],
      ["landing-event", "원데이 클래스 행사 페이지", "Landing page for a print workshop"],
      ["landing-demo", "직접 써 보는 앱 소개 랜딩", "App landing with an interactive demo"],
      ["landing-moment", "물때 알림 서비스 소개", "Landing page for a tide alert"],
      ["landing-output", "제품 소개 랜딩 페이지", "Landing page for our product"],
      ["list-page", "등급별 회원 목록", "List of members by grade"],
      ["list-page", "고객사 인보이스를 검색하고 걸러서 미수금이 있는 걸 찾기", "A finance team searches and filters customers' invoices to find the ones still unpaid"],
      ["page-shell", "환불을 승인하기 전에 비밀번호를 한 번 더 확인받게 해 줘", "Ask for a password again before confirming a refund"],
    ] as const;
    for (const [want, ko, en] of cases) {
      for (const locale of ["ko", "en"] as const) {
        const idea = locale === "ko" ? ko : en;
        expect.soft(planBuild(catalog, idea, { locale }).recommendation.name, idea).toBe(want);
      }
    }
  });

  const batch3 = [
    { idea: "팀원 초대하고 권한 바꾸기", want: "members-page", when: "members-page" },
    { idea: "재무팀 인보이스 검색", want: "list-page", when: "billing-page" },
    { idea: "요금제 비교 페이지", want: PAGE_SHELL, when: "billing-page" },
    { idea: "compare pricing plans", want: PAGE_SHELL, when: "billing-page" },
    { idea: "구독 사용량과 결제 수단", want: "billing-page", when: "billing-page" },
    { idea: "기간 비교", want: "dashboard-comparison", when: "billing-page" },
    { idea: "택배사 연동을 단계별로 설정", want: "form-wizard", when: "form-wizard" },
    // Not "쿠폰 만들기": "만들기" is in GENERIC (nearly every idea ends with it), so with no word for the kind of
    // page that idea has nothing to score and rightly falls back to PageShell.
    { idea: "쿠폰 생성", want: "form-page", when: "form-wizard" },
    { idea: "로그인 화면", want: "auth-page", when: "auth-page" },
    { idea: "권한 없음 페이지", want: "status-page", when: "auth-page" },
  ];
  for (const { idea, want, when } of batch3) {
    const title = `picks ${want} for "${idea}" once ${when} exists (template batch 3)`;
    if (!existsSync(join(shipped, "templates", when))) {
      it.todo(title);
      continue;
    }
    it(title, async () => {
      const catalog = loadCatalog({ ...(await loadContext(shipped))!, registryDir: join(shipped, "registry-not-built") });
      expect(planBuild(catalog, idea, { locale: "ko" }).recommendation.name).toBe(want);
    });
  }

  it("starts from PageShell when the design system has no templates", async () => {
    const catalog = await systemCatalog(system({ templates: false }));
    const plan = planBuild(catalog, "orders list");
    expect(plan).toMatchObject({ fallback: "no-templates", recommendation: { name: PAGE_SHELL }, alternatives: [] });
  });
});

