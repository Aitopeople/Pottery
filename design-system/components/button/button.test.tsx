import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";

describe("Button iconOnly", () => {
  it.each(["sm", "md", "lg"] as const)("uses a square %s control without label padding", (size) => {
    const { rerender } = render(<Button iconOnly size={size} aria-label="Search"><svg aria-hidden /></Button>);
    const button = screen.getByRole("button", { name: "Search" });
    expect(button.classList.contains(`size-control-${size}`)).toBe(true);
    expect(button.className).not.toMatch(/\bp[xy]-/);
    expect(button.hasAttribute("icononly")).toBe(false);
    rerender(<Button size={size}><svg aria-hidden />Search</Button>);
    expect(button.hasAttribute("data-icon-only")).toBe(false);
    expect(button.classList.contains(`size-control-${size}`)).toBe(false);
    expect(button.classList.contains(`px-(--button-padding-x-${size})`)).toBe(true);
  });

  it("keeps the default size, keyboard activation and disabled behavior", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button iconOnly aria-label="Open" onClick={onClick}><svg aria-hidden /></Button>);
    const button = screen.getByRole("button", { name: "Open" });
    expect(button.classList.contains("size-control-md")).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(button);
    await user.keyboard("{Enter} ");
    expect(onClick).toHaveBeenCalledTimes(2);
    rerender(<Button iconOnly aria-label="Open" disabled onClick={onClick}><svg aria-hidden /></Button>);
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

describe("Button keyboard", () => {
  it("takes focus with Tab and activates with Enter and Space", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Save" }));
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("skips a disabled button but keeps a loading one focusable", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <>
        <Button disabled>Off</Button>
        <Button disabled focusableWhenDisabled onClick={onClick}>
          Saving
        </Button>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Saving" }));
    await user.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();
  });
});

it("retains keyboard focus during loading and blocks repeated activation", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  const { rerender } = render(<Button onClick={onClick}>Save</Button>);
  await user.tab();
  const button = screen.getByRole("button");
  rerender(<Button loading onClick={onClick}>Save</Button>);
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute("aria-busy")).toBe("true");
  await user.keyboard("{Enter}");
  expect(onClick).not.toHaveBeenCalled();
  rerender(<Button onClick={onClick}>Save</Button>);
  await user.keyboard("{Enter}");
  expect(onClick).toHaveBeenCalledOnce();
});

it("keeps keyboard and pending behavior with caller-owned visuals", async () => {
  const user = userEvent.setup(), click = vi.fn();
  const {rerender} = render(<Button unstyled className="custom" onClick={click}>Go</Button>);
  const button = screen.getByRole("button", { name: "Go" });
  expect(button.className).toBe("custom");
  await user.tab();
  await user.keyboard("{Enter}");
  rerender(<Button unstyled loading onClick={click}>Go</Button>);
  await user.keyboard("{Enter}");
  expect(button.getAttribute("aria-busy")).toBe("true");
  expect(click).toHaveBeenCalledTimes(1);
});
