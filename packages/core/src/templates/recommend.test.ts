import { cpSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { NO_TOKENS, removeTemp, system, temp, write } from "../../test/template-system.js";
import { resolveConfig } from "../config.js";
import { loadCatalog, loadContext, type FindCatalog } from "../find/catalog.js";
import { find } from "../find/search.js";
import { collectInfo } from "../info/info.js";
import { buildRegistry } from "../registry/build.js";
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
    expect(find(catalog, "list of records").hits[0]).toMatchObject({ kind: "template", id: "record-list", write: "pottery add record-list" });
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
    expect(overview.mismatches).toEqual([{ notFor: "comparing two periods side by side", words: ["comparing", "two", "side"] }]);
    expect(overview.score).toBeLessThan(overview.fit);
    expect(plan.recommendation.name).toBe(PAGE_SHELL);
    expect(plan.fallback).toBe("low-score");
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
  });

  it("starts from PageShell when the design system has no templates", async () => {
    const catalog = await systemCatalog(system({ templates: false }));
    const plan = planBuild(catalog, "orders list");
    expect(plan).toMatchObject({ fallback: "no-templates", recommendation: { name: PAGE_SHELL }, alternatives: [] });
  });
});

