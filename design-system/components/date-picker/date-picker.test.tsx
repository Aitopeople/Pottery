import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";

describe("DatePicker keyboard", () => {
  it("opens with Enter on the selected day, picks another with the arrows and Enter, and returns focus", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker aria-label="Ship date" onChange={onChange} />);
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Ship date" });
    expect(document.activeElement).toBe(trigger);
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog");
    // No value yet: focus lands on today.
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^\d+, Today/));
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onChange).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(trigger.getAttribute("aria-label")).toMatch(/^Ship date, [A-Z][a-z]{2} \d{1,2}, \d{4}$/);
  });

  it("opens with Space on the chosen date and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<DatePicker aria-label="Ship date" value={new Date(2026, 11, 9)} />);
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Ship date, Dec 9, 2026" });
    await user.keyboard(" ");
    await screen.findByRole("dialog");
    await waitFor(() => expect(document.activeElement?.textContent).toBe("9"));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("is skipped by Tab when disabled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <DatePicker aria-label="Off" disabled />
        <DatePicker aria-label="On" />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "On" }));
  });
});

describe("DatePicker in a Field", () => {
  it("takes its name from FieldLabel, adds the chosen date, and opens when the label is clicked", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Field>
        <FieldLabel>Ship date</FieldLabel>
        <DatePicker />
        <FieldDescription>Orders ship on weekdays</FieldDescription>
      </Field>,
    );
    const trigger = screen.getByRole("button", { name: "Ship date" });
    expect(screen.getByText("Ship date").getAttribute("for")).toBe(trigger.id);
    expect(trigger.getAttribute("aria-describedby")).toBe(screen.getByText("Orders ship on weekdays").id);
    await user.click(screen.getByText("Ship date"));
    await screen.findByRole("dialog");
    rerender(
      <Field>
        <FieldLabel>Ship date</FieldLabel>
        <DatePicker value={new Date(2026, 11, 9)} />
        <FieldDescription>Orders ship on weekdays</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("button", { name: "Ship date Dec 9, 2026" })).toBe(trigger);
  });
});

describe("DatePicker states", () => {
  it("reports invalid to screen readers and shows the danger border inside an invalid Field", () => {
    const { rerender } = render(<DatePicker aria-label="Ship date" />);
    const trigger = () => screen.getByRole("button", { name: "Ship date" });
    expect(trigger().hasAttribute("aria-invalid")).toBe(false);
    expect(trigger().className).toContain("in-data-invalid:border-danger-fg");
    rerender(
      <Field invalid>
        <DatePicker aria-label="Ship date" invalid />
      </Field>,
    );
    expect(trigger().getAttribute("aria-invalid")).toBe("true");
    expect(trigger().hasAttribute("data-invalid")).toBe(true);
  });
});
