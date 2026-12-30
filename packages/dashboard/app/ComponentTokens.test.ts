// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { api, ApiError, type CatalogItem, type DashboardState, type PreviewResult, type StoryEntry, type ResolvedToken } from "./api.ts";
import { catalogPreviews, groupStories, matchingRoles, previewOwner, catalogFor, impactStories, matchesToken, relatedFiles, tokenGroups, tokenUsage } from "./catalog.ts";

it("links specific commands without using example titles or evidence as a search index", () => {
  const items = [{ name: "chart", title: "Chart", contract: {
    capabilities: [{ id: "chart.legend", exports: ["ChartLegend"], summary: "Series labels", search: ["차트 범례", "chart legend"] }],
    examples: [{ summary: "restricted layout" }],
  }}] as unknown as CatalogItem[];
  for (const query of ["차트범례", "chart legend", "ChartLegend", "chart.legend"]) {
    expect(matchingRoles(items, query)[0].capability).toBe("chart.legend");
  }
  expect(matchingRoles(items, "restricted layout")).toEqual([]);
});

it("groups by installed owner and keeps unrelated files with the same title separate", () => {
  const catalog = [{ name: "card", title: "Card", previews: ["owned"] }] as CatalogItem[];
  const stories = [{ title: "Data Display/Card", file: "owned" }, { title: "Custom/Renamed", file: "owned" },
    { title: "Data display/Card", file: "local" }] as StoryEntry[];
  const groups = groupStories(stories, catalog);
  expect([...groups.keys()]).toEqual(["Data Display"]);
  expect(groups.get("Data Display")?.map(g => g.stories.length)).toEqual([2, 1]);
});
import { useTokenEditor } from "./screens/TokenEditor.tsx";

const token = (path: string) => ({ path, namespace: path.split(".")[0] }) as ResolvedToken;

it("keeps bilingual purpose suggestions separate from evidence and supports older catalogs", () => {
  const role = { export: "Wrap", ko: ["링크 줄바꿈"], en: ["wrap links"], when: { ko: "링크를 묶습니다.", en: "Group links." } };
  const items = [{ name: "old" }, { name: "wrap", title: "Wrap", roles: [role] }] as CatalogItem[];
  for (const q of ["링크줄바꿈", "링크 줄바꿈", "WRAP-links", "links wrap"]) {
    expect(matchingRoles(items, q).map(r => r.role)).toEqual([role]);
  }
  expect(matchingRoles(items, "   ")).toEqual([]);
  expect(matchingRoles(items, "unknown")).toEqual([]);
});

it("picks Default or the first installed component story, never a page with a matching name", () => {
  const items = [{ name: "table", title: "Table" }, { name: "data-table", title: "Data Table" }] as CatalogItem[];
  const stories = ["Table/Long", "Table/Default", "Data table/Sortable"].map(id => {
    const [title, name] = id.split("/");
    return { id, title: "Tables/" + title, name, file: "ui.tsx" };
  });
  const reps = impactStories(items, [...stories, { ...stories[1], id: "page:table" }]);
  expect(reps.get("table")).toBe(stories[1]);
  expect(reps.get("data-table")).toBe(stories[2]);
});

it("lists project files by direct token reference and component import without duplicates", () => {
  const refs = [
    { file: "a.tsx", tokens: ["spacing.sm"], components: ["stat"] },
    { file: "b.tsx", tokens: [], components: ["stat"] },
    { file: "c.css", tokens: ["spacing.sm"], components: [] },
    { file: "d.tsx", tokens: ["spacing.md"], components: ["button"] },
  ];
  expect(relatedFiles(refs, "spacing.sm", [{ name: "stat" } as CatalogItem])).toEqual(["a.tsx", "b.tsx", "c.css"]);
});

