import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { ko } from "react-day-picker/locale";
import { describe, expect, it, vi } from "vitest";
import { DateRangePicker, parseDateInput, type DateRangeValue } from "@/components/ui/date-range-picker";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { PotteryProvider } from "@/components/ui/pottery-provider";
import { formatRange } from "@/lib/format";

const today = new Date(2026, 11, 9);
const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];
const lastChange = (fn: ReturnType<typeof vi.fn>) => {
  const r = fn.mock.lastCall?.[0] as DateRangeValue | null;
  return r && { from: ymd(r.from), to: ymd(r.to) };
};

async function openPicker(user: ReturnType<typeof userEvent.setup>, name: string | RegExp = /^Order date/) {
  await user.tab();
  const trigger = screen.getByRole("button", { name });
  expect(document.activeElement).toBe(trigger);
  await user.keyboard("{Enter}");
  await screen.findByRole("dialog");
  return trigger;
}

describe("DateRangePicker presets", () => {
  it("discards old dates when the controlled period is reset while open", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<DateRangePicker defaultOpen value={{ from: today, to: today }} onChange={onChange} />);
    const from = (await screen.findByRole("textbox", { name: "Start date" })) as HTMLInputElement;
    expect(from.value).toBe("2026-12-09");
    rerender(<DateRangePicker defaultOpen value={undefined} onChange={onChange} />);
    expect(from.value).toBe("");
    expect((screen.getByRole("textbox", { name: "End date" }) as HTMLInputElement).value).toBe("");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps an explicitly empty controlled period until the parent accepts the selection", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<DateRangePicker value={{ from: today, to: today }} />);
    rerender(<DateRangePicker value={undefined} presets="default" today={today} onChange={onChange} />);
    const trigger = await openPicker(user, "Pick a period");
    await user.click(screen.getByRole("button", { name: "Today" }));
    expect(onChange).toHaveBeenCalledWith({ from: today, to: today });
    expect(trigger.textContent).toBe("Pick a period");
  });

  it("opens on the first preset, picks one with Tab and Enter, closes and returns focus", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangePicker aria-label="Order date" today={today} presets="default" onChange={onChange} />);
    const trigger = await openPicker(user);
    const presets = screen.getByRole("group", { name: "Quick periods" });
    expect([...presets.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Today", "Yesterday", "Last 7 days", "Last 30 days", "This month", "Last month"]);
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Today"));
    await user.tab();
    await user.tab();
    expect(document.activeElement?.textContent).toBe("Last 7 days");
    await user.keyboard("{Enter}");
    expect(lastChange(onChange)).toEqual({ from: [2026, 12, 3], to: [2026, 12, 9] });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    // Intl puts thin spaces around the dash.
    expect(trigger.getAttribute("aria-label")?.replace(/\s/g, " ")).toBe("Order date, Dec 3 – 9, 2026");
  });

  it("computes each default preset from today, and marks the chosen one pressed", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangePicker aria-label="Order date" today={today} presets="default" onChange={onChange} defaultOpen />);
    const pick = async (name: string) => {
      if (!screen.queryByRole("dialog")) await user.click(screen.getByRole("button", { name: /^Order date/ }));
      await user.click(await screen.findByRole("button", { name }));
      // Wait for the popover to finish closing, or the next pick finds the closing one.
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      return lastChange(onChange);
    };
    expect(await pick("Today")).toEqual({ from: [2026, 12, 9], to: [2026, 12, 9] });
    expect(await pick("Yesterday")).toEqual({ from: [2026, 12, 8], to: [2026, 12, 8] });
    expect(await pick("Last 30 days")).toEqual({ from: [2026, 11, 10], to: [2026, 12, 9] });
    expect(await pick("This month")).toEqual({ from: [2026, 12, 1], to: [2026, 12, 9] });
    expect(await pick("Last month")).toEqual({ from: [2026, 11, 1], to: [2026, 11, 30] });
    await user.click(screen.getByRole("button", { name: /^Order date/ }));
    expect((await screen.findByRole("button", { name: "Last month" })).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Today" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("takes a list of its own", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const presets = [{ label: "First half", range: (t: Date) => ({ from: new Date(t.getFullYear(), t.getMonth(), 1), to: new Date(t.getFullYear(), t.getMonth(), 15) }) }];
    render(<DateRangePicker aria-label="Order date" today={today} presets={presets} onChange={onChange} defaultOpen />);
    await user.click(await screen.findByRole("button", { name: "First half" }));
    expect(lastChange(onChange)).toEqual({ from: [2026, 12, 1], to: [2026, 12, 15] });
  });
});

