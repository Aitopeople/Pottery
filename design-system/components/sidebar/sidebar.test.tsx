import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MouseEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { Sidebar, SidebarContent, SidebarGroup, SidebarHeader, SidebarItem } from "@/components/ui/sidebar";

describe("Sidebar keyboard", () => {
  it("tabs through the items in order and follows one with Enter", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn((e: MouseEvent) => e.preventDefault());
    render(
      <Sidebar>
        <SidebarHeader>Operations</SidebarHeader>
        <SidebarContent aria-label="Main">
          <SidebarGroup label="Orders">
            <SidebarItem href="/orders" active>
              All orders
            </SidebarItem>
            <SidebarItem href="/returns" onClick={onNavigate}>
              Returns
            </SidebarItem>
          </SidebarGroup>
          <SidebarGroup label="Products">
            <SidebarItem href="/products">Product list</SidebarItem>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>,
    );

    const all = screen.getByRole("link", { name: "All orders" });
    expect(all.getAttribute("aria-current")).toBe("page");

    await user.tab();
    expect(document.activeElement).toBe(all);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Returns" }));
    await user.keyboard("{Enter}");
    expect(onNavigate).toHaveBeenCalledTimes(1);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Product list" }));
  });
});

it("keeps icon links named in a trailing rail", () => {
  render(<Sidebar rail side="end"><SidebarItem href="/" icon="H" active>Home</SidebarItem></Sidebar>);
  expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBe("page");
});
