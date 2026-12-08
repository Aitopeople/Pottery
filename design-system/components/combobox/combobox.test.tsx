import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Combobox } from "@/components/ui/combobox";

const carriers = [
  { label: "CJ", value: "cj" },
  { label: "Hanjin", value: "hanjin" },
  { label: "Lotte", value: "lotte" },
];

const highlighted = () => screen.queryAllByRole("option").find((o) => o.hasAttribute("data-highlighted"));

describe("Combobox keyboard", () => {
  it("opens with ArrowDown, moves the highlight while focus stays in the input, and picks with Enter", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Combobox options={carriers} aria-label="Carrier" onValueChange={onValueChange} />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "Carrier" }) as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    await user.keyboard("{ArrowDown}");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(highlighted()?.textContent).toBe("CJ");
    await user.keyboard("{ArrowDown}");
    expect(highlighted()?.textContent).toBe("Hanjin");
    expect(input.getAttribute("aria-activedescendant")).toBe(highlighted()?.id);
    expect(document.activeElement).toBe(input);
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(carriers[1]);
    expect(input.value).toBe("Hanjin");
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });

  it("filters as you type, shows the empty text, and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<Combobox options={carriers} aria-label="Carrier" emptyText="No match" />);
    await user.tab();
    await user.keyboard("lo");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Lotte"]);
    await user.keyboard("x");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No match")).toBeTruthy();
    const input = screen.getByRole("combobox", { name: "Carrier" });
    await user.keyboard("{Escape}");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(input);
  });

  it("keeps the list button out of the Tab order and skips a disabled combobox", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Combobox options={carriers} aria-label="On" />
        <Combobox options={carriers} aria-label="Off" disabled />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "On" }));
    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });
});
