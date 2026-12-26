import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { createFormat } from "@/lib/format";
import { renderStory, type StoryModule } from "../../test/stories.tsx";
import { contentIn } from "./content";
import * as stories from "./page.stories";

const mod = stories as unknown as StoryModule;
const content = contentIn(createFormat());
const value = () => screen.getByText((_, el) => el?.tagName === "P" && el.textContent!.startsWith(content.demo.value.before)).textContent;

describe("landing-demo", () => {
  it("says the slider's value in words as the keyboard moves it", async () => {
    const user = userEvent.setup();
    renderStory(mod, "Default");
    const slider = screen.getByRole("slider", { name: content.demo.label });
    expect(value()).toBe(`${content.demo.value.before}${content.demo.start}${content.demo.value.after}`);
    act(() => slider.focus());
    await user.keyboard("{End}");
    expect(value()).toBe(`${content.demo.value.before}100${content.demo.value.after}`);
    await user.keyboard("{Home}");
    expect(value()).toBe(`${content.demo.value.before}0${content.demo.value.after}`);
  });

  it("holds the dark scheme and names what the product keeps", () => {
    const { container } = renderStory(mod, "Default");
    expect(container.querySelector<HTMLElement>("[data-color-scheme]")!.dataset.colorScheme).toBe("dark");
    const kept = content.limits.rows.find((row) => row.id === content.limits.kept)!;
    expect(screen.getByRole("row", { name: new RegExp(`${kept.name}.*${kept.result}`) })).toBeTruthy();
  });
});