it("finds a token by localized purpose, CSS variable, reference and saved or preview value", () => {
  const saved = { ...token("component.table-cell.padding"), description: "셀 패딩", cssVar: "--table-cell-padding", light: "16px", ref: "{spacing.md}" };
  const preview = { ...saved, light: "12px", ref: "{spacing.sm}" };
  for (const query of ["셀 패딩", " Table-CELL ", "--table-cell", "16px", "12px", "spacing.md", "spacing.sm"]) {
    expect(matchesToken(saved, preview, query)).toBe(true);
  }
  expect(matchesToken(saved, { ...preview, ref: { light: "8px", dark: "{spacing.lg}" } }, "SPACING.LG")).toBe(true);
  expect(matchesToken(saved, preview, "radius")).toBe(false);
});
it("finds the tokens for a sentence-case story without guessing between ambiguous titles", () => {
  const dialog = { title: "Import Dialog" } as CatalogItem;
  const other = { title: "Import dialog" } as CatalogItem;
  expect(catalogFor([dialog], "Overlay/Import dialog")).toBe(dialog);
  expect(catalogFor([dialog, other], "Overlay/Import dialog")).toBe(other);
  expect(catalogFor([dialog, other], "Overlay/IMPORT DIALOG")).toBeUndefined();
});

it("groups token references without duplicates, preserving missing entries for inspection", () => {
  const tokens = ["spacing.md", "color.primary.fg", "color.primary.default", "color.primaryAlt", "component.table-cell.padding"].map(token);
  const { slots, groups, missing } = tokenGroups(
    ["color.primary", "spacing.*", "component.table-cell.padding", "color.primary.fg", "unknown"], tokens,
  );
  expect(slots).toEqual([tokens[4]]);
  expect(groups.get("color")).toEqual(tokens.slice(1, 3));
  expect(groups.get("spacing")).toEqual([tokens[0]]);
  expect(missing).toEqual(["unknown"]);
});

