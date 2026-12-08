import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Autocomplete } from "@/components/ui/autocomplete";

const cities = ["Seoul", "Busan", "Daegu", "Sejong"];
const highlighted = () => screen.queryAllByRole("option").find((o) => o.hasAttribute("data-highlighted"));

describe("Autocomplete keyboard", () => {
  it("opens with ArrowDown, highlights with the next ArrowDown, and fills the input with Enter", async () => {
    const user = userEvent.setup();
    render(<Autocomplete items={cities} aria-label="City" />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    await user.keyboard("{ArrowDown}");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(highlighted()).toBeUndefined();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(highlighted()?.textContent).toBe("Busan");
    expect(input.getAttribute("aria-activedescendant")).toBe(highlighted()?.id);
    await user.keyboard("{Enter}");
    expect(input.value).toBe("Busan");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(input);
  });

  it("filters while typing, keeps free text, shows the empty text, and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<Autocomplete items={cities} aria-label="City" emptyText="No suggestions" />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
    await user.keyboard("se");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Seoul", "Sejong"]);
    await user.keyboard("x");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No suggestions")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.value).toBe("sex");
  });

  it("is skipped by Tab when disabled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Autocomplete items={cities} aria-label="Off" disabled />
        <Autocomplete items={cities} aria-label="On" />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "On" }));
  });
});
