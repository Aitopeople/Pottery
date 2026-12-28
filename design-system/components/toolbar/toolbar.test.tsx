import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from "@/components/ui/toolbar";

function Bulk({ onExport = () => {}, onStatus = () => {} }: { onExport?: () => void; onStatus?: () => void }) {
  return (
    <>
      <Toolbar aria-label="Bulk actions">
        <ToolbarGroup>
          <ToolbarButton>Print labels</ToolbarButton>
          <ToolbarButton disabled onClick={onStatus}>
            Change status
          </ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarButton onClick={onExport}>Export</ToolbarButton>
      </Toolbar>
      <button type="button">After</button>
    </>
  );
}

const button = (name: string) => screen.getByRole("button", { name });

describe("Toolbar keyboard", () => {
  it("moves from an initially focused tool on the first arrow press", async () => {
    const user = userEvent.setup();
    render(<Toolbar aria-label="Tools">
      <ToolbarButton autoFocus>Print</ToolbarButton>
      <ToolbarButton>Share</ToolbarButton>
    </Toolbar>);
    await waitFor(() => expect(document.activeElement).toBe(button("Print")));
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(button("Share"));
  });

  it("is one tab stop; arrow keys move between tools and wrap at the ends", async () => {
    const user = userEvent.setup();
    render(<Bulk />);

    await user.tab();
    expect(document.activeElement).toBe(button("Print labels"));
    await user.tab();
    expect(document.activeElement).toBe(button("After"));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(button("Print labels"));

    // A disabled tool stays focusable, so arrow keys stop on it.
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(button("Change status"));
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(button("Export"));
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(button("Print labels"));
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(button("Export"));
  });

  it("activates the focused tool with Enter and Space, but not a disabled one", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();
    const onStatus = vi.fn();
    render(<Bulk onExport={onExport} onStatus={onStatus} />);

    await user.tab();
    await user.keyboard("{ArrowLeft}");
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onExport).toHaveBeenCalledTimes(2);

    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(button("Change status"));
    expect(button("Change status").getAttribute("aria-disabled")).toBe("true");
    await user.keyboard("{Enter}");
    expect(onStatus).not.toHaveBeenCalled();
  });


  it("stacks vertically and moves with the up and down arrows", async () => {
    const user = userEvent.setup();
    render(
      <Toolbar orientation="vertical" aria-label="Bulk actions">
        <ToolbarButton>Print labels</ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton>Export</ToolbarButton>
      </Toolbar>,
    );
    const toolbar = screen.getByRole("toolbar");
    expect(toolbar.getAttribute("aria-orientation")).toBe("vertical");
    expect(toolbar.className).toContain("data-[orientation=vertical]:flex-col");
    expect(screen.getByRole("separator").getAttribute("aria-orientation")).toBe("horizontal");
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(button("Export"));
  });
});
