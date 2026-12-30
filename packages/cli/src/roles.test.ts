import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import {
  find, loadCatalog, loadContext, readRegistryIndex, readRegistryItem, validateComponentRoles, withLocale,
} from "@ptry/core";
import { componentSpec, itemApi, itemInfo } from "./itemInfo.js";

const systemDir = resolve(import.meta.dirname, "../../../design-system");
const context = (await loadContext(systemDir))!;

it("reads the English contract in both locales of every UI from the installed spec parser, excluding no newly added UI", () => {
  const index = readRegistryIndex(context.registryDir);
  const checked = new Set<string>();
  for (const { name } of index.items) {
    const item = readRegistryItem(context.registryDir, index.version, context.implementation, name);
    if (!item.files.some(f => f.type === "registry:ui")) continue;
    expect(checked.has(name), name).toBe(false);
    checked.add(name);
    const [en, ko] = (["en", "ko"] as const).map(locale => withLocale(locale, () => {
      const spec = componentSpec(systemDir, name);
      expect(spec?.locale, name).toBe("en");
      for (const key of ["role", "decisions", "usage", "states", "narrow", "accessibility", "spacing"] as const) {
        expect(spec?.[key]?.trim(), [name, locale, key].join("/")).toBeTruthy();
      }
      return spec!;
    }));
    expect(ko, name).toEqual(en);
  }
  // Compare the built registry against the actual UI sources, including new
  // additions and intentional removals. A minimum count misses substitutions.
  const source = new Set<string>();
  for (const path of globSync("components/*/registry-item.json", { cwd: systemDir })) {
    const item = JSON.parse(readFileSync(resolve(systemDir, path), "utf8"));
    if (item.files.some((file: { type: string }) => file.type === "registry:ui")) source.add(item.name);
  }
  expect(source.has("table")).toBe(true);
  expect(checked).toEqual(source);
});

it("serves every shipped UI role in both languages with a real import, without alias collisions", { timeout: 30_000 }, () => {
  const built = loadCatalog(context);
  const sources = loadCatalog({ ...context, registryDir: resolve(systemDir, "registry-not-built") });
  const aliases = new Map<string, string>();
  const index = readRegistryIndex(context.registryDir);
  for (const { name } of index.items) {
    const item = readRegistryItem(context.registryDir, index.version, context.implementation, name);
    if (!item.files.some(file => file.type === "registry:ui")) continue;
    const component = built.components.find(c => c.name === name);
    const roles = component?.roles;
    expect(roles?.length, name).toBeGreaterThan(0);
    expect(sources.components.find(c => c.name === name)?.roles, name).toEqual(roles);
    for (const role of roles!) {
      expect(component?.exports, name).toContain(role.export);
      expect(role.when.ko, name).toMatch(/[가-힣]/);
      expect(role.when.en, name).toMatch(/[a-z]/i);
      for (const locale of ["ko", "en"] as const) for (const phrase of role[locale]) {
        const key = phrase.normalize("NFC").toLowerCase().replace(/[\s_-]+/g, "");
        expect(aliases.get(key), phrase).toBeUndefined();
        aliases.set(key, name);
        const result = find(built, phrase, { kind: "component", limit: 1, locale });
        expect(result.ambiguous, phrase).toBe(false);
        expect(result.hits[0], phrase).toMatchObject({ id: name, role: { export: role.export, when: role.when[locale] } });
        expect(result.hits[0]?.write, phrase).toContain("{ " + role.export + " }");
      }
    }
  }
});

