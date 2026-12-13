// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { api, ApiError, type CatalogItem, type DashboardState, type PreviewResult, type ResolvedToken } from "./api.ts";
import { catalogFor, matchesToken, tokenGroups } from "./catalog.ts";
import { useTokenEditor } from "./screens/TokenEditor.tsx";

const token = (path: string) => ({ path, namespace: path.split(".")[0] }) as ResolvedToken;

it("finds a token by localized purpose, CSS variable, reference and saved or preview value", () => {
  const saved = { ...token("component.table-cell.padding"), description: "셀 패딩", cssVar: "--table-cell-padding", light: "16px", ref: "{spacing.md}" };
  const preview = { ...saved, light: "12px", ref: "{spacing.sm}" };
  for (const query of ["셀 패딩", " Table-CELL ", "--table-cell", "16px", "12px", "spacing.md", "spacing.sm"]) {
    expect(matchesToken(saved, preview, query)).toBe(true);
  }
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
