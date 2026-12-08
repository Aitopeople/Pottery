import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";

describe("Drawer keyboard", () => {
  it("opens with Enter, focuses inside, and closes with Escape back to the trigger", async () => {
    const user = userEvent.setup();
    render(
      <Drawer>
        <DrawerTrigger>Filters</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Order filters</DrawerTitle>
          <DrawerDescription>Narrow by status and date.</DrawerDescription>
          <DrawerClose>Apply</DrawerClose>
        </DrawerContent>
      </Drawer>,
    );
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Filters" });
    expect(document.activeElement).toBe(trigger);
    await user.keyboard("{Enter}");
    const drawer = await screen.findByRole("dialog", { name: "Order filters" });
    // Focus moves into the drawer (the popup itself in jsdom), then Tab reaches the controls and stays inside.
    await waitFor(() => expect(drawer.contains(document.activeElement)).toBe(true));
    const apply = screen.getByRole("button", { name: "Apply" });
    if (document.activeElement !== apply) await user.tab();
    expect(document.activeElement).toBe(apply);
    await user.tab();
    await waitFor(() => expect(drawer.contains(document.activeElement)).toBe(true));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it("closes with Enter on the close button", async () => {
    const user = userEvent.setup();
    render(
      <Drawer>
        <DrawerTrigger>Filters</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Order filters</DrawerTitle>
          <DrawerClose>Apply</DrawerClose>
        </DrawerContent>
      </Drawer>,
    );
    await user.tab();
    await user.keyboard(" ");
    const drawer = await screen.findByRole("dialog", { name: "Order filters" });
    await waitFor(() => expect(drawer.contains(document.activeElement)).toBe(true));
    const apply = screen.getByRole("button", { name: "Apply" });
    if (document.activeElement !== apply) await user.tab();
    expect(document.activeElement).toBe(apply);
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
