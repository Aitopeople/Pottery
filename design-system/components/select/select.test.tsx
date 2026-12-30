import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { PotteryProvider } from "@/components/ui/pottery-provider";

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

  it("leaves Base UI's focus guards as they are when opened on mount, and tabs on after Escape", async () => {
    const user = userEvent.setup();
    render(<><Select options={options} aria-label="Status" defaultOpen /><button>After</button></>);
    await screen.findByRole("listbox");
    const guards = document.querySelectorAll("[data-base-ui-focus-guard]");
    expect(guards.length).toBeGreaterThan(0);
    for (const guard of guards) expect(guard.matches('[tabindex="0"][aria-hidden="true"]')).toBe(true);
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
  // By role: Base UI mounts the list hidden on focus, before the click has opened it.
  await user.click(await screen.findByRole("option", { name: /Available today/ }));
  expect(trigger.textContent).toBe("Ready");
});

it("shows a danger border for aria-invalid, and a dashed one in forced colors, as Input does", () => {
  render(<Select options={options} aria-label="Status" aria-invalid />);
  const classes = screen.getByRole("combobox", { name: "Status" }).classList;
  for (const cls of ["aria-invalid:border-danger-fg", "forced-colors:aria-invalid:border-dashed", "forced-colors:data-invalid:border-dashed"]) {
    expect(classes.contains(cls)).toBe(true);
  }
});

describe("Select in a form", () => {
  it("stops the submit while a required one is empty, with Korean built-in text on a Korean page", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const form = (value: string | null) => (
      <PotteryProvider locale="ko">
        <form onSubmit={onSubmit}>
          <Select options={[{ label: "완료", value: "done" }]} value={value} name="status" required aria-label="상태" />
          <button>저장</button>
        </form>
      </PotteryProvider>
    );
    const { rerender } = render(form(null));
    expect(screen.getByRole("combobox", { name: "상태" }).textContent).toBe("선택");
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onSubmit).not.toHaveBeenCalled();
    rerender(form("done"));
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});

it("exposes portal slots without requiring descendant selectors", async () => {
  render(<Select options={options} aria-label="Choice" unstyled defaultOpen classNames={{ popup: "surface", item: "choice" }} />);
  const [option] = await screen.findAllByRole("option");
  expect(option.className).toBe("choice");
  expect(option.closest(".surface")).toBeTruthy();
});

it("lets the caller draw both icons without losing keyboard selection or the trigger name", async () => {
  const user = userEvent.setup();
  render(<Select aria-label="Ink" unstyled triggerIcon="+" itemIndicator="*" defaultValue="a"
    options={[{ label: "Blue", value: "a" }, { label: "Red", value: "b" }]} />);
  await user.tab();
  const trigger = screen.getByRole("combobox", { name: "Ink" });
  expect(document.activeElement).toBe(trigger);
  expect(trigger.textContent).toContain("+");
  await user.keyboard("{Enter}");
  expect(await screen.findByText("*")).toBeTruthy();
  // The option indicator mounts before the list receives keyboard focus.
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("option", { selected: true })));
  await user.keyboard("{ArrowDown}");
  expect(document.activeElement?.textContent).toContain("Red");
  await user.keyboard("{Enter}");
  await waitFor(() => expect(trigger.textContent).toContain("Red"));
});

it("uses an independent trigger label when remote choices change", () => {
  const field = (items: typeof options) => <Select options={items} value="paid" aria-label="Status"
    renderValue={(value, option) => option?.label ?? "Saved " + value} />;
  const view = render(field(options));
  expect(screen.getByRole("combobox").textContent).toContain("Paid");
  view.rerender(field([]));
  expect(screen.getByRole("combobox").textContent).toContain("Saved paid");
});