it("keeps a caller role brief and points to a real export in built and unbuilt systems", () => {
  const built = loadCatalog(context);
  const sources = loadCatalog({ ...context, registryDir: resolve(systemDir, "registry-not-built") });
  const questions = [
    ["반복 항목 줄바꿈", "wrap repeated items", "wrap", "Wrap"],
    ["항목별 여러 값", "multiple values per label", "description-list", "DescriptionList"],
    ["차트 값 목록", "chart value list", "chart", "ChartValueList"],
    ["기간별 수치 비교", "compare records", "table", "Table"],
    ["조회 기간 전환", "range switcher", "toggle-group", "ToggleGroup"],
    ["카드 내부 정렬", "card alignment", "card", "Card"],
    ["카드 비교", "compare cards", "card", "CardGroup"],
    ["인라인 편집", "inline editing", "editable", "Editable"],
    ["태그 입력", "free tags", "tags-input", "TagsInput"],
    ["적용한 필터", "applied filters", "filter-bar", "FilterBar"],
    ["넘치는 버튼", "overflow actions", "overflow", "Overflow"],
    ["복수 선택", "multi select", "combobox", "Combobox"],
    ["데이터 테이블", "data table", "table", "Table"],
    ["셀 편집", "edit table cells", "table", "Table"],
    ["행 펼치기", "expandable rows", "table", "Table"],
    ["셀 범위 선택", "cell selection", "table", "Table"],
    ["행 그룹화", "group rows", "table", "Table"],
    ["열 너비 유지", "fixed columns", "table", "Table"],
    ["수치 비교", "compare metrics", "stat", "StatGroup"],
    ["카드 이동", "move a card", "drag-drop", "Sortable"],
    ["드롭 대상", "drop target", "drag-drop", "Droppable"],
    ["스크롤바 여백", "scrollbar gutter", "page-shell", "PageShell"],
  ];
  for (const catalog of [built, sources]) {
    const query = (q: string) => find(catalog, q, { kind: "component", limit: 1, locale: "ko" }).hits[0];
    for (const [ko, en, id, symbol] of questions) for (const q of [ko, ko.replaceAll(" ", ""), en]) {
      const hit = query(q);
      expect(hit, q).toMatchObject({ id, role: { export: symbol, when: expect.stringMatching(/[가-힣]/) } });
      expect(hit.write).toContain("{ " + symbol + " }");
    }
    expect(query("card").write).toContain("{ Card }");
    expect(query("CardGroup").write).toContain("{ CardGroup }");
    expect(query("table").write).toContain("{ Table }");
    expect(query("정렬")?.role).toBeUndefined();
    const values = find({ ...catalog, alias: "~/parts" }, "차트 값 목록", { kind: "component", limit: 1, locale: "ko" }).hits[0];
    expect(values.write).toBe('import { ChartValueList } from "~/parts/chart-values"');
    expect(values.also).toEqual(["ChartValues"]);
    expect(query("ChartValueList").write).toContain("/chart-values");
    expect(query("chart").also).not.toContain("ChartValueList");
    const api = withLocale("ko", () => itemApi({ ...context, alias: "~/parts" }, "chart"));
    expect(api.roles).toContainEqual({ ...values.role, from: "~/parts/chart-values" });
  }
  expect(itemInfo(context, "card", { brief: true })).not.toHaveProperty("roles");
  expect(withLocale("ko", () => itemInfo(context, "card", { spec: true })).roles?.[0].phrases).toContain("카드 비교");
});

it("publishes real choices and only common props of the single and multiple comboboxes", () => {
  const props = (name: string, symbol: string) => itemInfo(context, name, { spec: true }).registryProps[symbol];
  expect(props("table", "Table")).toContainEqual(expect.objectContaining({
    name: "overflowMode", type: "select", options: ["wrap", "nowrap", "truncate", "fade"],
  }));
  const table = props("table", "Table").map(p => p.name);
  expect(table).toContain("model");
  expect(table).toHaveLength(10);
  expect(table).not.toContain("rows");
  const fields = props("combobox", "Combobox").map(p => p.name);
  expect(fields).toEqual(expect.arrayContaining(["options", "placeholder", "disabled", "defaultOpen"]));
  expect(fields).not.toContain("value");
  expect(fields).not.toContain("multiple");
  expect(props("skeleton", "Skeleton")).toContainEqual(expect.objectContaining({
    name: "line", options: expect.arrayContaining(["numeric", "body-sm"]),
  }));
});

it("rejects unverifiable, duplicated or untranslated role metadata before emitting an index", () => {
  const hint = { export: "Card", en: ["card list"], ko: ["카드 목록"], when: { en: "Group related cards.", ko: "관련 카드를 묶는다." } };
  const check = (roles: typeof hint[]) => validateComponentRoles("card", ["Card"], roles);
  expect(() => check([{ ...hint, export: "DoesNotExist" }])).toThrow(/unknown export/);
  expect(() => check([{ ...hint, ko: [] }])).toThrow(/ko/);
  expect(() => check([{ ...hint, en: ["Card-list", "card list"] }])).toThrow(/duplicate/);
  expect(() => check([hint])).not.toThrow();
  expect(() => validateComponentRoles("card", ["Card"])).not.toThrow();
});
