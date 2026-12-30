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

it("reserves space on one named host and lets callers opt out", async () => {
  const user = userEvent.setup(), click = vi.fn();
  const { rerender } = render(
    <Button targetSize="touch" iconOnly aria-label="Read" variant="custom" surfaceClassName="bg-fg" onClick={click}>
      <svg aria-hidden />
    </Button>,
  );
  const button = screen.getByRole("button", { name: "Read" });
  expect(button.className).toContain("min-w-touch");
  const surface = button.querySelector('[data-slot="button-surface"]')!;
  expect(surface.classList.contains("size-control-md")).toBe(true);
  expect(surface.classList.contains("bg-fg")).toBe(true);
  await user.tab();
  await user.keyboard("{Enter}");
  rerender(<Button targetSize="spacious" loading onClick={click}>Read</Button>);
  expect(document.activeElement).toBe(button);
  expect(button.className).toContain("min-h-touch-lg");
  await user.keyboard(" ");
  expect(click).toHaveBeenCalledOnce();
  rerender(<Button targetSize="surface">Read</Button>);
  expect(button.className).not.toContain("min-w-touch");
  expect(button.childElementCount).toBe(0);
  rerender(<Button targetSize="touch" unstyled className="mine">Read</Button>);
  expect(button.childElementCount).toBe(0);
  expect(button.className).toBe("mine");
});

it("keeps reserved links on the original host", () => {
  render(<Button targetSize="touch" nativeButton={false} role="link" render={<a href="#details" />}>Details</Button>);
  const link = screen.getByRole("link", { name: "Details" });
  expect(link.matches("a[href='#details']")).toBe(true);
  expect(link.querySelector("button, a, [tabindex]")).toBeNull();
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
  expect(button.hasAttribute("data-unstyled")).toBe(true);
  await user.tab();
  await user.keyboard("{Enter}");
  rerender(<Button unstyled loading onClick={click}>Go</Button>);
  await user.keyboard("{Enter}");
  expect(button.getAttribute("aria-busy")).toBe("true");
  expect(click).toHaveBeenCalledTimes(1);
});

it("lets a local surface keep sizing, focus and pending behavior", async () => {
  const user = userEvent.setup(), click = vi.fn();
  render(<Button variant="custom" size="sm" loading onClick={click} className="bg-fg text-surface">Export</Button>);
  const button = screen.getByRole("button", { name: "Export" });
  expect(button.getAttribute("data-variant")).toBe("custom");
  expect(button.className).toContain("min-h-control-sm");
  expect(button.className).toContain("focus-visible:outline-focus");
  expect(button.className).toContain("bg-fg");
  expect(button.className).not.toContain("bg-primary");
  await user.tab();
  expect(document.activeElement).toBe(button);
  await user.keyboard("{Enter}");
  expect(click).not.toHaveBeenCalled();
});

it.each(["primary", "soft", "text", "ghost", "secondary"] as const)("keeps emphasis independent of icon placement for %s", variant => {
  render(<Button variant={variant}><svg aria-hidden />Continue<svg aria-hidden /></Button>);
  const button = screen.getByRole("button", { name: "Continue" });
  expect(button.classList.contains("border")).toBe(variant === "secondary");
  expect(button.hasAttribute("data-icon-only")).toBe(false);
});