describe("DateRangePicker typed dates", () => {
  it("reads the dates typed in the inputs and applies them with Enter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangePicker aria-label="Order date" today={today} onChange={onChange} />);
    await openPicker(user);
    // Without presets the start date input comes first.
    const from = screen.getByRole("textbox", { name: "Start date" });
    await waitFor(() => expect(document.activeElement).toBe(from));
    await user.keyboard("2026.11.1");
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "End date" }));
    // The start shows in the calendar as soon as it is read.
    expect(screen.getByRole("grid").getAttribute("aria-label")).toBe("November 2026");
    await user.keyboard("20261130{Enter}");
    expect(lastChange(onChange)).toEqual({ from: [2026, 11, 1], to: [2026, 11, 30] });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("says what is wrong with a date that is not one, or an end before the start, and keeps the period", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangePicker aria-label="Order date" today={today} onChange={onChange} defaultValue={{ from: new Date(2026, 11, 3), to: today }} />);
    await openPicker(user);
    const from = screen.getByRole("textbox", { name: "Start date" }) as HTMLInputElement;
    const to = screen.getByRole("textbox", { name: "End date" }) as HTMLInputElement;
    expect([from.value, to.value]).toEqual(["2026-12-03", "2026-12-09"]);
    await user.clear(from);
    await user.keyboard("2026-02-30{Enter}");
    expect(from.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Enter a date like 2026-12-09").id).toBe(from.getAttribute("aria-describedby"));
    await user.clear(from);
    await user.keyboard("2026-12-05");
    await user.click(to);
    await user.clear(to);
    await user.keyboard("2026-12-01{Enter}");
    expect(to.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("The end date is before the start date")).toBeTruthy();
    expect(from.hasAttribute("aria-invalid")).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("does not apply on the Enter that commits an IME composition", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangePicker aria-label="Order date" today={today} onChange={onChange} />);
    await openPicker(user);
    const from = screen.getByRole("textbox", { name: "Start date" });
    await user.keyboard("2026-11-01");
    await user.tab();
    await user.keyboard("2026-11-30");
    const to = screen.getByRole("textbox", { name: "End date" });
    fireEvent.keyDown(to, { key: "Enter", isComposing: true });
    fireEvent.keyDown(to, { key: "Enter", keyCode: 229 });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(from).toBeTruthy();
  });

  it("leaves the period as it was when closed with Escape", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangePicker aria-label="Order date" today={today} onChange={onChange} />);
    await openPicker(user);
    await user.keyboard("2026-11-01");
    await user.tab();
    await user.keyboard("2026-11-30{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("DateRangePicker unfinished input", () => {
  it("stays open once to say what is missing, then lets go", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <DateRangePicker aria-label="Order date" today={today} onChange={onChange} />
        <p>Outside</p>
      </>,
    );
    await openPicker(user);
    await user.keyboard("2026-11-01");
    await user.click(screen.getByText("Outside"));
    const to = screen.getByRole("textbox", { name: "End date" });
    expect(screen.getByText("Enter an end date too").id).toBe(to.getAttribute("aria-describedby"));
    await waitFor(() => expect(document.activeElement).toBe(to));
    await user.keyboard("2026-13-01");
    await user.click(screen.getByText("Outside"));
    expect(screen.getByText("Enter a date like 2026-12-09")).toBeTruthy();
    // Nothing was corrected: the second press outside closes it.
    await user.click(screen.getByText("Outside"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("refuses a typed date outside startMonth and endMonth", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangePicker aria-label="Order date" today={today} startMonth={new Date(2026, 0, 1)} endMonth={new Date(2026, 11, 1)} onChange={onChange} />);
    await openPicker(user);
    const to = screen.getByRole("textbox", { name: "End date" });
    await user.keyboard("2026-12-01");
    await user.tab();
    await user.keyboard("2030-01-01{Enter}");
    expect(screen.getByText("This date is outside the period you can pick").id).toBe(to.getAttribute("aria-describedby"));
    expect(onChange).not.toHaveBeenCalled();
    await user.clear(to);
    await user.keyboard("2026-12-31{Enter}");
    expect(lastChange(onChange)).toEqual({ from: [2026, 12, 1], to: [2026, 12, 31] });
  });
});

