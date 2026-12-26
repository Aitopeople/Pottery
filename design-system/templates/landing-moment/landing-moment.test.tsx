import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFormat } from "@/lib/format";
import { renderStory, type StoryModule } from "../../test/stories.tsx";
import { contentIn } from "./content";
import * as stories from "./page.stories";

const mod = stories as unknown as StoryModule;
const content = contentIn(createFormat());

describe("landing-moment", () => {
  it("keeps both marks inside the chart, with the turn at its lowest point", () => {
    const { from, to, level, marks } = content.chart;
    for (const mark of marks) expect(mark.hour > from && mark.hour < to).toBe(true);
    const low = level(marks[1].hour);
    for (let hour = from; hour <= to; hour += 0.25) expect(level(hour)).toBeGreaterThanOrEqual(low - 1e-9);
    expect(marks[0].hour).toBeLessThan(marks[1].hour);
  });

  it("says in the steps what the picture shows, and hides the picture from screen readers", () => {
    renderStory(mod, "ReducedMotion");
    for (const step of content.scene.steps) {
      expect(screen.getByRole("heading", { name: step.title })).toBeTruthy();
      expect(screen.getByText(step.text)).toBeTruthy();
    }
    expect(screen.getByText(content.scene.labels.here).closest("[aria-hidden]")).toBeTruthy();
  });

  it("lists every day with its time and marks the dark ones in words", () => {
    renderStory(mod, "Default");
    for (const day of content.week.days) {
      const item = screen.getByText(day.day).closest("li")!;
      expect(within(item).getByText(day.time)).toBeTruthy();
      if (day.tag) expect(within(item).getByText(day.tag.label)).toBeTruthy();
    }
  });
});
