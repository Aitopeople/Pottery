import { describe, expect, it } from "vitest";
import { contrastExact, contrastRatio } from "./tokens/color.js";
import { globToRegExp } from "./util.js";

describe("globToRegExp", () => {
  it("expands globs inside braces and treats an unclosed brace literally", () => {
    expect(globToRegExp("src/{*.ts,*.tsx}").test("src/a.tsx")).toBe(true);
    expect(globToRegExp("{a/**,b}").test("a/x/y")).toBe(true);
    expect(globToRegExp("src/{a").test("src/{a")).toBe(true);
    expect(globToRegExp("src/**/*.{ts,tsx}").test("src/x/y.ts")).toBe(true);
  });
});

describe("contrast", () => {
  it("decides on the exact ratio, not the rounded one", () => {
    expect(contrastRatio("#6363f8", "#ffffff")).toBe(4.5);
    expect(contrastExact("#6363f8", "#ffffff")).toBeLessThan(4.5);
  });
});
