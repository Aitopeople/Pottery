import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DatePicker } from "@/components/ui/date-picker";
import { Field } from "@/components/ui/field";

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
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Today/));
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
