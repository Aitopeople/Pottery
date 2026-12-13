import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Toggle } from "@/components/ui/toggle";

describe("Toggle keyboard", () => {
  it("takes focus with Tab and flips aria-pressed with Enter and Space", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(<Toggle onPressedChange={onPressedChange}>Bold</Toggle>);
    await user.tab();
    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(document.activeElement).toBe(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    await user.keyboard("{Enter}");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    await user.keyboard(" ");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(onPressedChange).toHaveBeenCalledTimes(2);
  });

  it("keeps a square icon and a stable accessible name when pressed", async () => {
    const user = userEvent.setup();
    render(<Toggle iconOnly aria-label="Favorite"><svg aria-hidden /></Toggle>);
    const button = screen.getByRole("button", { name: "Favorite" });
    expect(button.classList.contains("size-control-md")).toBe(true);
    expect(button.className).not.toContain("px-sm");
    await user.hover(button);
    expect(button.hasAttribute("data-pressed")).toBe(false);
    expect(button.classList.contains("data-pressed:after:border-b-2")).toBe(true);
    await user.tab();
    await user.keyboard(" ");
    expect(screen.getByRole("button", { name: "Favorite", pressed: true })).toBe(button);
    expect(button.hasAttribute("data-pressed")).toBe(true);
  });

  it("skips a disabled toggle", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Toggle disabled>Off</Toggle>
        <Toggle>On</Toggle>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "On" }));
  });
});
