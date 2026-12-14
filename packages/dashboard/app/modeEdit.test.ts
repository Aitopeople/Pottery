import { resolve } from "node:path";
import { expect, it } from "vitest";
import { readTokenSource } from "@ptry/core";
import { tokenDraft } from "../server/tokenDraft.js";
import { modeFields } from "./modeEdit.ts";
import { colorEditsCss } from "./instantCss.ts";

const source = readTokenSource(resolve(import.meta.dirname, "../../../design-system"));
const path = "color.primary.default";
const read = (draft: ReturnType<typeof tokenDraft>) => draft.set.semantic.find(t => t.path === path)!;
const token = read(tokenDraft(source, {}));

it.each(["light", "dark"] as const)("only pins %s and keeps the other palette live across save and seed changes", mode => {
  const other = mode === "light" ? "dark" : "light";
  const edit = modeFields(token, token, undefined).change(mode, "#2c68da")!;
  const saved = tokenDraft(source, { [path]: edit });
  const patch = { color: { primary: "#ab5413" } };
  const current = read(tokenDraft({ ...source, overrides: saved.overrides }, {}, patch));
  const fields = modeFields(token, current, edit);
  expect(current[other]).not.toBe(token[other]);
  expect(fields.display(other)).toBe(read(tokenDraft(source, {}, patch))[other]);
  expect(fields.display(mode)).toBe("#2c68da");
  expect(colorEditsCss({ [path]: edit }, [current])).toContain(current[other]);
  expect(fields.change(mode, null)).toBeUndefined();
  const both = fields.change(other, "#12");
  expect(modeFields(token, current, both).display(other)).toBe("#12");
  expect(modeFields(token, current, both).change(other, null)).toEqual(edit);
  expect(modeFields(current, current, undefined).change(mode, null)).toBeNull();
});

it("splits shared expressions and restores one mode independently", () => {
  const shared = { ...token, overridden: true, ref: "{color.focus}" };
  expect(modeFields(shared, shared, undefined).change("light", "#123456")).toEqual({ light: "#123456", dark: shared.ref });
});

it("follows the active density before any local edit, keeps a saved override and restores compact values", () => {
  const key = "component.button.padding-x-md";
  const get = (draft: ReturnType<typeof tokenDraft>) => draft.set.semantic.find(t => t.path === key)!;
  const regular = get(tokenDraft(source, {}));
  const compact = get(tokenDraft(source, {}, { density: "compact" }));
  expect(modeFields(regular, compact, undefined).raw("light")).toBe("{spacing.sm}");
  expect(modeFields(regular, compact, "{spacing.md}").raw("light")).toBe("{spacing.md}");
  const fixed = get(tokenDraft(source, { [key]: "16px" }));
  expect(modeFields(fixed, compact, undefined).raw("light")).toBe("16px");
  expect(modeFields(fixed, compact, null).raw("light")).toBe("{spacing.sm}");
});
