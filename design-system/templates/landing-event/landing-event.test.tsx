import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFormat } from "@/lib/format";
import { renderStory, type StoryModule } from "../../test/stories.tsx";
import { contentIn } from "./content";
import * as stories from "./page.stories";

const mod = stories as unknown as StoryModule;
const content = contentIn(createFormat());

describe("landing-event", () => {
  it("renders the core content without a footer, hero link, schedule or scene", () => {
    const basic = { hero: { title: content.hero.title, text: content.hero.text }, details: content.details };
    const { container } = renderStory({ ...mod, Basic: { args: { content: basic } } }, "Basic");
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    expect(container.querySelector("header, footer, a")).toBeNull();
    expect(screen.queryByText(content.day.title)).toBeNull();
    expect(screen.queryByText(content.steps[0].title)).toBeNull();
  });

  it("holds the light scheme and its own theme inside the page", () => {
    const { container } = renderStory(mod, "Default", "dark");
    const page = container.querySelector<HTMLElement>("[data-color-scheme]")!;
    expect(page.dataset.colorScheme).toBe("light");
    expect(page.dataset.pageTheme).toBe("landing-event");
    expect(document.documentElement.dataset.pageTheme).toBeUndefined();
  });

  it("puts the date, the place and the price before the scene", () => {
    renderStory(mod, "Default");
    const step = screen.getByRole("heading", { name: content.steps[0].title });
    for (const { term } of content.details) {
      expect(screen.getByText(term).compareDocumentPosition(step) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("prints the second plate in order and settles it at the end", () => {
    expect(content.steps.map((step) => step.second)).toEqual([0, 1, 1]);
    expect(content.steps.at(-1)!.slip).toBeLessThan(content.steps[0].slip);
  });
});
