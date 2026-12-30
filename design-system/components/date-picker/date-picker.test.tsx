import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Form } from "@/components/ui/form";

describe("DatePicker keyboard", () => {
  it("opens with Enter on the selected day, picks another with the arrows and Enter, and returns focus", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker aria-label="Ship date" onChange={onChange} />);
    await user.tab();
    // The placeholder is the visible text, so it is part of the name until a date is chosen.
    const trigger = screen.getByRole("button", { name: "Ship date, Pick a date" });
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
        <DatePicker aria-label="Off" placeholder="Off" disabled />
        <DatePicker aria-label="On" placeholder="On" />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "On" }));
  });
});

describe("DatePicker value", () => {
  it("keeps the chosen date when it is pressed again, and clears it with Clear", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker aria-label="Ship date" defaultValue={new Date(2026, 11, 9)} onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Ship date, Dec 9, 2026" });
    await user.click(trigger);
    await user.click(await screen.findByRole("button", { name: /^9, / }));
    expect(trigger.textContent).toBe("Dec 9, 2026");
    expect(onChange).not.toHaveBeenCalled();
    await user.click(trigger);
    await user.click(await screen.findByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    expect(trigger.textContent).toBe("Pick a date");
  });

  it("submits under name, resets with the form, and blocks a required empty date", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { rerender } = render(
      <form aria-label="Order">
        <DatePicker aria-label="Ship date" name="ship" defaultValue={new Date(2026, 11, 9)} />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole("form") as HTMLFormElement;
    await user.click(screen.getByRole("button", { name: /^Ship date/ }));
    await user.click(await screen.findByRole("button", { name: /^10, / }));
    expect(new FormData(form).get("ship")).toBe("2026-12-10");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(new FormData(form).get("ship")).toBe("2026-12-09");

    rerender(
      <Form onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
        <Field name="due">
          <FieldLabel>Due date</FieldLabel>
          <DatePicker required />
          <FieldError match="valueMissing">Pick a due date</FieldError>
        </Field>
        <button>Save</button>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText("Pick a due date")).toBeTruthy();
    const trigger = screen.getByRole("button", { name: "Due date Pick a date" });
    expect(document.activeElement).toBe(trigger);
    expect(screen.getByText("Due date").getAttribute("for")).toBe(trigger.id);
    expect(document.querySelectorAll(`[id="${trigger.id}"]`)).toHaveLength(1);
    await user.click(trigger);
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    await user.click(await screen.findByRole("button", { name: /^15, / }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("names the calendar popup after the field, and follows the page's language", async () => {
    document.documentElement.lang = "ko";
    try {
      render(<DatePicker aria-label="출고일" defaultOpen value={new Date(2026, 11, 9)} />);
      expect(await screen.findByRole("dialog", { name: "출고일" })).toBeTruthy();
      expect(screen.getByRole("button", { name: "출고일, 2026. 12. 9." })).toBeTruthy();
      expect(screen.getByRole("button", { name: /^9, 2026년 12월 9일/ })).toBeTruthy();
    } finally {
      document.documentElement.lang = "";
    }
  });
});

describe("DatePicker year navigation", () => {
  it("jumps to any year from the year list in the caption, and moves a year with Shift+PageDown", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DatePicker aria-label="Date of birth" value={new Date(2026, 11, 9)} onChange={onChange} startMonth={new Date(1930, 0, 1)} endMonth={new Date(2030, 11, 1)} />);
    await user.tab();
    await user.keyboard("{Enter}");
    await screen.findByRole("dialog");
    await waitFor(() => expect(document.activeElement?.textContent).toBe("9"));
    // The year list sits just before the grid in the Tab order, after the month list.
    await user.keyboard("{Shift>}{Tab}{/Shift}");
    const year = screen.getByRole("combobox", { name: "Choose the Year" }) as HTMLSelectElement;
    expect(document.activeElement).toBe(year);
    expect(year.value).toBe("2026");
    expect([...year.options].map((o) => o.value).slice(0, 2)).toEqual(["1930", "1931"]);
    await user.selectOptions(year, "1987");
    expect(screen.getByRole("grid").getAttribute("aria-label")).toBe("December 1987");
    await user.keyboard("{Shift>}{Tab}{/Shift}");
    const month = screen.getByRole("combobox", { name: "Choose the Month" }) as HTMLSelectElement;
    expect(document.activeElement).toBe(month);
    await user.selectOptions(month, "4");
    expect(screen.getByRole("grid").getAttribute("aria-label")).toBe("May 1987");
    await user.tab();
    await user.tab();
    expect(document.activeElement?.closest("[role=grid]")).toBeTruthy();
    await user.keyboard("{Shift>}{PageDown}{/Shift}");
    expect(screen.getByRole("grid").getAttribute("aria-label")).toBe("May 1988");
    await user.keyboard("{Enter}");
    const picked = onChange.mock.lastCall?.[0] as Date;
    expect([picked.getFullYear(), picked.getMonth()]).toEqual([1988, 4]);
  });

  it("keeps the month as text with captionLayout=\"label\"", async () => {
    render(<DatePicker aria-label="Ship date" defaultOpen captionLayout="label" value={new Date(2026, 11, 9)} />);
    await screen.findByRole("dialog");
    expect(screen.queryByRole("combobox", { name: "Choose the Year" })).toBeNull();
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
    const trigger = screen.getByRole("button", { name: "Ship date Pick a date" });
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

describe("DatePicker without a name", () => {
  it("stays out of the values its Form submits", async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="due"><FieldLabel>Due date</FieldLabel><DatePicker defaultValue={new Date(2026, 11, 9)} /></Field>
        <button>Save</button>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({});
  });
});

describe("DatePicker states", () => {
  it("clears a controlled value and waits for the parent to accept a new date", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<DatePicker value={new Date(2026, 11, 9)} />);
    rerender(<DatePicker value={undefined} onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Pick a date" });
    await user.click(trigger);
    await screen.findByRole("dialog");
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^\d+, Today/));
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledWith(expect.any(Date));
    expect(trigger.textContent).toBe("Pick a date");
  });

  it("uses defaultValue only on the first uncontrolled render", () => {
    const { rerender } = render(<DatePicker defaultValue={new Date(2026, 11, 9)} />);
    rerender(<DatePicker defaultValue={new Date(2026, 11, 10)} />);
    expect(screen.getByRole("button", { name: "Dec 9, 2026" })).toBeTruthy();
  });

  it("reports invalid to screen readers and shows the danger border inside an invalid Field", () => {
    // A placeholder the aria-label already says is not repeated.
    const { rerender } = render(<DatePicker aria-label="Ship date" placeholder="Ship date" />);
    const trigger = () => screen.getByRole("button", { name: "Ship date" });
    expect(trigger().hasAttribute("aria-invalid")).toBe(false);
    expect(trigger().className).toContain("in-data-invalid:border-danger-fg");
    rerender(
      <Field invalid>
        <DatePicker aria-label="Ship date" placeholder="Ship date" invalid />
      </Field>,
    );
    expect(trigger().getAttribute("aria-invalid")).toBe("true");
    expect(trigger().hasAttribute("data-invalid")).toBe(true);
  });
});

it("keeps independent trigger, popup and calendar styles", async () => {
  const props = { "aria-label": "Edition", className: "outer", defaultOpen: true,
    classNames: { trigger: "ink", popup: "sheet", calendar: "paper" } };
  const { container } = render(<DatePicker {...props} />);
  expect(container.querySelector("button.outer.ink")).toBeTruthy();
  expect((await screen.findByRole("dialog")).classList.contains("sheet")).toBe(true);
  expect(document.querySelector(".sheet .paper")).toBeTruthy();
});

it("uses the same blocked dates in the popup and native editor", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<DatePicker defaultOpen directInput defaultValue={new Date(2026, 0, 10)}
    minDate={new Date(2026, 0, 9)} isDateDisabled={date => date.getDate() === 11} onChange={onChange} />);
  const apply = await screen.findByRole("button", { name: "Apply" });
  const input = document.querySelector<HTMLInputElement>('input[type="date"]')!;
  for (const day of ["08","11","12"]) {
    input.value = "2026-01-" + day;
    await user.click(apply);
    if (day !== "12") expect(onChange).not.toHaveBeenCalled();
  }
  expect(onChange).toHaveBeenCalledWith(new Date(2026, 0, 12));
});

it("formats the closed date independently of native input", () => {
  render(<DatePicker defaultValue={new Date(2026,11,9)} formatValue={d=>"day "+d.getDate()} />);
  expect(screen.getByText("day 9")).toBeTruthy();
});
