import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

function Order({ disabledLog = false }: { disabledLog?: boolean }) {
  return (
    <Tabs defaultValue="info">
      <TabsList>
        <TabsTab value="info">Details</TabsTab>
        <TabsTab value="ship">Shipping</TabsTab>
        <TabsTab value="log" disabled={disabledLog}>
          History
        </TabsTab>
      </TabsList>
      <TabsPanel value="info">Paid by card</TabsPanel>
      <TabsPanel value="ship">No tracking number yet</TabsPanel>
      <TabsPanel value="log">Order received</TabsPanel>
    </Tabs>
  );
}

const tab = (name: string) => screen.getByRole("tab", { name });

describe("Tabs keyboard", () => {
  it("enters on the selected tab, moves with the arrow keys and selects with Enter or Space", async () => {
    const user = userEvent.setup();
    render(<Order />);

    await user.tab();
    expect(document.activeElement).toBe(tab("Details"));

    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(tab("Shipping"));
    // Focus alone does not select: activateOnFocus is off.
    expect(tab("Shipping").getAttribute("aria-selected")).toBe("false");

    await user.keyboard("{Enter}");
    expect(tab("Shipping").getAttribute("aria-selected")).toBe("true");
    expect(document.getElementById(tab("Shipping").getAttribute("aria-controls")!)?.textContent).toBe("No tracking number yet");

    await user.keyboard("{ArrowRight}");
    await user.keyboard(" ");
    expect(tab("History").getAttribute("aria-selected")).toBe("true");
  });

  it("wraps at the ends and jumps with Home and End", async () => {
    const user = userEvent.setup();
    render(<Order />);
    await user.tab();

    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(tab("History"));
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(tab("Details"));
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(tab("History"));
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(tab("Details"));
  });

  it("moves from the tab list to the panel with Tab", async () => {
    const user = userEvent.setup();
    render(<Order />);
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(document.getElementById(tab("Details").getAttribute("aria-controls")!));
  });

  it("keeps a disabled tab reachable but never selects it", async () => {
    const user = userEvent.setup();
    render(<Order disabledLog />);
    await user.tab();
    await user.keyboard("{End}");
    const history = tab("History");
    expect(document.activeElement).toBe(history);
    expect(history.getAttribute("aria-disabled")).toBe("true");
    await user.keyboard("{Enter}");
    expect(history.getAttribute("aria-selected")).toBe("false");
    expect(tab("Details").getAttribute("aria-selected")).toBe("true");
  });


  it("lays out vertically and moves with the up and down arrows", async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="info" orientation="vertical">
        <TabsList>
          <TabsTab value="info">Details</TabsTab>
          <TabsTab value="ship">Shipping</TabsTab>
        </TabsList>
        <TabsPanel value="info">Paid by card</TabsPanel>
        <TabsPanel value="ship">No tracking number yet</TabsPanel>
      </Tabs>,
    );
    const list = screen.getByRole("tablist");
    expect(list.getAttribute("aria-orientation")).toBe("vertical");
    expect(list.className).toContain("data-[orientation=vertical]:flex-col");
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(tab("Shipping"));
    await user.keyboard("{ArrowUp}");
    expect(document.activeElement).toBe(tab("Details"));
  });
});

it("allows independent styling of the list and indicator", () => {
  const { container } = render(<Tabs defaultValue="one"><TabsList unstyled className="nav" indicatorClassName="bar">
    <TabsTab unstyled value="one">One</TabsTab>
  </TabsList></Tabs>);
  expect(screen.getByRole("tablist").className).toBe("nav");
  expect(container.querySelector('[data-slot="tabs-indicator"]')?.className).toBe("bar");
  expect(tab("One").getAttribute("aria-selected")).toBe("true");
});