describe("DateRangePicker in a form", () => {
  it("submits both dates, resets with the form, and blocks a required empty period", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { rerender } = render(
      <form aria-label="Orders">
        <DateRangePicker aria-label="Order date" fromName="from" toName="to" today={today} presets="default" defaultValue={{ from: new Date(2026, 11, 1), to: today }} />
        <button type="reset">Reset</button>
      </form>,
    );
    const values = () => Object.fromEntries(new FormData(screen.getByRole("form") as HTMLFormElement));
    await user.click(screen.getByRole("button", { name: /^Order date/ }));
    await user.click(await screen.findByRole("button", { name: "Yesterday" }));
    expect(values()).toEqual({ from: "2026-12-08", to: "2026-12-08" });
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(values()).toEqual({ from: "2026-12-01", to: "2026-12-09" });

    rerender(
      <Form onSubmit={onSubmit}>
        <Field name="period">
          <FieldLabel>Period</FieldLabel>
          <DateRangePicker required today={today} />
          <FieldError match="valueMissing">Pick a period first</FieldError>
        </Field>
        <button>Save</button>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText("Pick a period first")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Period Pick a period" }));
  });

  it("takes today from the provider's time zone, and names its popup", async () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 22, 16, 30), toFake: ["Date"] });
    try {
      const onChange = vi.fn();
      render(
        <PotteryProvider locale="ko" timeZone="Asia/Seoul">
          <DateRangePicker aria-label="주문일" defaultOpen presets="default" onChange={onChange} />
        </PotteryProvider>,
      );
      await screen.findByRole("dialog", { name: "주문일" });
      fireEvent.click(screen.getByRole("button", { name: "오늘" }));
      expect(lastChange(onChange)).toEqual({ from: [2026, 12, 23], to: [2026, 12, 23] });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("DateRangePicker calendar", () => {
  it("starts a period on the first day pressed and ends it on the second, in either order", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangePicker aria-label="Order date" today={today} onChange={onChange} />);
    await openPicker(user);
    // From the start input: the end input, the previous and next month buttons, the month and year lists, then the grid on today.
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(document.activeElement?.textContent).toBe("9");
    await user.keyboard("{Enter}");
    expect((screen.getByRole("textbox", { name: "Start date" }) as HTMLInputElement).value).toBe("2026-12-09");
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}{Enter}");
    expect(lastChange(onChange)).toEqual({ from: [2026, 12, 6], to: [2026, 12, 9] });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("clears the period", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangePicker aria-label="Order date" today={today} defaultValue={{ from: today, to: today }} onChange={onChange} defaultOpen />);
    await user.click(await screen.findByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("button", { name: "Order date, Pick a period" }).textContent).toBe("Pick a period");
  });
});

