import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { ResolvedToken } from "../tokens/types.js";
import { loadCatalog, loadContext, specSummary, type CatalogComponent, type FindCatalog } from "./catalog.js";
import { find, findByValue, parseQuery, parseValue, tokenize } from "./search.js";
import { tokenWrite } from "./usage.js";

const systemDir = resolve(import.meta.dirname, "../../../../design-system");

it("resolves an authored behavior to a public import and a separate stable link", async () => {
  const real = loadCatalog((await loadContext(systemDir))!);
  for (const [query, capability, symbol] of [
    ["차트 범례", "chart.legend", "ChartLegend"], ["chart legend", "chart.legend", "ChartLegend"],
    ["검색어 지우기", "filter-bar.search", "SearchField"], ["clear search", "filter-bar.search", "SearchField"],
    ["직원 여러 명 선택", "combobox.selection", "Combobox"], ["상품 카드", "card.surface", "Card"],
    ["검색 결과 전체 선택", "combobox.bulk", "selectionScope"], ["표 정렬", "table.sorting", "Table"],
  ]) {
    const hit = find(real, query, { kind: "component" }).hits[0];
    expect(hit?.capability, query).toBe(capability);
    expect(hit.write).toContain("{ " + symbol + " }");
  }
  expect(find(real, "Table", { kind: "component" }).hits[0].capability).toBeUndefined();
});

function token(path: string, light: string, extra: Partial<ResolvedToken> = {}): ResolvedToken {
  const [namespace, ...rest] = path.split(".");
  if (rest[rest.length - 1] === "default") rest.pop();
  const name = rest.join("-");
  return {
    path,
    type: extra.type ?? "dimension",
    cssVar: `--${namespace}-${name}`,
    namespace,
    name,
    light,
    dark: light,
    extendable: false,
    overridden: false,
    ...extra,
  };
}

function component(name: string, description: string, extra: Partial<CatalogComponent> = {}): CatalogComponent {
  const title = name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase());
  return { name, title, description, exports: [title], maturity: "beta", installed: false, spec: { en: "", ko: "" }, ...extra };
}

const ko = (description: string) => ({ ko: { description } });

const catalog: FindCatalog = {
  alias: "@/components/ui",
  tokens: [
    token("color.surface.default", "#ffffff", { type: "color", dark: "#111111", description: "Default background", i18n: ko("기본 배경") }),
    token("color.fg.default", "#1a1a1a", { type: "color", description: "Body text", i18n: ko("본문 텍스트") }),
    token("color.primary.default", "#2f6fed", { type: "color", description: "Primary action background", i18n: ko("주요 액션 배경") }),
    token("color.primary.hover", "#245bd0", { type: "color", description: "Primary action hover background", i18n: ko("주요 액션 hover 배경") }),
    token("color.on-primary", "#ffffff", { type: "color", description: "Text on primary actions", i18n: ko("주요 액션 위 텍스트") }),
    token("color.overlay", "rgb(0 0 0 / 0.4)", { type: "color", description: "Backdrop behind modals" }),
    token("color.old-blue", "#0000ff", { type: "color", deprecated: true, replacement: "color.primary.default" }),
    token("spacing.sm", "12px"),
    token("spacing.md", "16px", { description: "Default spacing; cell and card padding", i18n: ko("기본 간격, 셀·카드 패딩") }),
    token("spacing.lg", "24px"),
    token("text.body-md", "16px", { description: "Default body text" }),
    token("container.md", "768px"),
    token("breakpoint.md", "768px"),
    token("transition-duration.fast", "150ms", { type: "duration" }),
    token("transition-duration.normal", "200ms", { type: "duration" }),
    token("ease.out", "cubic-bezier(0.23, 1, 0.32, 1)", { type: "cubicBezier" }),
    token("motion.scale-enter", "0.95", { type: "number" }),
    token("component.button.padding-x-md", "16px", { cssVar: "--button-padding-x-md", name: "button-padding-x-md" }),
  ],
  components: [
    component("button", "An action button in primary, secondary, ghost and danger variants", { i18n: ko("주요·보조·고스트·위험 액션 버튼"), installed: true }),
    component("date-picker", "A date input that opens a calendar when pressed", { i18n: ko("입력 칸을 누르면 달력이 열리는 날짜 선택"), exports: ["DatePicker"] }),
    component("calendar", "A calendar for picking a single date or a range", { i18n: ko("날짜 하나나 기간을 고르는 달력") }),
    component("dialog", "A dialog that pauses the current task", { exports: ["Dialog", "DialogTrigger", "DialogContent"], installed: true }),
    component("alert-dialog", "A dialog that asks for confirmation before an irreversible action", { exports: ["AlertDialog"] }),
  ],
};

