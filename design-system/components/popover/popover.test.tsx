import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";

function Example() {
  return (
    <Popover>
      <PopoverTrigger>Why delayed?</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Warehouse delay</PopoverTitle>
        <PopoverDescription>Ships tomorrow morning.</PopoverDescription>
        <PopoverClose>Got it</PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

describe("Popover keyboard", () => {
  it("opens with Enter, moves focus inside, and closes with Escape back to the trigger", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Why delayed?" });
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    await user.keyboard("{Enter}");
    await screen.findByRole("dialog", { name: "Warehouse delay" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Got it" })));

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("closes with Space on the close button", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    await user.keyboard(" ");
    const close = await screen.findByRole("button", { name: "Got it" });
    await waitFor(() => expect(document.activeElement).toBe(close));
    await user.keyboard(" ");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });


  it("sizes to its content with fit, replacing the panel width and padding", async () => {
    render(
      <Popover defaultOpen>
        <PopoverTrigger>Color</PopoverTrigger>
        <PopoverContent fit>
          <PopoverTitle>Label color</PopoverTitle>
        </PopoverContent>
      </Popover>,
    );
    const popup = await screen.findByRole("dialog");
    expect(popup.className).toContain("w-auto");
    expect(popup.className).not.toContain("w-[18rem]");
  });
});

it("mounts a positioned panel in a caller-owned container with its source theme", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  try {
    const view = render(<div data-page-theme="event"><Popover defaultOpen>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent portalContainer={host} positionerProps={{ side: "top", id: "anchor-position" }}>
        <PopoverTitle>Options</PopoverTitle><PopoverClose>Close</PopoverClose>
      </PopoverContent></Popover></div>);
    await waitFor(() => expect(host.querySelector("[data-page-theme=event] #anchor-position [data-slot=popover]")).toBeTruthy());
    view.unmount();
  } finally { host.remove(); }
});
