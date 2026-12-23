import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFormat } from "@/lib/format";
import { renderStory, type StoryModule } from "../../test/stories.tsx";
import { contentIn } from "./content";
import * as stories from "./page.stories";

const mod = stories as unknown as StoryModule;
const content = contentIn(createFormat());

describe("landing-event", () => {
  it("holds the light scheme and its own inks inside the page", () => {
    const { container } = renderStory(mod, "Default", "dark");
    const page = container.querySelector<HTMLElement>("[data-color-scheme]")!;
    expect(page.dataset.colorScheme).toBe("light");
    expect(page.style.getPropertyValue("--color-graphic-1")).toBe(content.theme.colors!["--color-graphic-1"]);
    expect(document.documentElement.style.getPropertyValue("--color-graphic-1")).toBe("");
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