describe("DateRangePicker basis", () => {
  it("puts the basis list before the period and changes it from the keyboard", async () => {
    function WithBasis({ onBasis }: { onBasis: (v: string) => void }) {
      const [basis, setBasis] = React.useState("ordered");
      return (
        <DateRangePicker
          aria-label="Period"
          today={today}
          basis={{
            options: [
              { value: "ordered", label: "Order date" },
              { value: "paid", label: "Payment date" },
            ],
            value: basis,
            onChange: (v) => {
              setBasis(v);
              onBasis(v);
            },
          }}
        />
      );
    }
    const user = userEvent.setup();
    const onBasis = vi.fn();
    render(<WithBasis onBasis={onBasis} />);
    await user.tab();
    const basis = screen.getByRole("combobox", { name: "Date basis" });
    expect(document.activeElement).toBe(basis);
    await user.keyboard("{ArrowDown}");
    await screen.findByRole("listbox");
    // Base UI moves focus into the list a frame after it opens (as in select.test.tsx).
    const highlighted = () => screen.getAllByRole("option").find((o) => o.hasAttribute("data-highlighted"));
    await waitFor(() => expect(document.activeElement).toBe(highlighted()));
    expect(highlighted()?.textContent).toBe("Order date");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onBasis).toHaveBeenLastCalledWith("paid");
    // Closing gives focus back to the basis trigger a frame later too; Tab before that starts from <body>.
    await waitFor(() => expect(document.activeElement).toBe(basis));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Period, Pick a period" }));
  });
});

describe("DateRangePicker trigger", () => {
  it("writes the period through @/lib/format in the calendar's language", () => {
    render(<DateRangePicker aria-label="주문일" locale={ko} defaultValue={{ from: new Date(2026, 11, 3), to: today }} />);
    const text = screen.getByRole("button", { name: /^주문일/ }).textContent;
    expect(text).toBe(formatRange(new Date(2026, 11, 3), today, { locale: "ko" }));
    expect(text).toMatch(/^2026\. 12\. 3\. ~ /);
  });

  it("takes its name from FieldLabel and is skipped by Tab when disabled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <DateRangePicker aria-label="Off" disabled />
        <Field>
          <FieldLabel>Order date</FieldLabel>
          <DateRangePicker defaultValue={{ from: today, to: today }} />
        </Field>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Order date Dec 9, 2026" }));
  });
});

describe("DateRangePicker in a Field", () => {
  it("is described by the Field and is the control its label points at", () => {
    render(<Field><FieldLabel>Order date</FieldLabel><DateRangePicker fromName="from" /><FieldDescription>Orders placed in this period</FieldDescription></Field>);
    const trigger = screen.getByRole("button", { name: /^Order date/ });
    expect(screen.getByText("Order date").getAttribute("for")).toBe(trigger.id);
    expect(trigger.getAttribute("aria-describedby")).toBe(screen.getByText("Orders placed in this period").id);
    expect(document.querySelectorAll(`[id="${trigger.id}"]`)).toHaveLength(1);
  });
});

describe("parseDateInput", () => {
  it("reads hyphens, dots, slashes and eight digits, and refuses a day that does not exist", () => {
    for (const text of ["2026-12-09", "2026.12.9", "2026. 12. 9.", "2026/12/09", "20261209"]) expect(ymd(parseDateInput(text)!)).toEqual([2026, 12, 9]);
    expect(parseDateInput("2026-02-29")).toBeNull();
    expect(parseDateInput("12/09/2026")).toBeNull();
    expect(parseDateInput(" ")).toBeUndefined();
  });
});

it("holds presets to the typed month bounds before changing form values", async () => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  const { container } = render(<form><DateRangePicker defaultOpen startMonth={today} endMonth={today}
    today={today} fromName="from" toName="to" onChange={onChange} presets="default" /></form>);
  const fields = () => Object.fromEntries(new FormData(container.querySelector("form")!));
  const previous = await screen.findByRole("button", { name: "Last month" });
  const empty = fields();
  await user.click(previous);
  expect(onChange).not.toHaveBeenCalled();
  expect(fields()).toEqual(empty);
  expect(previous.hasAttribute("disabled")).toBe(true);
  await user.click(screen.getByRole("button", { name: "This month" }));
  expect(fields()).toMatchObject({ from: "2026-12-01", to: "2026-12-09" });
});

