import { resolve } from "node:path";
import { expect, it } from "vitest";
import { readTokenSource } from "@ptry/core";
import { tokenDraft } from "../server/tokenDraft.ts";
import { familyName, fontStack, formatShadow, newFamily, parseShadow, shadowColor } from "./themeValues.ts";

const source = readTokenSource(resolve(import.meta.dirname, "../../../design-system"));

it("round trips all shipped shadows and preserves the two modes", () => {
  const shadows = tokenDraft(source, {}).set.semantic.filter(t => t.type === "shadow");
  expect(shadows.length).toBeGreaterThanOrEqual(8);
  for (const shadow of shadows) {
    expect(formatShadow(parseShadow(shadow.light)!)).toBe(shadow.light);
  }
});

it("keeps the other tint when one mode changes and follows the base until overridden", () => {
  const base = parseShadow("inset -1.5px 0 3.5px -2px #1a2b")!;
  expect(base.light.hex).toBe("#11aa22");
  const value = formatShadow({ ...base, dark: shadowColor("#3f81ff", 0.45) });
  expect(value).toBe("inset -1.5px 0 3.5px -2px light-dark(#1a2b, rgb(63 129 255 / 0.45))");
  const shadow = (edits: Record<string, string | null>) =>
    tokenDraft(source, { "shadow.md": value, ...edits }).set.semantic.find(t => t.path === "shadow.menu")!.light;
  expect(shadow({})).toBe(value);
  expect(shadow({ "shadow.menu": "none" })).toBe("none");
  expect(shadow({ "shadow.menu": null })).toBe(value);
});

it("keeps unrecognized shadows in the CSS editor", () => {
  expect(parseShadow("none")).toBeUndefined();
  expect(parseShadow("0 1px -2px #fff")).toBeUndefined();
  expect(parseShadow("0 2px #fff, 0 3px #000")).toBeUndefined();
  expect(parseShadow("0 2px #ffffff80")?.dark.alpha).toBeCloseTo(128 / 255);
});

it("preserves quoted names, Korean and generic families when reordering", () => {
  const raw = '"A, B", "나눔 고딕", system-ui, sans-serif';
  const names = fontStack(raw)!;
  expect(names.map(familyName)).toEqual(["A, B", "나눔 고딕", "system-ui", "sans-serif"]);
  expect(names.join(", ")).toBe(raw);
  expect(newFamily("  나눔 고딕 ")).toBe('"나눔 고딕"');
  expect(newFamily("monospace")).toBe("monospace");
  expect(newFamily("A, B")).toBeUndefined();
  expect(newFamily("x; color: red")).toBeUndefined();
  expect(fontStack("A,,B")).toBeUndefined();
  expect(fontStack("var(--custom)")).toBeUndefined();
  const next = [newFamily("나눔 고딕"), ...names.slice(2)].join(", ");
  expect(tokenDraft(source, { "font.sans": next }).set.semantic.find(t => t.path === "font.sans")?.light).toBe(next);
});
