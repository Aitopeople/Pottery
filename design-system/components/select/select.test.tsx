import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";

const options = [
  { label: "Paid", value: "paid" },
  { label: "Shipping", value: "shipping" },
  { label: "Delivered", value: "delivered", disabled: true },
  { label: "Canceled", value: "canceled" },
];

describe("Select keyboard", () => {
  it("takes focus with Tab and opens with Enter, Space and ArrowDown", async () => {
    const user = userEvent.setup();
    render(<Select options={options} aria-label="Status" />);
    await user.tab();
    const trigger = screen.getByRole("combobox", { name: "Status" });
    expect(document.activeElement).toBe(trigger);
    for (const key of ["{Enter}", " ", "{ArrowDown}"]) {
      await user.keyboard(key);
      expect(screen.queryByRole("listbox")).not.toBeNull();
      await user.keyboard("{Escape}");
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      await waitFor(() => expect(document.activeElement).toBe(trigger));
    }
  });

  it("exposes only its own temporary tab stops, including when opened on mount", async () => {
    const user = userEvent.setup();
    render(<><Select options={options} aria-label="Status" defaultOpen />
      <button>After</button><div><span data-base-ui-focus-guard="" aria-hidden="true" tabIndex={0} data-testid="other" /></div></>);
    await screen.findByRole("listbox");
    await waitFor(() => {
      const hidden = document.querySelectorAll('[data-base-ui-focus-guard][tabindex="0"][aria-hidden="true"]');
      expect([...hidden]).toEqual([screen.getByTestId("other")]);
    });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("combobox")));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }));
  });

  it("moves through options with the arrow keys and picks with Enter, but not a disabled option", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Select options={options} defaultValue="shipping" onValueChange={onValueChange} aria-label="Status" />);
    await user.tab();
    await user.keyboard("{Enter}");
    // Opening highlights the selected option. Disabled options can be highlighted but not picked.
    const highlighted = () => screen.getAllByRole("option").find((o) => o.hasAttribute("data-highlighted"));
    expect(highlighted()?.textContent).toBe("Shipping");
    // Base UI moves focus into the list a frame after it opens, so wait for it before pressing keys there.
    await waitFor(() => expect(document.activeElement).toBe(highlighted()));
    await user.keyboard("{ArrowDown}");
    expect(highlighted()?.textContent).toBe("Delivered");
    await user.keyboard("{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("{ArrowDown}");
    expect(highlighted()?.textContent).toBe("Canceled");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("canceled");
    const trigger = screen.getByRole("combobox", { name: "Status" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("jumps with Home, End and typeahead, and picks with Space", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Select options={options} onValueChange={onValueChange} aria-label="Status" />);
    await user.tab();
    await user.keyboard("{ArrowUp}");
    const highlighted = () => screen.getAllByRole("option").find((o) => o.hasAttribute("data-highlighted"));
    // Focus enters the list a frame after it opens; keys pressed before that reach the trigger.
    const focusInList = () => waitFor(() => expect(document.activeElement?.getAttribute("role")).toBe("option"));
    await focusInList();
    await user.keyboard("{End}");
    expect(highlighted()?.textContent).toBe("Canceled");
    await user.keyboard("{Home}");
    expect(highlighted()?.textContent).toBe("Paid");
    await user.keyboard("s");
    expect(highlighted()?.textContent).toBe("Shipping");
    await user.keyboard("{Escape}");
    expect(onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Status" })));
    await user.keyboard("{ArrowDown}");
    await focusInList();
    await user.keyboard("{ArrowDown}");
    await user.keyboard(" ");
    expect(onValueChange).toHaveBeenLastCalledWith("shipping");
  });

  it("is skipped by Tab when disabled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Select options={options} disabled aria-label="Off" />
        <button type="button">Next</button>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
  });
});

describe("Select states", () => {
  it("shows a danger border on the trigger inside an invalid Field", () => {
    render(
      <Field invalid>
        <Select options={[{ label: "Paid", value: "paid" }]} aria-label="Status" />
      </Field>,
    );
    const trigger = screen.getByRole("combobox", { name: "Status" });
    expect(trigger.hasAttribute("data-invalid")).toBe(true);
    expect(trigger.className).toContain("data-invalid:border-danger-fg");
  });
});

it("labels the trigger externally and keeps supplementary text out of its value", async () => {
  const user = userEvent.setup();
  render(<><label htmlFor="choice" id="name">Status</label><p id="help">Pick one</p>
    <Select id="choice" aria-labelledby="name" aria-describedby="help" aria-invalid="true"
      options={[{ value: "ready", label: "Ready", description: "Available today", icon: <span>✓</span> }]} /></>);
  const trigger = screen.getByRole("combobox", { name: "Status" });
  expect(trigger.id).toBe("choice");
  expect(trigger.getAttribute("aria-describedby")).toBe("help");
  expect(trigger.getAttribute("aria-invalid")).toBe("true");
  await user.click(trigger);
  await user.click(await screen.findByText("Available today"));
  expect(trigger.textContent).toBe("Ready");
});
