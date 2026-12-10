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

  const catalogItems: FindResult = {
    query: "grain",
    ambiguous: false,
    alternatives: [],
    hits: [
      {
        kind: "effect",
        id: "grain",
        write: 'import { Grain } from "@/components/ui/effects/grain"',
        description: "Film grain",
        score: 30,
        installed: false,
        maturity: "experimental",
        effect: { kind: "pointwise", tier: "T1", mood: ["analog", "warm"], bindable: { amount: ["scroll", "intro"] } },
      },
      { kind: "recipe", id: "scroll-progress", write: 'import { ScrollProgress } from "@/components/ui/recipes/scroll-progress"', description: "A bar", score: 4, recipe: { surface: "marketing", weight: "light", loops: false } },
    ],
  };

  it("shows an effect's kind, tier, mood and bindable props, and a recipe's surface and weight", () => {
    setLocale("en");
    const lines = formatFind(catalogItems).split("\n");
    expect(lines[0]).toMatch(/^1\. +effect +grain +import \{ Grain \} from "@\/components\/ui\/effects\/grain"$/);
    expect(lines[1].trim()).toBe("Film grain · pointwise T1 · mood analog, warm · bindable amount (scroll, intro) · not installed: pottery add grain · experimental · score 30");
    expect(lines[3].trim()).toBe("A bar · marketing pages · light · score 4");
    setLocale("ko");
    expect(formatFind(catalogItems).split("\n")[1]).toContain("분위기 analog, warm · 바인딩 amount (scroll, intro)");
    expect(formatFind(catalogItems).split("\n")[3]).toContain("마케팅 페이지용 · 가벼움");
    setLocale("en");
  });
});
