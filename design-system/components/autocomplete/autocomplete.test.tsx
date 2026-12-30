import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Autocomplete } from "@/components/ui/autocomplete";

const cities = ["Seoul", "Busan", "Daegu", "Sejong"];
const highlighted = () => screen.queryAllByRole("option").find((o) => o.hasAttribute("data-highlighted"));

describe("Autocomplete keyboard", () => {
  it("opens with ArrowDown, highlights with the next ArrowDown, and fills the input with Enter", async () => {
    const user = userEvent.setup();
    render(<Autocomplete items={cities} aria-label="City" />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    await user.keyboard("{ArrowDown}");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(highlighted()).toBeUndefined();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(highlighted()?.textContent).toBe("Busan");
    expect(input.getAttribute("aria-activedescendant")).toBe(highlighted()?.id);
    await user.keyboard("{Enter}");
    expect(input.value).toBe("Busan");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(input);
  });

  it("filters while typing, keeps free text, shows the empty text, and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<Autocomplete items={cities} aria-label="City" emptyText="No suggestions" />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
    await user.keyboard("se");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Seoul", "Sejong"]);
    await user.keyboard("x");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No suggestions")).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.value).toBe("sex");
    // Wait for the old portal to unmount before testing keyboard navigation on reopen.
    await waitFor(() => expect(screen.queryByText("No suggestions")).toBeNull());
    await user.keyboard("{Backspace}{ArrowDown}");
    expect(highlighted()?.textContent).toBe("Seoul");
    expect(input.getAttribute("aria-activedescendant")).toBe(highlighted()?.id);
  });

  it("is skipped by Tab when disabled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Autocomplete items={cities} aria-label="Off" disabled />
        <Autocomplete items={cities} aria-label="On" />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "On" }));
  });

  it("reports its text through onValueChange, follows a controlled value and submits under its name", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    function Controlled() {
      const [city, setCity] = React.useState("Bu");
      return (
        <form aria-label="Address">
          <Autocomplete
            items={cities}
            aria-label="City"
            name="city"
            value={city}
            onValueChange={(next) => {
              onValueChange(next);
              setCity(next);
            }}
          />
        </form>
      );
    }
    render(<Controlled />);
    const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
    expect(input.value).toBe("Bu");
    await user.click(input);
    await user.keyboard("s");
    expect(onValueChange).toHaveBeenLastCalledWith("Bus");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("Busan");
    expect(input.value).toBe("Busan");
    expect(new FormData(screen.getByRole("form", { name: "Address" }) as HTMLFormElement).get("city")).toBe("Busan");
  });
});

describe("Autocomplete IME", () => {
  it("does not pick the highlighted suggestion with the Enter that commits a composition", async () => {
    const user = userEvent.setup();
    render(<Autocomplete items={cities} aria-label="City" />);
    await user.tab();
    const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(highlighted()?.textContent).toBe("Seoul");
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(input.value).toBe("");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    await user.keyboard("{Enter}");
    expect(input.value).toBe("Seoul");
  });
});

it("requests suggestions once after composition and follows later edits", () => {
  const query = vi.fn();
  render(<Autocomplete items={[]} aria-label="Find" onQueryChange={query} />);
  const input = screen.getByLabelText("Find");
  fireEvent.compositionStart(input);
  fireEvent.input(input, { target: { value: "한" } });
  expect(query).not.toHaveBeenCalled();
  fireEvent.compositionEnd(input);
  fireEvent.input(input, { target: { value: "한" } });
  fireEvent.input(input, { target: { value: "" } });
  expect(query.mock.calls).toEqual([["한"], [""]]);
});