const host = document.createElement("div");
let root: ReturnType<typeof createRoot> | undefined;
afterEach(() => {
  act(() => root?.unmount());
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mount() {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  const onApplied = vi.fn();
  const onConflict = vi.fn();
  const onDraft = vi.fn();
  let editor!: ReturnType<typeof useTokenEditor>;
  function Harness({ state }: { state: DashboardState }) {
    editor = useTokenEditor({ state, onApplied, onConflict, onDraft });
    return null;
  }
  root = createRoot(host);
  const reload = (overridesHash: string) => {
    const state = { tokens: { semantic: [] }, overridesHash } as unknown as DashboardState;
    act(() => root!.render(createElement(Harness, { state })));
  };
  reload("saved");
  return {
    get editor() { return editor; },
    reload, onConflict, onApplied, onDraft,
    edit: (value: string) => act(() => editor.setEdit("component.table-cell.padding", value)),
    tick: () => act(async () => { await vi.advanceTimersByTimeAsync(110); }),
  };
}

const result = (css: string) => ({ css, contrast: [], tokens: [], diffs: [], generated: [] }) as PreviewResult;

it("saves only the latest validated preview and drops replies after discard", async () => {
  let resolve!: (p: PreviewResult) => void;
  const preview = vi.spyOn(api, "previewTokens").mockImplementation(() => new Promise((done) => { resolve = done; }));
  const save = vi.spyOn(api, "applyTokens").mockResolvedValue({ files: ["tokens/overrides.json"] });
  const ui = mount();
  ui.edit("{spacing.sm}");
  await ui.tick();
  ui.edit("{spacing.xs}");
  await act(async () => resolve(result("sm")));
  expect(ui.editor.current).toBe(false);
  await act(async () => ui.editor.apply());
  expect(save).not.toHaveBeenCalled();
  await ui.tick();
  await act(async () => resolve(result("xs")));
  expect(ui.editor.previewCss).toBe("xs");
  await act(async () => ui.editor.apply());
  expect(save).toHaveBeenCalledWith({ "component.table-cell.padding": "{spacing.xs}" }, {}, "saved");
  expect(ui.onApplied).toHaveBeenCalledOnce();
  ui.edit("{spacing.md}");
  await ui.tick();
  act(() => ui.editor.reset());
  expect(preview.mock.calls.at(-1)?.[2]?.aborted).toBe(true);
  await act(async () => resolve(result("late")));
  expect(ui.editor.previewCss).toBeUndefined();
  expect(ui.editor.changeCount).toBe(0);
});

it("preserves the draft and conflict warning when the file is refreshed before retry", async () => {
  vi.spyOn(api, "previewTokens").mockResolvedValue(result("sm"));
  const save = vi.spyOn(api, "applyTokens")
    .mockRejectedValueOnce(new ApiError("changed", { conflict: true }))
    .mockResolvedValueOnce({ files: ["tokens/overrides.json"] });
  const ui = mount();
  ui.edit("{spacing.sm}");
  await ui.tick();
  await act(async () => ui.editor.apply());
  expect(ui.onConflict).toHaveBeenCalledOnce();
  ui.reload("external");
  expect(ui.editor.current).toBe(false);
  await ui.tick();
  expect(ui.editor.error).toBe("changed");
  expect(ui.editor.previewCss).toBe("sm");
  await act(async () => ui.editor.apply());
  expect(save).toHaveBeenLastCalledWith({ "component.table-cell.padding": "{spacing.sm}" }, {}, "external");
  expect(ui.editor.error).toBeUndefined();
});

it("guards navigation only while a token draft is unsaved", async () => {
  vi.spyOn(api, "previewTokens").mockResolvedValue(result("sm"));
  const ui = mount();
  const mayLeave = () => window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
  expect(mayLeave()).toBe(true);
  ui.edit("{spacing.sm}");
  await ui.tick();
  expect(ui.onDraft).toHaveBeenLastCalledWith("dirty");
  expect(mayLeave()).toBe(false);
  act(() => ui.editor.discard());
  expect(ui.onDraft).toHaveBeenLastCalledWith("clean");
  expect(mayLeave()).toBe(true);
});

it("counts direct and indirect use once, following draft references without crossing modes", () => {
  const table = { tokens: ["component.table-cell.padding"] } as CatalogItem;
  const button = { tokens: ["spacing.md", "component.button.gap"] } as CatalogItem;
  const tokens = [token("spacing.md"), token("spacing.sm"),
    { ...token("component.table-cell.padding"), ref: { light: "{spacing.sm}", dark: "1px" } },
    { ...token("spacing.sm"), ref: { light: "8px", dark: "{spacing.md}" } },
    { ...token("component.button.gap"), ref: "{spacing.md}" }];
  const usage = () => tokenUsage([table, button], tokens)("spacing.md");
  expect(usage().all).toEqual([button]);
  tokens[2].ref = "{spacing.sm}";
  expect(usage().direct).toEqual([button]);
  expect(usage().indirect).toEqual([table]);
  expect(usage().all).toHaveLength(2);
});

it("looks up installed previews by path and keeps execution records off a local namesake", () => {
  const source = { name: "card", title: "Card", previews: ["ui/card.stories.tsx"], contract: { version: 1 }, keyboard: {} } as CatalogItem;
  const story = { file: "ui/card.stories.tsx", title: "Editorial", name: "Default", id: "ui/card.stories.tsx::Default" };
  expect(previewOwner([source], story)).toBe(source);
  const custom = { ...story, file: "local/card.stories.tsx", title: "Card", id: "local" };
  expect(catalogPreviews([source], [custom]).has("card")).toBe(false);
  expect(catalogPreviews([source], [custom, story]).get("card")).toBe(story.id);
  const local = previewOwner([source], { ...story, file: "local/card.stories.tsx", title: "Card" });
  expect(local?.contract).toBeUndefined();
  expect(local?.keyboard).toBeUndefined();
});