const ids = (catalogResult: { hits: { id: string }[] }) => catalogResult.hits.map((h) => h.id);

describe("tokenize", () => {
  it("splits on punctuation, dashes and camelCase, and keeps Korean words", () => {
    expect(tokenize("DatePicker, date-picker/주요 버튼")).toEqual(["date", "picker", "date", "picker", "주요", "버튼"]);
  });

  it("adds singular forms, particle-free stems and glossary words", () => {
    const [buttons, background] = parseQuery("buttons 배경을");
    expect(buttons.variants.map((v) => v.word)).toEqual(["button"]);
    expect(background.variants.map((v) => v.word)).toEqual(["배경을", "배경", "background", "surface"]);
  });
});

describe("tokenWrite", () => {
  const byPath = (path: string) => catalog.tokens.find((t) => t.path === path)!;

  it("writes Tailwind utilities for namespaces Tailwind looks up by name", () => {
    expect(tokenWrite(byPath("color.primary.default"))).toEqual({ write: "bg-primary", also: ["text-primary", "border-primary"] });
    expect(tokenWrite(byPath("transition-duration.fast")).write).toBe("duration-fast");
    expect(tokenWrite(byPath("ease.out")).write).toBe("ease-out");
  });

  it("writes the variable form where Tailwind has no namespace or prefers another one", () => {
    expect(tokenWrite(byPath("motion.scale-enter")).write).toBe("(--motion-scale-enter)");
    expect(tokenWrite(byPath("container.md")).write).toBe("max-w-(--container-md)");
  });

  it("puts the form a query word names first, unless the token's name fixes its role", () => {
    expect(tokenWrite(byPath("color.primary.default"), ["text"]).write).toBe("text-primary");
    expect(tokenWrite(byPath("color.fg.default")).write).toBe("text-fg");
    expect(tokenWrite(byPath("color.on-primary"), ["background"]).write).toBe("text-on-primary");
  });
});

