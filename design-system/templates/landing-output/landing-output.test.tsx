import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { createFormat } from "@/lib/format";
import { renderStory, type StoryModule } from "../../test/stories.tsx";
import { LandingFrame } from "../shared/parts/LandingFrame";
import { contentIn } from "./content";
import * as stories from "./page.stories";

const mod = stories as unknown as StoryModule;
const content = contentIn(createFormat());

describe("landing-output", () => {
  it.each(["en", "ko"] as const)("adds up to the headline's number in %s", (locale) => {
    const { sheet, reasons } = contentIn(createFormat({ locale }));
    const lead = sheet.rows.find((row) => row.id === sheet.lead)!;
    const quantity = reasons.changes.reduce((sum, change) => sum + change.value, reasons.base.value);
    expect(quantity).toBe(lead.quantity);
    expect(quantity + reasons.adjustment.value).toBe(lead.adjusted);
  });

  it("changes the headline, the sheet and the sum with one switch, by keyboard", async () => {
    const user = userEvent.setup();
    renderStory(mod, "Default");
    const lead = content.sheet.rows.find((row) => row.id === content.sheet.lead)!;
    const row = () => screen.getByRole("row", { name: new RegExp(lead.name) });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(String(lead.quantity));
    const toggle = screen.getByRole("switch", { name: content.sheet.adjust });
    toggle.focus();
    await user.keyboard(" ");
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(within(screen.getByRole("heading", { level: 1 })).getByText(String(lead.adjusted))).toBeTruthy();
    expect(within(row()).getByText(String(lead.adjusted))).toBeTruthy();
    expect(screen.getByText(`−${Math.abs(content.reasons.adjustment.value)}`)).toBeTruthy();
    expect(screen.getByText(content.reasons.adjustment.note)).toBeTruthy();
  });

  it("offers the hero's action again at the end, as links", () => {
    renderStory(mod, "Default");
    const actions = screen.getAllByRole("link", { name: content.hero.action.label });
    expect(actions.map((a) => a.getAttribute("href"))).toEqual([content.hero.action.href, content.closing?.action.href]);
  });

  it("leaves out the header and the closing when the page opens and ends its own way", () => {
    const { container } = render(<LandingFrame content={{ theme: { page: "own", scheme: "dark" }, footer: content.footer }}><h1>Own</h1></LandingFrame>);
    expect(screen.queryByRole("banner")).toBeNull();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
    expect(screen.getByRole("main").className).toBe("");
    expect(screen.getByRole("contentinfo")).toBeTruthy();
    expect(container.querySelector('[data-page-theme="own"][data-color-scheme="dark"]')).toBeTruthy();
  });
});
