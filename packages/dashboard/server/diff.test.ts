import { describe, expect, it } from "vitest";
import { compactDiff, lineDiff, type DiffLine } from "./diff.js";

const render = (lines: DiffLine[]) => lines.map((l) => `${l.type}${l.line}:${l.text}`);

describe("lineDiff", () => {
  it("numbers lines correctly around a change in the middle of a large file", () => {
    const before = Array.from({ length: 3000 }, (_, i) => `line ${i + 1}`);
    const after = [...before];
    after[1499] = "changed";
    const started = performance.now();
    const diff = lineDiff(before.join("\n"), after.join("\n"));
    expect(performance.now() - started).toBeLessThan(200);
    expect(render(compactDiff(diff, 1))).toEqual([" 1499:line 1499", "-1500:line 1500", "+1500:changed", " 1501:line 1501"]);
  });

  it("handles inserts at the start and end, and deletions", () => {
    expect(render(lineDiff("b\nc", "a\nb\nc\nd"))).toEqual(["+1:a", " 1:b", " 2:c", "+4:d"]);
    expect(render(lineDiff("a\nb\nc", "a\nc"))).toEqual([" 1:a", "-2:b", " 3:c"]);
    expect(render(lineDiff("same", "same"))).toEqual([" 1:same"]);
  });

  it("treats CRLF and LF as the same line ending", () => {
    expect(lineDiff("a\r\nb\r\n", "a\nb\n").every((l) => l.type === " ")).toBe(true);
  });
});