describe("find", () => {
  it("uses an action and its row or column together without inventing an export match", () => {
    const role = {
      export: "RecordsDetail", en: ["expandable rows", "sortable columns", "searchable options", "scrollable list"], ko: ["표 상세 행", "열 정렬", "한 영역 접기"],
      when: { en: "Inspect records.", ko: "내역을 확인한다." },
    };
    const records = component("records", "Orders", { exports: ["Records", "RecordsDetail"], roles: [role] });
    const sample = { ...catalog, components: [records] };
    const suggest = (query: string) => find(sample, query, { kind: "component" }).hits[0];
    for (const q of ["expand a row below", "sort these columns", "search these options", "scroll the list", "행을 열어 상세 보기", "열을 정렬하고 싶어요"]) {
      const hit = suggest(q);
      expect(hit?.id, q).toBe("records");
      expect(hit.role).toBeUndefined();
      expect(hit.write).toContain("{ Records }");
    }
    for (const q of ["행을 행", "표 행", "여행 상세 보기", "행 정렬", "한 영역", "expand expandable", "expand columns"]) {
      expect(suggest(q), q).toBeUndefined();
    }
    expect(suggest("expandable rows").role?.export).toBe("RecordsDetail");
    expect(suggest("표 상세 행").role?.export).toBe("RecordsDetail");
    role.ko[0] = "목록 상세 보기";
    expect(suggest("행을 상세")).toBeUndefined();
  });

  it("uses several words from the same role for ranking and only a whole phrase for an import", () => {
    const role = { export: "ToolbarGroup", en: ["group tools"], ko: ["도구 묶음"], when: { en: "Group tools.", ko: "관련 도구를 묶는다." } };
    const bar = component("toolbar", "Commands", { exports: ["Toolbar", "ToolbarGroup"], roles: [role] });
    const sample = { ...catalog, components: [component("group", "General group"), bar] };
    const top = (q: string) => find(sample, q, { kind: "component", locale: "ko", limit: 1 }).hits[0];
    expect(top("group").id).toBe("group");
    expect(top("group tools").role?.export).toBe("ToolbarGroup");
    expect(top("도구를 묶음으로").role?.export).toBe("ToolbarGroup");
    const suggested = top("please group these tools");
    expect(suggested.id).toBe("toolbar");
    expect(suggested.role).toBeUndefined();
    expect(suggested.write).toContain("{ Toolbar }");
    expect(top("group group").id).toBe("group");
    role.en[0] = "group";
    expect(top("group tools").role).toBeUndefined();
    expect(top("group").id).toBe("group");
    expect(top("group").role).toBeUndefined();
    role.en[0] = "unique phrase";
    expect(top("unique phrase").role?.export).toBe("ToolbarGroup");
    bar.exports.pop();
    expect(top("unique phrase")?.role).toBeUndefined();
  });

  it("refreshes an edited description, locale or export in the same catalog", () => {
    const item = structuredClone(catalog.components[0]);
    const sample = { ...catalog, components: [item] };
    const search = (q: string) => find(sample, q, { kind: "component", limit: 1, locale: "ko" }).hits[0];
    expect(search("도자기검사어")).toBeUndefined();
    item.spec.ko = "도자기검사어";
    expect(search("도자기검사어").id).toBe(item.name);
    item.spec.ko = "";
    expect(search("도자기검사어")).toBeUndefined();
    item.exports[0] = "OnlyFreshSymbol";
    expect(search("OnlyFreshSymbol").write).toContain("OnlyFreshSymbol");
    item.exports[0] = "DifferentName";
    expect(search("OnlyFreshSymbol")).toBeUndefined();
    expect(() => search("constructor")).not.toThrow();
  });

  it("ranks the token whose whole name the query covers above longer names", () => {
    const result = find(catalog, "primary background", { kind: "token" });
    expect(ids(result).slice(0, 2)).toEqual(["color.primary.default", "color.primary.hover"]);
    expect(result.hits[0].write).toBe("bg-primary");
    expect(result.ambiguous).toBe(false);
  });

  it("finds a token by the class, variable or path written in full", () => {
    for (const q of ["bg-primary", "--color-primary", "var(--color-primary)", "color.primary.default"]) {
      expect(find(catalog, q).hits[0].id).toBe("color.primary.default");
    }
  });

  it("says when the top two are too close to pick, and lists them", () => {
    const result = find(catalog, "dialog confirmation");
    expect(result.ambiguous).toBe(true);
    expect(result.alternatives).toEqual(expect.arrayContaining(["dialog", "alert-dialog"]));
    // The full ranking decides, so a limit of 1 still reports it.
    expect(find(catalog, "dialog confirmation", { limit: 1 }).ambiguous).toBe(true);
  });

  it("is not ambiguous when one hit clearly wins", () => {
    const result = find(catalog, "date picker");
    expect(result.hits[0].id).toBe("date-picker");
    expect(result.ambiguous).toBe(false);
    expect(result.alternatives).toEqual([]);
  });

  it("answers Korean queries through descriptions and the glossary", () => {
    expect(find(catalog, "날짜 선택").hits[0].id).toBe("date-picker");
    expect(find(catalog, "주요 배경", { kind: "token" }).hits[0].id).toBe("color.primary.default");
    expect(find(catalog, "버튼을").hits[0].id).toBe("button");
    expect(find(catalog, "날짜선택").hits[0].id).toBe("date-picker");
  });

  it("gives an import line for components and says whether they are installed", () => {
    const [hit] = find(catalog, "dialog", { kind: "component" }).hits;
    expect(hit).toMatchObject({ kind: "component", id: "dialog", write: 'import { Dialog } from "@/components/ui/dialog"', installed: true, maturity: "beta" });
    expect(hit.also).toEqual(["DialogTrigger", "DialogContent"]);
    expect(find(catalog, "calendar").hits[0].installed).toBe(false);
  });

  it("describes hits in the requested language", () => {
    expect(find(catalog, "date picker", { locale: "ko" }).hits[0].description).toBe("입력 칸을 누르면 달력이 열리는 날짜 선택");
    expect(find(catalog, "date picker", { locale: "en" }).hits[0].description).toBe("A date input that opens a calendar when pressed");
  });

  it("filters by kind and limits the hits", () => {
    expect(find(catalog, "primary", { kind: "component" }).hits.every((h) => h.kind === "component")).toBe(true);
    expect(find(catalog, "color", { limit: 2 }).hits).toHaveLength(2);
  });

  it("ranks deprecated tokens down and names their replacement", () => {
    const hit = find(catalog, "old blue").hits.find((h) => h.id === "color.old-blue")!;
    expect(hit).toMatchObject({ deprecated: true, replacement: "color.primary.default" });
  });

  it("returns nothing for words nothing contains", () => {
    expect(find(catalog, "zebra").hits).toEqual([]);
  });

  it("ignores one incidental description or spec match in a longer request", () => {
    const sample = { ...catalog, components: [
      component("period", "Bucket of time"),
      component("marker", "An annotation"),
      component("history", "Recorded interval", { spec: { en: "Detailed chronology", ko: "" } }),
    ] };
    const search = (q: string) => find(sample, q, { kind: "component" }).hits;
    expect(search("lunar interval of planets")).toEqual([]);
    expect(search("lunar chronology of planets")).toEqual([]);
    expect(search("rotation interval of Mars")).toEqual([]);
    expect(search("mark")[0].id).toBe("marker");
    expect(search("interval")).toHaveLength(1);
    expect(search("monthly interval")[0].id).toBe("history");
    expect(search("lunar recorded interval")[0].id).toBe("history");
    expect(search("annual period report")[0].id).toBe("period");
    expect(search("period")[0].id).toBe("period");
  });

  it("uses only valid role phrases and keeps an exact alias ahead of related suggestions", () => {
    const first = { export: "Chip", en: ["show notification"], ko: ["알림 표시"], when: { en: "Short.", ko: "짧게." } };
    const second = { ...first, export: "Banner", en: ["persistent notice"], ko: ["지속 알림"] };
    const sample = { ...catalog, components: [
      component("chip", "", { roles: [first] }),
      component("banner", "", { roles: [second] }),
    ] };
    const search = (query: string) => find(sample, query, { kind: "component", limit: 1 });
    expect(search("show notification")).toMatchObject({ ambiguous: false, hits: [{ id: "chip", role: { export: "Chip" } }] });
    expect(search("display notification").alternatives).toEqual(expect.arrayContaining(["chip", "banner"]));
    second.export = "Missing";
    expect(search("display notification").ambiguous).toBe(false);
    second.export = "Banner";
    second.en = ["single item", "choose value"];
    second.ko = ["단일 항목", "값 선택"];
    expect(search("display notification").ambiguous).toBe(false);
    expect(search("pick one item").hits).toEqual([]);
  });

  it("keeps real choices visible at limit one and respects concrete interaction cues", async () => {
    const real = loadCatalog((await loadContext(systemDir))!);
    const lookup = (query: string) => find(real, query, { kind: "component", limit: 1 });
    for (const [q, choices] of [
      ["pick one option in the list", ["select", "radio-group"]],
      ["항목 중 하나를 고르기", ["select", "radio-group"]],
      ["display a notification for the user", ["alert", "toast"]],
      ["날짜를 고르려면", ["date-picker", "calendar"]],
      ["pick a date for a trip", ["date-picker", "calendar"]],
    ] as const) {
      const result = lookup(q);
      expect(result.ambiguous, q).toBe(true);
      expect(result.alternatives.sort(), q).toEqual([...choices].sort());
      expect(result.hits).toHaveLength(1);
      expect(result.hits[0].role).toBeUndefined();
    }
    for (const [q, id] of Object.entries({
      "choose one value from a dropdown": "select",
      "choose one visible option": "radio-group",
      "choose one option via radio buttons": "radio-group",
      "pick one value from a native select": "native-select",
      "pick one file from the list": "file-upload",
      "목록에서 검색해서 하나 고르기": "combobox",
      "reorder items in a list": "drag-drop",
      "목록에서 항목 순서 변경": "drag-drop",
      "pick a range of dates": "date-range-picker",
      "팝업으로 날짜 고르기": "date-picker",
      "달력에서 날짜 선택": "calendar",
      "persistent notification": "alert",
      "지속적인 알림 보여주기": "alert",
      "show a temporary notification": "toast",
      "본문에 알림 표시": "alert",
      "잠깐 알림": "toast",
    })) {
      const result = lookup(q);
      expect(result.hits[0]?.id, q).toBe(id);
      expect(result.ambiguous, q).toBe(false);
    }
    expect(lookup("orbital period of Mars").hits).toEqual([]);
  });
});

