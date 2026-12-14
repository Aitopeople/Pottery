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

it("accepts an integer popup layer and a touch control size", () => {
  const edits = { "layer.menu": "12", "spacing.touch": "44px" };
  expect(tokenDraft(source, edits).overrides).toMatchObject(edits);
});
