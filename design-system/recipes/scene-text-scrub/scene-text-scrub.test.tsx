import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { splitWords, TextScrub, wordRange } from "./scene-text-scrub";

describe("TextScrub", () => {
  it("splits into words and keeps the spaces as written", () => {
    expect(splitWords("Make  it last.")).toEqual([
      { word: "Make", space: false },
      { word: "  ", space: true },
      { word: "it", space: false },
      { word: " ", space: true },
      { word: "last.", space: false },
    ]);
  });

  it("turns the words in order within the scene, the last by 85 %", () => {
    const ranges = Array.from({ length: 5 }, (_, i) => wordRange(i, 5));
    expect(ranges[0]![0]).toBeCloseTo(0.1);
    for (let i = 1; i < ranges.length; i++) expect(ranges[i]![0]).toBeGreaterThan(ranges[i - 1]![0]);
    expect(Math.max(...ranges.map((r) => r[1]))).toBeLessThanOrEqual(0.85);
  });

  it("is named by the sentence as written; the animated words are hidden from assistive technology", () => {
    const text = "We make tools that last.";
    const { container } = render(<TextScrub id="t" text={text} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toContain(text);
    expect(screen.getByRole("heading", { name: text })).toBeTruthy();
    const words = container.querySelector('[aria-hidden="true"]')!;
    expect(words.querySelectorAll('[data-slot="scene-layer"]')).toHaveLength(5);
  });

  it("shows every word in the text token under reduced motion", () => {
    const { container } = render(
      <div data-motion="reduce">
        <TextScrub id="u" text="One two" />
      </div>,
    );
    expect((container.querySelector('[data-slot="scroll-scene"]') as HTMLElement).dataset.layout).toBe("list");
    const layers = [...container.querySelectorAll<HTMLElement>('[data-slot="scene-layer"]')];
    expect(layers.every((l) => l.style.getPropertyValue("--layer-rest") === "1" && l.style.getPropertyValue("--to-opacity") === "1")).toBe(true);
  });
});