describe("findByValue", () => {
  it("parses lengths, colors, durations, easings and numbers", () => {
    expect(parseValue("16px")).toEqual({ kind: "length", number: 16 });
    expect(parseValue("1rem")).toEqual({ kind: "length", number: 16 });
    expect(parseValue("0.15s")).toEqual({ kind: "duration", number: 150 });
    expect(parseValue("#2f6fed")?.kind).toBe("color");
    expect(parseValue("cubic-bezier(0.23,1,0.32,1)")?.kind).toBe("easing");
    expect(parseValue("0.95")).toEqual({ kind: "number", number: 0.95 });
    expect(parseValue("wide")).toBeUndefined();
  });

  it("lists exact matches first, then the nearest within the tolerance with the distance", () => {
    const result = findByValue(catalog, "1rem");
    expect(result.hits.filter((h) => h.match === "exact").map((h) => h.id)).toEqual(["spacing.md", "text.body-md"]);
    const nearest = result.hits.filter((h) => h.match === "nearest");
    expect(nearest.map((h) => [h.id, h.distance])).toEqual([["spacing.sm", "-4px"]]);
    expect(nearest[0].score).toBeLessThan(1);
  });

  it("leaves component tokens out: product code applies semantic tokens", () => {
    expect(ids(findByValue(catalog, "16px"))).not.toContain("component.button.padding-x-md");
  });

  it("is ambiguous when tokens share the value, and query words can settle it", () => {
    const plain = findByValue(catalog, "16px");
    expect(plain.ambiguous).toBe(true);
    expect(plain.alternatives).toEqual(["spacing.md", "text.body-md"]);
    const padding = find(catalog, "padding", { value: "16px" });
    expect(padding.hits[0].id).toBe("spacing.md");
    expect(padding.ambiguous).toBe(false);
    const korean = find(catalog, "패딩", { value: "16px" });
    expect(korean.hits[0].id).toBe("spacing.md");
  });

  it("matches colors however they are written, in either mode", () => {
    expect(findByValue(catalog, "rgb(47 111 237)").hits[0]).toMatchObject({ id: "color.primary.default", match: "exact" });
    expect(findByValue(catalog, "#111").hits[0]).toMatchObject({ id: "color.surface.default", match: "exact", mode: "dark" });
    expect(findByValue(catalog, "rgb(0 0 0 / 40%)").hits[0]).toMatchObject({ id: "color.overlay", match: "exact" });
  });

  it("offers the nearest color with its OKLab distance, and nothing far away", () => {
    const [hit] = findByValue(catalog, "#3373f0").hits;
    expect(hit).toMatchObject({ id: "color.primary.default", match: "nearest" });
    expect(hit.distance).toMatch(/^ΔE 0\.0\d\d$/);
    expect(findByValue(catalog, "#00ff00").hits).toEqual([]);
  });

  it("compares durations in ms and easings by their numbers", () => {
    expect(findByValue(catalog, "0.15s").hits[0]).toMatchObject({ id: "transition-duration.fast", match: "exact" });
    expect(findByValue(catalog, "160ms").hits.map((h) => [h.id, h.distance])).toEqual([
      ["transition-duration.fast", "-10ms"],
      ["transition-duration.normal", "+40ms"],
    ]);
    expect(findByValue(catalog, "cubic-bezier(0.23, 1, 0.32, 1)").hits[0]).toMatchObject({ id: "ease.out", match: "exact" });
    expect(findByValue(catalog, "0.95").hits[0]).toMatchObject({ id: "motion.scale-enter", match: "exact" });
  });

  it("is ambiguous when the value sits halfway between two steps", () => {
    const result = findByValue(catalog, "20px");
    expect(result.hits.every((h) => h.match === "nearest")).toBe(true);
    expect(result.ambiguous).toBe(true);
    expect(result.alternatives).toEqual(expect.arrayContaining(["spacing.md", "spacing.lg"]));
  });
});

