import { describe, expect, it } from "vitest";
import type { ResolvedToken } from "./api.ts";
import { colorEditsCss } from "./instantCss.ts";

const token = (path: string, type: string, cssVar: string, namespace = path.split(".")[0]) =>
  ({ path, type, cssVar, namespace, name: path, light: "#000000", dark: "#ffffff", extendable: true, overridden: false }) as ResolvedToken;
const tokens = [token("color.primary", "color", "--color-primary"), token("spacing.md", "dimension", "--spacing-md"), token("button.bg", "color", "--button-bg", "component")];

describe("colorEditsCss", () => {
  it("writes edited colours the way the server's preview CSS does", () => {
    expect(colorEditsCss({ "color.primary": "#123456" }, tokens)).toBe(":root { --color-primary: #123456 !important; }");
    expect(colorEditsCss({ "color.primary": { light: "#123456", dark: "#abcdef" } }, tokens)).toBe(":root { --color-primary: light-dark(#123456, #abcdef) !important; }");
  });

  it("leaves out what only the server can work out, and values still being typed", () => {
    expect(colorEditsCss({ "spacing.md": "20px", "button.bg": "#123456", "color.unknown": "#123456", "color.primary": null }, tokens)).toBe("");
    expect(colorEditsCss({ "color.primary": "#12" }, tokens)).toBe("");
    expect(colorEditsCss({ "color.primary": "{palette.blue.500}" }, tokens)).toBe("");
  });
});
