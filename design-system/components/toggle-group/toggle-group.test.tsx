import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

function Views(props: { multiple?: boolean; required?: boolean }) {
  return (
    <ToggleGroup defaultValue={["list"]} aria-label="View" {...props}>
      <ToggleGroupItem value="list">List</ToggleGroupItem>
      <ToggleGroupItem value="board">Board</ToggleGroupItem>
      <ToggleGroupItem value="calendar">Calendar</ToggleGroupItem>
    </ToggleGroup>
  );
}

const item = (name: string) => screen.getByRole("button", { name });

describe("ToggleGroup keyboard", () => {
  it("is one Tab stop; arrow keys, Home and End move focus and wrap", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Views />
        <button type="button">Next</button>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(item("List"));
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(item("Board"));
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(item("Calendar"));
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(item("List"));
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(item("Calendar"));
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(item("List"));
    await user.tab();
    expect(document.activeElement).toBe(item("Next"));
  });

  it("presses one item at a time with Enter and Space", async () => {
    const user = userEvent.setup();
    render(<Views />);
    await user.tab();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(item("Board").getAttribute("aria-pressed")).toBe("true");
    expect(item("List").getAttribute("aria-pressed")).toBe("false");
    await user.keyboard("{ArrowRight} ");
    expect(item("Calendar").getAttribute("aria-pressed")).toBe("true");
    expect(item("Board").getAttribute("aria-pressed")).toBe("false");
  });

  it("unpresses the pressed item in single mode, leaving no value", async () => {
    const user = userEvent.setup();
    render(<Views />);
    await user.tab();
    await user.keyboard(" ");
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "false", "false"]);
  });

  it("leaves the tab order when the group is disabled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <ToggleGroup defaultValue={["list"]} aria-label="View" disabled>
          <ToggleGroupItem value="list">List</ToggleGroupItem>
          <ToggleGroupItem value="board">Board</ToggleGroupItem>
        </ToggleGroup>
        <button type="button">Next</button>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(item("Next"));
  });

  it("keeps several items pressed with multiple", async () => {
    const user = userEvent.setup();
    render(<Views multiple />);
    expect(screen.getByRole("group").classList.contains("flex-wrap")).toBe(true);
    await user.hover(item("Board"));
    expect(item("Board").hasAttribute("data-pressed")).toBe(false);
    expect(item("List").classList.contains("data-pressed:after:border-b-2")).toBe(true);
    await user.tab();
    await user.keyboard("{ArrowRight} ");
    expect(item("List").getAttribute("aria-pressed")).toBe("true");
    expect(item("Board").getAttribute("aria-pressed")).toBe("true");
  });


  it("with required, keeps the last pressed item pressed in single mode", async () => {
    const user = userEvent.setup();
    render(<Views required />);
    const list = screen.getByRole("button", { name: "List" });
    expect(list.getAttribute("aria-pressed")).toBe("true");
    await user.click(list);
    expect(list.getAttribute("aria-pressed")).toBe("true");
    await user.click(screen.getByRole("button", { name: "Board" }));
    expect(screen.getByRole("button", { name: "Board" }).getAttribute("aria-pressed")).toBe("true");
    expect(list.getAttribute("aria-pressed")).toBe("false");
  });

  it("without required, can end with nothing pressed", async () => {
    const user = userEvent.setup();
    render(<Views />);
    const list = screen.getByRole("button", { name: "List" });
    await user.click(list);
    expect(list.getAttribute("aria-pressed")).toBe("false");
  });
});

it("stacks the items when vertical, matching its arrow keys", async () => {
  const user = userEvent.setup();
  render(
    <ToggleGroup orientation="vertical" defaultValue={["list"]} aria-label="View">
      <ToggleGroupItem value="list">List</ToggleGroupItem>
      <ToggleGroupItem value="board">Board</ToggleGroupItem>
    </ToggleGroup>,
  );
  const group = screen.getByRole("group");
  expect(group.dataset.orientation).toBe("vertical");
  expect(group.classList.contains("data-[orientation=vertical]:flex-col")).toBe(true);
  await user.tab();
  await user.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(item("Board"));
});
