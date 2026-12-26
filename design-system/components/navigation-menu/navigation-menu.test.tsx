import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuTrigger } from "@/components/ui/navigation-menu";

function Example() {
  return (
    <NavigationMenu>
      <NavigationMenuItem>
        <NavigationMenuTrigger>Orders</NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#all">All orders</NavigationMenuLink>
          <NavigationMenuLink href="#returns">Returns</NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#products">Products</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenu>
  );
}

describe("NavigationMenu keyboard", () => {
  it("opens a submenu with Enter, tabs into its links, and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<Example />);
    expect(screen.getByRole("navigation")).toBeTruthy();
    await user.tab();
    const trigger = screen.getByRole("button", { name: /Orders/ });
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await user.keyboard("{Enter}");
    await screen.findByRole("link", { name: "All orders" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    // Base UI's guards redirect focus and stay hidden from assistive technology.
    for (const guard of document.querySelectorAll('[data-base-ui-focus-guard][tabindex="0"]')) expect(guard.getAttribute("aria-hidden")).toBe("true");
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "All orders" }));

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Returns" }));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "All orders" }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("link", { name: "All orders" })).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it("moves between top-level items with the arrow keys and opens with ArrowDown", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    const trigger = screen.getByRole("button", { name: /Orders/ });
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Products" }));
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(trigger);
    await user.keyboard("{ArrowDown}");
    await screen.findByRole("link", { name: "All orders" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });

  it("draws the trigger's chevron as a hidden inline SVG, so its name is only the label", () => {
    render(<Example />);
    const trigger = screen.getByRole("button", { name: "Orders" });
    expect(trigger.textContent).toBe("Orders");
    expect(trigger.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });
});
