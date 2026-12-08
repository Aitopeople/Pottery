import { setLocale, type FindResult } from "@ptry/core";
import { describe, expect, it } from "vitest";
import { formatFind, formatJson } from "./lookup.js";

describe("formatJson", () => {
  it("prints valid JSON with records of plain values on one line", () => {
    const data = { schema: 1, list: [{ name: "button", exports: ["Button"], ko: null }, { name: "dialog", exports: [] }], nested: { a: { b: 1 } } };
    const text = formatJson(data);
    expect(JSON.parse(text)).toEqual(data);
    expect(text.split("\n")).toContain('    {"name":"button","exports":["Button"],"ko":null},');
    expect(text).toContain('"nested": {\n    "a": {"b":1}\n  }');
  });
});

describe("formatFind", () => {
  const result: FindResult = {
    query: "primary background",
    ambiguous: true,
    alternatives: ["color.primary.default", "button"],
    hits: [
      { kind: "token", id: "color.primary.default", write: "bg-primary", also: ["text-primary"], description: "Primary action", score: 20, value: "#2e6eec", dark: "#4f8bff" },
      { kind: "component", id: "button", write: 'import { Button } from "@/components/ui/button"', description: "A button", score: 19, installed: false, maturity: "beta" },
    ],
  };

  it("says the result is ambiguous before listing the hits", () => {
    setLocale("en");
    const text = formatFind(result);
    expect(text.split("\n")[0]).toBe("ambiguous: color.primary.default, button score within 10% of each other. Choose by context, or narrow the query.");
    expect(text).toContain("bg-primary  (also text-primary)");
    expect(text).toContain("not installed: pottery add button");
  });

  it("speaks Korean", () => {
    setLocale("ko");
    expect(formatFind(result).split("\n")[0]).toMatch(/^모호함: /);
    expect(formatFind({ ...result, hits: [] })).toBe("일치하는 항목이 없다.");
    setLocale("en");
  });
});
