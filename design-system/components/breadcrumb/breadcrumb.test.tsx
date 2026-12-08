import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MouseEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage } from "@/components/ui/breadcrumb";

describe("Breadcrumb keyboard", () => {
  it("tabs through the links, skips the current page and follows a link with Enter", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn((e: MouseEvent) => e.preventDefault());
    render(
      <>
        <Breadcrumb aria-label="Breadcrumb">
          <BreadcrumbItem>
            <BreadcrumbLink href="/ops">Operations</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbLink href="/ops/orders" onClick={onNavigate}>
              Orders
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbPage>ORD-1207-0004</BreadcrumbPage>
          </BreadcrumbItem>
        </Breadcrumb>
        <button type="button">After</button>
      </>,
    );

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeTruthy();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Operations" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Orders" }));
    await user.keyboard("{Enter}");
    expect(onNavigate).toHaveBeenCalledTimes(1);

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }));
    expect(screen.getByText("ORD-1207-0004").getAttribute("aria-current")).toBe("page");
  });
});
