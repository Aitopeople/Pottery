import { resolve } from "node:path";
import { expect, it } from "vitest";
import { readTokenSource } from "@ptry/core";
import { tokenDraft } from "./tokenDraft.js";

const source = readTokenSource(resolve(import.meta.dirname, "../../../design-system"));

it("checks the composited foreground and never approves an unknown backdrop", () => {
  const draft = tokenDraft(source, { "color.fg.default": { light: "#00000000", dark: "#ffffff00" } });
  expect(draft.set.contrast).toContainEqual(expect.objectContaining({ foreground: "color.fg.default", ratio: 1, pass: false }));
  const transparent = tokenDraft(source, { "color.surface.default": "#ffffff80" });
  expect(transparent.set.contrast).toContainEqual(expect.objectContaining({ background: "color.surface.default", pass: false }));
});

it.each([
  ["spacing.control-md", "0px"], ["spacing.control-sm", "40px"],
  ["spacing.touch", "10px"], ["layer.menu", "1.2"],
  ["font-weight.medium", "heavy"], ["font-weight.medium", "1001"],
  ["component.checkbox.size", "0px"], ["shadow.sm", "0 1px -4px #fff"],
  ["ease.out", "cubic-bezier(2, 1, 0, 1)"], ["motion.reveal-opacity", "1.5"],
  ["text.body-sm", "-1px"], ["missing.path", "12px"],
])("rejects %s = %s before persistence", (path, value) => {
  expect(() => tokenDraft(source, { [path]: value })).toThrow();
});

it("accepts zero padding, referenced dimensions and compact controls, and resets to saved values", () => {
  const edits = { "spacing.md": "0px", "component.button.radius": "{radius.sm}", "font-weight.medium": "550" };
  const draft = tokenDraft(source, edits, { density: "compact" });
  expect(draft.set.semantic.find(t => t.path === "component.button.radius")?.light).toBe("4px");
  expect(tokenDraft({ ...source, overrides: draft.overrides }, { "spacing.md": null }).overrides["spacing.md"]).toBeUndefined();
  expect(() => tokenDraft(source, {}, { space: { unit: 0 } })).toThrow();
});

it("edits a size that follows the window as a range or as one size", () => {
  const range = "clamp(2rem, 1rem + 4vw, 56px)";
  const draft = tokenDraft(source, { "text.display-xl": range, "spacing.section": "96px" });
  expect(draft.set.semantic.find(t => t.path === "text.display-xl")?.light).toBe(range);
  for (const bad of ["clamp(4rem, 4vw, 2rem)", "clamp(1rem, 2rem)", "clamp(1rem, calc(1px), 2rem)"]) {
    expect(() => tokenDraft(source, { "text.display-xl": bad })).toThrow("text.display-xl");
  }
  expect(() => tokenDraft(source, { "text.body-md": range })).toThrow("text.body-md");
});

it("edits the spacing of titles in em, tighter or wider", () => {
  const draft = tokenDraft(source, { "tracking.display": "-0.04em" });
  expect(draft.set.semantic.find(t => t.path === "tracking.display")?.light).toBe("-0.04em");
  for (const bad of ["-4px", "-0.9em", "tight"]) expect(() => tokenDraft(source, { "tracking.display": bad })).toThrow("tracking.display");
});

it("keeps legacy layers readable and prevents new editor overrides", () => {
  const overrides = { "layer.menu": "12" };
  expect(tokenDraft({ ...source, overrides }, { "spacing.touch": "44px" }).overrides).toMatchObject(overrides);
  expect(() => tokenDraft(source, overrides)).toThrow("layer.menu");
});

it("classifies the full system and offers only references accepted by the save route", () => {
  const { semantic } = tokenDraft(source, {}).set;
  expect(semantic.length).toBeGreaterThan(0);
  for (const token of semantic) {
    expect(token.editor, token.path).toBeDefined();
    const rule = token.editor!;
    expect(rule.reason, token.path).not.toBe("unsupported");
    if (rule.kind !== "reference") continue;
    expect(rule.targets, token.path).toContain(String(rule.original).slice(1, -1));
    expect(() => tokenDraft(source, { [token.path]: "26px" })).not.toThrow();
  }
});

it("separates spacing, controls, geometry and radius, preserving old links until reset", () => {
  const key = "component.button.padding-x-md";
  const overrides = { [key]: "{spacing.icon-md}" };
  const legacy = { ...source, overrides };
  const item = (edits: Record<string,string | null>) => tokenDraft(legacy, edits).set.semantic.find(t => t.path === key)!;
  expect(item({}).ref).toBe(overrides[key]);
  expect(item({ [key]: null }).ref).toBe("{spacing.md}");
  expect(item({ [key]: "{spacing.md}", "spacing.icon-md": "20px" }).light).toBe("16px");
  for (const target of ["spacing.icon-md", "spacing.touch", "spacing.control-md", "radius.md", "space.4", "layout.gutter"]) {
    expect(() => tokenDraft(source, { [key]: "{" + target + "}" })).toThrow(key);
  }
  expect(() => tokenDraft(source, { "spacing.md": "{spacing.icon-md}" })).toThrow();
  expect(() => tokenDraft(source, { "component.checkbox.size": "{spacing.md}" })).toThrow();
  expect(() => tokenDraft(source, { "spacing.md": { light: "16px", dark: "17px" } })).toThrow();
  expect(() => tokenDraft(source, { "component.table-cell.padding-y": "{component.table-cell.padding}" })).not.toThrow();
});

it("accepts a local reading measure in characters without changing spacing units", () => {
  expect(tokenDraft(source, { "layout.measure": "58ch" }).overrides["layout.measure"]).toBe("58ch");
  expect(() => tokenDraft(source, { "layout.measure": "0ch" })).toThrow("layout.measure");
  expect(() => tokenDraft(source, { "layout.inset": "2ch" })).toThrow("layout.inset");
});
