import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { designSystemImports } from "./modules";

/** What the installed files say by themselves: both languages, through the hooks that follow the page's language. */
const sources = [...new Set(designSystemImports(resolve(__dirname, "..")).byImport.values())]
  .filter((file) => file.endsWith(".tsx") && !file.includes("pottery-provider"))
  .map((file) => ({ file: file.replaceAll("\\", "/").split("/design-system/").pop()!, code: readFileSync(file, "utf8") }));

it("merges a component's `labels` with the page language's own through useLabels", () => {
  const takesLabels = sources.filter((s) => /\blabels\?:/.test(s.code));
  expect(takesLabels.length).toBeGreaterThan(20);
  expect(takesLabels.filter((s) => !/\buseLabels\(/.test(s.code)).map((s) => s.file)).toEqual([]);
});

it("does not fix an accessible name in one language", () => {
  const fixed = /(?:aria-label|aria-description|aria-roledescription|placeholder)=(?:\{\s*)?["'][^"']*[A-Za-z가-힣]{2}/;
  // `.stories` and examples are not installed code's own words; the import map leaves them out.
  expect(sources.filter((s) => fixed.test(s.code.replace(/^\s*(?:\*|\/\/|\/\*).*$/gm, ""))).map((s) => s.file)).toEqual([]);
});
