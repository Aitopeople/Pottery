import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FIXTURES, REPO_TEMPLATES, removeTemp, temp } from "../../test/template-system.js";
import { lintTemplates } from "./lint.js";

afterEach(removeTemp);

describe("template.md format check", () => {
  function fixtureCopy(): string {
    const root = temp("pottery-lint-");
    cpSync(FIXTURES, root, { recursive: true });
    return root;
  }
  const edit = (file: string, from: string | RegExp, to: string) => writeFileSync(file, readFileSync(file, "utf8").replace(from, to));
  const messages = (dir: string) => lintTemplates(dir).problems.map((p) => `${p.file}:${p.line} ${p.message}`);

  it("asks a template whose name does not say it to declare its surface, as app or marketing", () => {
    const root = fixtureCopy();
    const item = join(root, "record-list", "registry-item.json");
    edit(item, '"surface": "app",\n', "");
    expect(messages(root).join("\n")).toMatch(/record-list\/registry-item\.json:1 meta\.template\.surface is missing: the name record-list/);
    edit(item, '"template": {\n', '"template": {\n      "surface": "landing",\n');
    expect(messages(root).join("\n")).toMatch(/meta\.template\.surface must be "app" or "marketing", not "landing"/);
    edit(item, '"surface": "landing"', '"surface": "marketing"');
    expect(messages(root)).toEqual([]);
  });

  it("does not ask the shipped templates for a surface their names already say", () => {
    expect(lintTemplates(REPO_TEMPLATES).problems.filter((p) => p.message.includes("surface"))).toEqual([]);
  });

  it("passes the fixture templates", () => {
    const { templates, problems } = lintTemplates(FIXTURES);
    expect(problems).toEqual([]);
    expect(templates).toEqual(["metric-overview", "preference-settings", "record-list"]);
  });

  it("reports sections out of order, a missing way out and a question of more than one line", () => {
    const root = fixtureCopy();
    const md = join(root, "record-list", "template.md");
    edit(md, "## Frame", "## Frame tmp");
    edit(md, "## Use when", "## Frame");
    edit(md, "## Frame tmp", "## Use when");
    edit(md, ": start from `record-detail`", "");
    edit(md, "what can I do with them?\n", "what can I do with them?\nAnd more.\n");
    const out = messages(root);
    expect(out).toContainEqual(expect.stringMatching(/^record-list\/template\.md:\d+ sections must be "## Use when", "## Not for"/));
    expect(out).toContainEqual(expect.stringMatching(/^record-list\/template\.md:\d+ say what to start from instead/));
    expect(out).toContainEqual(expect.stringMatching(/^record-list\/template\.md:3 the question is one line/));
  });

  it("checks the Parts table against registry-item.json and the States against the stories", () => {
    const root = fixtureCopy();
    edit(join(root, "record-list", "template.md"), "| BulkActions | optional |", "| BulkActions | example |");
    edit(join(root, "record-list", "template.md"), "| No records | `Empty` |", "| No records | `Nothing` |");
    edit(join(root, "metric-overview", "registry-item.json"), '"TrendChart": "example"', '"TrendChart": "example", "Legend": "maybe"');
    const out = messages(root);
    expect(out).toContainEqual(expect.stringMatching(/record-list\/template\.md:\d+ part BulkActions is example here and optional in registry-item.json/));
    expect(out).toContainEqual(expect.stringMatching(/record-list\/template\.md:\d+ story Nothing is not exported from page\.stories\.tsx/));
    expect(out).toContainEqual("metric-overview/registry-item.json:1 part Legend: role must be required, optional, example, not maybe");
    expect(out).toContainEqual("metric-overview/registry-item.json:1 part Legend has no parts/Legend.tsx file of type registry:component");
    expect(out).toContainEqual(expect.stringMatching(/metric-overview\/template\.md:\d+ part Legend is missing from the Parts table/));
  });

  it("checks that the Korean copy has the same sections and table rows", () => {
    const root = fixtureCopy();
    const ko = join(root, "record-list", "template.ko.md");
    edit(ko, "| BulkActions | 선택 | 고른 행에 대한 작업 | 여러 행을 한 번에 바꿀 때만 |\n", "");
    edit(ko, "## 구성\n\n- 도구 막대는 표 위에 둔다. 필터가 표의 내용을 바꾼다.\n\n", "");
    rmSync(join(root, "preference-settings", "template.ko.md"));
    const out = messages(root);
    expect(out).toContain("record-list/template.ko.md:1 6 sections; template.md has 7");
    expect(out).toContainEqual(expect.stringMatching(/record-list\/template\.ko\.md:\d+ "## 부품" table has 1 rows; template\.md's "## Parts" has 2/));
    expect(out).toContainEqual(expect.stringMatching(/record-list\/template\.ko\.md:\d+ parts ListToolbar; template\.md has ListToolbar, BulkActions/));
    expect(out).toContain("preference-settings/template.ko.md:1 missing; every template has a Korean copy with the same sections and rows");
  });

  it("takes Not for as a table, and names in cells with a note after them", () => {
    const root = fixtureCopy();
    const md = join(root, "record-list", "template.md");
    edit(
      md,
      "- One record's detail: start from `record-detail`\n- A dashboard of headline numbers: start from `metric-overview`\n",
      "| Request | Start from instead |\n| --- | --- |\n| One record's detail | `PageShell` alone |\n| A dashboard of headline numbers | `metric-overview` |\n",
    );
    edit(
      join(root, "record-list", "template.ko.md"),
      "- 레코드 하나의 상세: `record-detail`에서 시작한다\n- 핵심 수치 대시보드: `metric-overview`에서 시작한다\n",
      "| 요청 | 대신 시작할 것 |\n| --- | --- |\n| 레코드 하나의 상세 | `PageShell`만 |\n| 핵심 수치 대시보드 | `metric-overview` |\n",
    );
    edit(md, "| BulkActions | optional |", "| `BulkActions` (from `metric-overview`) | Optional |");
    edit(md, "| No records | `Empty` |", "| No records | `Empty` (flow) |");
    expect(messages(root)).toEqual([]);
    edit(md, "| A dashboard of headline numbers | `metric-overview` |", "| A dashboard of headline numbers | a dashboard |");
    expect(messages(root)).toEqual([expect.stringMatching(/^record-list\/template\.md:\d+ say what to start from instead/)]);
  });

  it("checks registry-item.json's template metadata", () => {
    const root = fixtureCopy();
    edit(join(root, "record-list", "registry-item.json"), /"keywords": \[[^\]]*\]/, '"keywords": ["list"]');
    edit(join(root, "record-list", "registry-item.json"), /"notFor": \[[^\]]*\]/, '"notFor": []');
    const out = messages(root);
    expect(out).toContain("record-list/registry-item.json:1 meta.template.keywords needs English and Korean words");
    expect(out).toContain("record-list/registry-item.json:1 meta.template.notFor is empty: every template says when not to use it");
  });

  it("wants notFor as { when, instead }, a plain string still read but reported", () => {
    const root = fixtureCopy();
    const item = join(root, "preference-settings", "registry-item.json");
    edit(item, /"notFor": \[[\s\S]*?\]/, '"notFor": ["a multi-step onboarding form", { "when": "a wizard" }, { "when": "itself", "instead": "preference-settings" }]');
    const out = messages(root);
    expect(out).toContain('preference-settings/registry-item.json:1 meta.template.notFor "a multi-step onboarding form": write it as { "when", "instead" } with the template (or page-shell) to start from instead');
    expect(out).toContain('preference-settings/registry-item.json:1 meta.template.notFor "a wizard": instead is missing (another template\'s name, or page-shell)');
    expect(out).toContain('preference-settings/registry-item.json:1 meta.template.notFor "itself": instead must be another template\'s name or page-shell, not preference-settings');
  });

  it("takes a later template that notFor names instead as the way out in Not for", () => {
    // record-detail is not a folder here; record-list's registry-item.json names it as instead.
    const root = fixtureCopy();
    expect(messages(root)).toEqual([]);
    edit(join(root, "record-list", "registry-item.json"), '"instead": "record-detail"', '"instead": "page-shell"');
    expect(messages(root)).toEqual([expect.stringMatching(/^record-list\/template\.md:11 say what to start from instead/)]);
  });

  it("checks the Context table against meta.template.context and content.ts", () => {
    const root = fixtureCopy();
    const md = join(root, "record-list", "template.md");
    edit(md, "| Row actions | `rowActions` | refund | no |", "| Row actions | `rowActions` | refund | yes |");
    edit(md, "| Fields | `fields` | order number, customer, total | yes |\n", "| Fields | `columns` | order number, customer, total | yes |\n");
    edit(join(root, "metric-overview", "content.ts"), "period:", "range:");
    const out = messages(root);
    expect(out).toContainEqual(expect.stringMatching(/^record-list\/template\.md:\d+ context rowActions is required here and not required in registry-item\.json$/));
    expect(out).toContainEqual(expect.stringMatching(/^record-list\/template\.md:\d+ context columns is not in registry-item\.json's meta\.template\.context$/));
    expect(out).toContainEqual(expect.stringMatching(/^record-list\/template\.md:\d+ context fields is missing from the Context table$/));
    expect(out).toContainEqual(expect.stringMatching(/^record-list\/template\.ko\.md:\d+ context fields entity, fields, rowActions; template\.md has entity, columns, rowActions$/));
    expect(out).toContain("metric-overview/content.ts:1 context period is not a field of content.ts");
  });

  it("wants the Context section between Parts and Composition", () => {
    const root = fixtureCopy();
    const md = join(root, "preference-settings", "template.md");
    const text = readFileSync(md, "utf8");
    const context = /## Context\n[\s\S]*?(?=## Composition)/.exec(text)![0];
    writeFileSync(md, text.replace(context, "").replace("## States", `${context}## States`));
    expect(messages(root)).toContainEqual(expect.stringMatching(/^preference-settings\/template\.md:\d+ sections must be .*"## Parts", "## Context", "## Composition", "## States" in this order/));
  });

  it("wants content.ts, installed with the page, and the example's words in English and Korean", () => {
    const root = fixtureCopy();
    rmSync(join(root, "metric-overview", "content.ts"));
    edit(join(root, "record-list", "registry-item.json"), /\s*\{ "path": "content.ts"[^}]*\},?|\s*\{\s*"path": "content.ts",[^}]*\},/, "");
    edit(join(root, "record-list", "registry-item.json"), /"sampleTerms": \[[^\]]*\]/, '"sampleTerms": ["order"]');
    edit(join(root, "preference-settings", "registry-item.json"), /"sampleTerms": \[[^\]]*\]/, '"sampleTerms": []');
    edit(join(root, "preference-settings", "registry-item.json"), /"context": \[[\s\S]*?\n\s*\]/, '"context": []');
    const out = messages(root);
    expect(out).toContain("metric-overview/content.ts:1 missing; the example domain (entity, fields, states, actions, sample rows) lives here");
    expect(out).toContain("record-list/registry-item.json:1 content.ts is not in files: the page imports it, so it installs with the page");
    expect(out).toContain("record-list/registry-item.json:1 meta.template.sampleTerms needs English and Korean words");
    expect(out).toContain("preference-settings/registry-item.json:1 meta.template.sampleTerms is empty: list the example domain's words, so the evals can count the ones left in another domain's page");
    expect(out).toContain("preference-settings/registry-item.json:1 meta.template.context is empty: say what the page needs to know from the request, keyed by the field of content.ts it fills");
  });

  describe.runIf(lintTemplates(REPO_TEMPLATES).templates.length > 0)("the templates in this repository", () => {
    it("pass the template format check", () => {
      expect(lintTemplates(REPO_TEMPLATES).problems).toEqual([]);
    });
  });
});