describe("specSummary", () => {
  it("keeps headings and the first paragraph or list item under each, without code", () => {
    const md = ["# Button", "", "Starts an action.", "Second line.", "", "More detail.", "", "## Usage", "", "- Use for actions → `Primary`", "- Not for links", "", "```pottery-rules", "{}", "```"].join("\n");
    expect(specSummary(md)).toBe(["Button", "Starts an action.", "Second line.", "Usage", "Use for actions"].join("\n"));
  });
});

describe("the default design system", () => {
  it("imports a lib export from its own file under @/lib, picking the export the query asks for", () => {
    const modules = { "@/lib/utils": ["cn"], "@/lib/format": ["formatLocale", "formatMoney", "josa"] };
    const lib: FindCatalog = { ...catalog, components: [component("utils", "Class merging and Korean and English formatting", { exports: ["cn", "formatLocale", "formatMoney", "josa"], modules })] };
    // The component alias is where component files go; a lib file installs to src/lib.
    expect(find(lib, "utils").hits[0]).toMatchObject({ write: 'import { cn } from "@/lib/utils"', modules });
    expect(find(lib, "utils").hits[0].also).toBeUndefined();
    // Two words of formatMoney beat one of formatLocale, which is declared first.
    expect(find(lib, "money format").hits[0]).toMatchObject({ write: 'import { formatMoney } from "@/lib/format"', also: ["formatLocale", "josa"] });
    expect(find(lib, "josa").hits[0].write).toBe('import { josa } from "@/lib/format"');
    // A word no export has: the first export, from the file that holds it.
    expect(find(lib, "korean").hits[0].write).toBe('import { cn } from "@/lib/utils"');
  });

  it("answers the lookups a design-engineering agent makes", async () => {
    const context = (await loadContext(systemDir))!;
    expect(context.inSystem).toBe(true);
    const real = loadCatalog(context);
    expect(find(real, "date picker").hits[0].id).toBe("date-picker");
    expect(find(real, "날짜 선택").hits[0].id).toBe("date-picker");
    for (const [term, id] of Object.entries({
      "시각 입력": "time-field", 시간입력: "time-field", "비밀번호 입력": "password-field",
      "검색 조건": "filter-bar", "요약 지표": "stat", "개인정보 가리기": "masked-value",
      "표 셀 간격": "component.table-cell.padding", "페이지 너비": "page-shell", "기간 선택": "date-range-picker",
    })) expect(find(real, term).hits[0]?.id, term).toBe(id);
    expect(find(real, "dialog", { kind: "component" }).hits[0].id).toBe("dialog");
    // A token and a component both fit; find says so instead of picking one.
    const primary = find(real, "primary button background");
    expect(ids(primary).slice(0, 2).sort()).toEqual(["button", "color.primary.default"]);
    expect(primary.ambiguous).toBe(true);
    expect(find(real, "primary background", { kind: "token" }).hits[0]).toMatchObject({ id: "color.primary.default", write: "bg-primary" });
    expect(findByValue(real, "16px").hits[0]).toMatchObject({ id: "spacing.md", write: "p-md", match: "exact" });
  });

  it("sends the shipped lib items to src/lib, not to the component alias", async () => {
    // From the sources, so the answer does not depend on when the registry was last built.
    const context = { ...(await loadContext(systemDir))!, registryDir: resolve(systemDir, "registry-not-built") };
    const real = loadCatalog(context);
    const write = (query: string) => find(real, query, { kind: "component" }).hits[0].write;
    // utils ships four lib files; none of them is under the component alias.
    expect(write("utils")).toBe('import { cn } from "@/lib/utils"');
    expect(write("format money")).toBe('import { formatMoney } from "@/lib/format"');
    expect(write("table query")).toBe('import { useTableQuery } from "@/lib/table-query"');
    expect(write("define effect")).toBe('import { defineEffect } from "@/lib/effects"');
  });
});