it("rejects custom presets with missing calendar days, reversed dates or an out-of-bounds end", async () => {
  render(<DateRangePicker defaultOpen today={today} endMonth={today} presets={[
    { label: "Reverse", range: () => ({ from: today, to: new Date(2026, 11, 1) }) },
    { label: "Invalid", range: () => ({ from: new Date(NaN), to: today }) },
    { label: "Next", range: () => ({ from: today, to: new Date(2027, 0, 1) }) },
  ]} />);
  for (const name of ["Reverse", "Invalid", "Next"]) {
    expect((await screen.findByRole("button", { name })).hasAttribute("disabled")).toBe(true);
  }
});

it("keeps independent trigger, popup and calendar styles when the basis changes", async () => {
  const props = { "aria-label": "Edition", className: "outer", defaultOpen: true,
    classNames: { trigger: "ink", popup: "sheet", calendar: "paper" } };
  const { container, rerender } = render(<DateRangePicker {...props} />);
  expect(container.querySelector("button.outer.ink")).toBeTruthy();
  expect((await screen.findByRole("dialog")).classList.contains("sheet")).toBe(true);
  expect(document.querySelector(".sheet .paper")).toBeTruthy();
  rerender(<DateRangePicker {...props} basis={{ options: [{ value: "a", label: "A" }], value: "a", onChange: vi.fn() }} />);
  expect(container.querySelector("div.outer button.ink")).toBeTruthy();
  expect(container.querySelector("button.outer")).toBeNull();
});

it("uses product constraints for presets and typed ranges", async () => {
  const onChange = vi.fn();
  render(<DateRangePicker defaultOpen today={today} minDate={new Date(2026,11,5)}
    presets="default" validateRange={r => +r.to === +r.from ? "Choose a longer stay" : undefined} onChange={onChange} />);
  expect((await screen.findByRole("button", { name: "Today" })).hasAttribute("disabled")).toBe(true);
  const fields = screen.getAllByRole("textbox");
  for (const input of fields.slice(0,2)) fireEvent.change(input, { target:{value:"2026-12-07"} });
  fireEvent.keyDown(fields[1], { key:"Enter" });
  expect(screen.getByText("Choose a longer stay")).toBeTruthy();
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.change(fields[1], { target:{value:"2026-12-08"} });
  fireEvent.keyDown(fields[1], { key:"Enter" });
  expect(onChange).toHaveBeenCalledTimes(1);
});

it("can prevent a preset crossing an unavailable day", async () => {
  render(<DateRangePicker defaultOpen today={today} presets="default" excludeDisabled
    isDateDisabled={d => d.getDate() === 6} />);
  expect((await screen.findByRole("button", {name:"Last 7 days"})).hasAttribute("disabled")).toBe(true);
});

it("discards typed dates on outside dismissal when explicit confirmation is requested", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<><DateRangePicker aria-label="Order date" today={today} onChange={onChange} commitOnDismiss={false} /><p>Outside</p></>);
  await openPicker(user);
  await user.keyboard("2026-11-01");
  await user.tab();
  await user.keyboard("2026-11-30");
  await user.click(screen.getByText("Outside"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(onChange).not.toHaveBeenCalled();
});

it("parses custom drafts while keeping calendar submission values", async () => {
  const change=vi.fn();
  render(<DateRangePicker defaultOpen defaultValue={{from:today,to:today}} onChange={change}
    inputFormat={{format:d=>"day "+d.getDate(),parse:s=>s==="day 8"?new Date(2026,11,8):s==="day 9"?today:null,placeholder:"day",inputMode:"text"}}/>);
  const start=await screen.findByRole("textbox",{name:"Start date"});
  expect((start as HTMLInputElement).value).toBe("day 9");
  fireEvent.change(start,{target:{value:"day 8"}});
  fireEvent.keyDown(start,{key:"Enter"});
  await waitFor(()=>expect(lastChange(change)?.from).toEqual([2026,12,8]));
});
