import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";

// jsdom does no layout, and react-resizable-panels measures its panels before it computes a layout.
// Give every element a fixed box so the group has a size to divide. Restored after this file.
const sizeKeys = ["offsetWidth", "offsetHeight"] as const;
const saved = sizeKeys.map((key) => [key, Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)] as const);
const savedRect = Element.prototype.getBoundingClientRect;
beforeAll(() => {
  for (const key of sizeKeys) Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: () => 500 });
  Element.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 500, bottom: 500, width: 500, height: 500, toJSON() {} }) as DOMRect;
});
afterAll(() => {
  for (const [key, descriptor] of saved) if (descriptor) Object.defineProperty(HTMLElement.prototype, key, descriptor);
  Element.prototype.getBoundingClientRect = savedRect;
});

function Panels({ collapsible = false, disabled = false }: { collapsible?: boolean; disabled?: boolean }) {
  return (
    <>
      <button type="button">Before</button>
      <ResizablePanelGroup orientation="horizontal">
        <ResizablePanel id="list" defaultSize="40%" minSize="20%" collapsible={collapsible} collapsedSize="0%">
          List
        </ResizablePanel>
        <ResizableHandle aria-label="Resize list" disabled={disabled} />
        <ResizablePanel id="detail" minSize="30%">
          Detail
        </ResizablePanel>
      </ResizablePanelGroup>
      <button type="button">After</button>
    </>
  );
}

const handle = () => screen.getByRole("separator", { name: "Resize list" });
const size = () => handle().getAttribute("aria-valuenow");

describe("Resizable keyboard", () => {
  it("takes focus with Tab and resizes with the arrow keys along its axis", async () => {
    const user = userEvent.setup();
    render(<Panels />);
    await user.tab(); // "Before"
    await user.tab();
    expect(document.activeElement).toBe(handle());
    expect(handle().className).toContain("focus-visible:outline-focus"); // a ring, not only the 1px line
    expect(size()).toBe("40");
    await user.keyboard("{ArrowRight}");
    expect(size()).toBe("45");
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(size()).toBe("35");
    // A horizontal group ignores the vertical arrows.
    await user.keyboard("{ArrowUp}{ArrowDown}");
    expect(size()).toBe("35");
  });

  it("jumps to the panel's minimum with Home and its maximum with End", async () => {
    const user = userEvent.setup();
    render(<Panels />);
    await user.tab(); // "Before"
    await user.tab();
    await user.keyboard("{Home}");
    expect(size()).toBe("20");
    await user.keyboard("{End}");
    expect(size()).toBe("70");
  });

  it("collapses a collapsible panel with Enter and restores it with Enter again", async () => {
    const user = userEvent.setup();
    render(<Panels collapsible />);
    await user.tab(); // "Before"
    await user.tab();
    await user.keyboard("{Enter}");
    expect(size()).toBe("0");
    await user.keyboard("{Enter}");
    expect(size()).toBe("40");
  });

  it("leaves a disabled handle out of the tab order", async () => {
    const user = userEvent.setup();
    render(<Panels disabled />);
    await user.tab(); // "Before"
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }));
    expect(handle().getAttribute("aria-disabled")).toBe("true");
  });

  it("draws a vertical line in a horizontal group and a horizontal line in a vertical one", () => {
    const { unmount } = render(<Panels />);
    expect(handle().getAttribute("aria-orientation")).toBe("vertical");
    expect(handle().className).toContain("aria-[orientation=vertical]:w-px");
    expect(handle().className).toContain("aria-[orientation=horizontal]:h-px");
    unmount();
    render(
      <ResizablePanelGroup orientation="vertical">
        <ResizablePanel defaultSize="50%">Top</ResizablePanel>
        <ResizableHandle aria-label="Resize list" />
        <ResizablePanel>Bottom</ResizablePanel>
      </ResizablePanelGroup>,
    );
    expect(handle().getAttribute("aria-orientation")).toBe("horizontal");
  });

  it("fades a disabled handle", () => {
    render(<Panels disabled />);
    expect(handle().getAttribute("aria-disabled")).toBe("true");
    expect(handle().className).toContain("aria-disabled:opacity-50");
  });
});