describe("GLSL chunks", () => {
  const chunk = (name: string, description: string, signature: string) => ({ name, description, signatures: [signature] });
  const chunks = [
    chunk("noise.simplex2", "2D simplex noise: smoother than value noise", "float noise_simplex2(vec2 p)"),
    chunk("sdf.box", "Exact signed distance to an axis-aligned rectangle", "float sdf_box(vec2 p, vec2 size)"),
    chunk("color.ramp", "A color ramp of up to 8 stops", "vec4 color_ramp(vec4 stops[8], int n, float t)"),
  ];

  it("gives the id for uses and the prototype to call", () => {
    expect(find({ ...catalog, chunks }, "simplex noise")).toMatchObject({
      ambiguous: false,
      hits: [{ kind: "chunk", id: "noise.simplex2", write: 'uses: ["noise.simplex2"]', also: ["float noise_simplex2(vec2 p)"] }],
    });
    expect(find({ ...catalog, chunks }, "noise_simplex2").hits[0].id).toBe("noise.simplex2");
    expect(ids(find({ ...catalog, chunks }, "box", { kind: "chunk" }))).toEqual(["sdf.box"]);
  });

  it("stays under every part of the interface that answers the query, and out of longer requests", () => {
    const boxes = { ...catalog, chunks, components: [component("panel", "A box around content"), component("checkbox", "A box to tick")] };
    const hits = find(boxes, "box").hits;
    expect(hits.map((h) => h.id).at(-1)).toBe("sdf.box");
    expect(hits).toHaveLength(3);
    expect(find(boxes, "box for an address").hits.some((h) => h.kind === "chunk")).toBe(false);
    // Nothing that answered before moves, and nothing new makes a pick ambiguous.
    for (const q of ["primary background", "button", "date picker", "색", "달력"]) {
      const before = find(catalog, q);
      const after = find({ ...catalog, chunks }, q);
      expect(after.hits.filter((h) => h.kind !== "chunk"), q).toEqual(before.hits.slice(0, after.hits.filter((h) => h.kind !== "chunk").length));
      expect(after.ambiguous, q).toBe(before.ambiguous);
    }
  });

  it("reads them from the reference the design system ships, in both languages", async () => {
    const real = loadCatalog((await loadContext(systemDir))!);
    expect(real.chunks!.length).toBeGreaterThan(30);
    for (const c of real.chunks!) {
      expect(c.description, c.name).not.toBe("");
      expect(c.i18n?.ko?.description, c.name).toMatch(/[가-힣]/);
      expect(c.signatures.length, c.name).toBeGreaterThan(0);
    }
    for (const q of ["simplex noise", "심플렉스 노이즈"]) expect(find(real, q).hits[0], q).toMatchObject({ kind: "chunk", id: "noise.simplex2" });
    expect(find(real, "voronoi").hits[0].id).toBe("noise.voronoi");
    for (const q of ["button", "box", "circle", "rounded box", "color", "vignette", "grain", "card", "progress ring", "text color", "avatar", "trail", "image fit"]) {
      expect(find(real, q).hits[0]?.kind, q).not.toBe("chunk");
    }
  });
});
