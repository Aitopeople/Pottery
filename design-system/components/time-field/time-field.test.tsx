import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { TimeField } from "@/components/ui/time-field";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Form } from "@/components/ui/form";

const part = (name: string) => screen.getByRole("spinbutton", { name });
const shown = () => screen.getAllByRole("spinbutton").map((s) => s.textContent).join(" ");

describe("TimeField keyboard", () => {
  it("types a time part by part on a 12-hour clock, moving on by itself, and reports it as HH:mm", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimeField aria-label="Pickup time" locale="en" onChange={onChange} />);
    await user.tab();
    expect(document.activeElement).toBe(part("Hour"));
    // "9" cannot start a two-digit hour on a 12-hour clock, so it moves on to the minute.
    await user.keyboard("9");
    expect(document.activeElement).toBe(part("Minute"));
    await user.keyboard("05");
    expect(document.activeElement).toBe(part("AM/PM"));
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard("p");
    expect(onChange).toHaveBeenLastCalledWith("21:05");
    expect(shown()).toBe("9 05 PM");
  });

  it("waits for a second digit when one could follow, and starts again when it doesn't fit", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimeField aria-label="Pickup time" locale="en" hourCycle={24} onChange={onChange} />);
    await user.tab();
    await user.keyboard("1");
    expect(document.activeElement).toBe(part("Hour"));
    await user.keyboard("8");
    expect(document.activeElement).toBe(part("Minute"));
    await user.keyboard("7");
    expect(onChange).toHaveBeenLastCalledWith("18:07");
    await user.keyboard("{Shift>}{Tab}{/Shift}29");
    // "29" is no hour: the 9 is read as a new hour.
    expect(onChange).toHaveBeenLastCalledWith("09:07");
  });

  it("steps with the arrow keys, wrapping round, and moves minutes by minuteStep", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimeField aria-label="Pickup time" locale="en" hourCycle={24} minuteStep={15} defaultValue="23:45" onChange={onChange} />);
    await user.tab();
    await user.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith("00:45");
    await user.keyboard("{ArrowRight}{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith("00:00");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(onChange).toHaveBeenLastCalledWith("00:30");
    expect(part("Minute").getAttribute("aria-valuemax")).toBe("45");
    // A typed minute is rounded down to the step.
    await user.keyboard("{Backspace}52");
    expect(onChange).toHaveBeenLastCalledWith("00:45");
    await user.keyboard("{End}");
    expect(part("Minute").getAttribute("aria-valuenow")).toBe("45");
    await user.keyboard("{Home}");
    expect(onChange).toHaveBeenLastCalledWith("00:00");
  });

  it("clears a part with Backspace, reporting null, and goes back a part from an empty one", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimeField aria-label="Pickup time" locale="en" defaultValue="14:30" onChange={onChange} />);
    expect(shown()).toBe("2 30 PM");
    await user.tab();
    await user.keyboard("{ArrowRight}{Backspace}");
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(part("Minute").getAttribute("aria-valuetext")).toBe("Empty");
    await user.keyboard("{Backspace}");
    expect(document.activeElement).toBe(part("Hour"));
    await user.keyboard("{ArrowRight}{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith("14:00");
  });

  it("switches AM and PM with the arrow keys and with A and P on any keyboard layout", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimeField aria-label="Pickup time" locale="en" defaultValue="09:00" onChange={onChange} />);
    await user.click(part("AM/PM"));
    await user.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenLastCalledWith("21:00");
    // The A key with a Korean layout on sends "ㅁ".
    fireEvent.keyDown(part("AM/PM"), { key: "ㅁ", code: "KeyA" });
    expect(onChange).toHaveBeenLastCalledWith("09:00");
  });

  it("is one Tab stop per part, and is skipped when disabled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <TimeField aria-label="Off" locale="en" disabled />
        <TimeField aria-label="On" locale="en" hourCycle={24} />
      </>,
    );
    await user.tab();
    expect(document.activeElement?.closest("[role=group]")?.getAttribute("aria-label")).toBe("On");
    await user.tab();
    expect(document.activeElement).toBe(screen.getAllByRole("spinbutton", { name: "Minute" })[1]);
  });
});

describe("TimeField clock", () => {
  it("can set and clear a stepped time with a pointer, without key events", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<form aria-label="Schedule"><Field><FieldLabel>Start</FieldLabel>
      <TimeField name="start" locale="ko" minuteStep={15} onChange={onChange} />
    </Field></form>);
    const form = screen.getByRole("form") as HTMLFormElement;
    const open = screen.getByRole("button", { name: "시간 선택" });
    await user.click(open);
    for (const [partName, option] of [["오전/오후", "오후"], ["시", "9"], ["분", "45"]]) {
      await user.click(await screen.findByRole("combobox", { name: partName }));
      await user.click(await screen.findByRole("option", { name: option }));
    }
    expect(onChange).toHaveBeenLastCalledWith("21:45");
    expect(new FormData(form).get("start")).toBe("21:45");
    await user.click(screen.getByRole("combobox", { name: "분" }));
    const empty = await screen.findByRole("option", { name: "비어 있음" });
    expect(screen.queryByRole("option", { name: "46" })).toBeNull();
    await user.click(empty);
    expect(onChange).toHaveBeenLastCalledWith(null);
    await user.click(screen.getByRole("button", { name: "완료" }));
    await waitFor(() => expect(document.activeElement).toBe(open));
  });

  it("follows the language: AM/PM first in Korean, last in English, none on a 24-hour clock", () => {
    const { rerender } = render(<TimeField aria-label="Pickup time" locale="ko" defaultValue="21:05" labels={{ am: "오전", pm: "오후" }} />);
    expect(shown()).toBe("오후 9 05");
    rerender(<TimeField aria-label="Pickup time" locale="en" defaultValue="21:05" />);
    expect(shown()).toBe("9 05 PM");
    // Changing the clock keeps the time.
    rerender(<TimeField aria-label="Pickup time" locale="en" hourCycle={24} defaultValue="21:05" />);
    expect(shown()).toBe("21 05");
  });

  it("follows a controlled value, and submits HH:mm under name", async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = React.useState<string | null>("08:00");
      return (
        <form aria-label="Pickup">
          <TimeField aria-label="Pickup time" locale="en" hourCycle={24} name="pickup" value={value} onChange={setValue} />
          <button type="button" onClick={() => setValue("17:30")}>
            Late pickup
          </button>
        </form>
      );
    }
    render(<Controlled />);
    const form = screen.getByRole("form", { name: "Pickup" }) as HTMLFormElement;
    expect(new FormData(form).get("pickup")).toBe("08:00");
    await user.click(screen.getByRole("button", { name: "Late pickup" }));
    expect(shown()).toBe("17 30");
    expect(new FormData(form).get("pickup")).toBe("17:30");
  });
});

describe("TimeField in a form", () => {
  it("goes back to its default value when the form is reset", async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="Pickup">
        <TimeField aria-label="Pickup time" locale="en" name="pickup" defaultValue="14:30" />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole("form") as HTMLFormElement;
    screen.getByRole("spinbutton", { name: "Hour" }).focus();
    await user.keyboard("9");
    expect(new FormData(form).get("pickup")).toBe("21:30");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(new FormData(form).get("pickup")).toBe("14:30");
    expect(shown()).toBe("2 30 PM");
  });

  it("blocks a required empty time and sends focus to the first empty part", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Form onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
        <Field name="pickup">
          <FieldLabel>Pickup time</FieldLabel>
          <TimeField locale="en" required />
          <FieldError match="valueMissing">Enter a pickup time</FieldError>
        </Field>
        <button>Save</button>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText("Enter a pickup time")).toBeTruthy();
    const hour = screen.getByRole("spinbutton", { name: "Hour" });
    expect(document.activeElement).toBe(hour);
    expect(hour.getAttribute("aria-required")).toBe("true");
    await user.keyboard("930p");
    await waitFor(() => expect(screen.queryByText("Enter a pickup time")).toBeNull());
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe("TimeField in a Field", () => {
  it("focuses the first empty part when its label is pressed", async () => {
    const user = userEvent.setup();
    render(
      <Field>
        <FieldLabel>Pickup time</FieldLabel>
        <TimeField locale="en" />
      </Field>,
    );
    await user.click(screen.getByText("Pickup time"));
    expect(document.activeElement).toBe(screen.getByRole("spinbutton", { name: "Hour" }));
  });

  it("is named by FieldLabel and described by FieldDescription", () => {
    render(
      <Field>
        <FieldLabel>Pickup time</FieldLabel>
        <TimeField locale="en" />
        <FieldDescription>Between 9 AM and 6 PM</FieldDescription>
      </Field>,
    );
    const group = screen.getByRole("group", { name: "Pickup time" });
    expect(group.getAttribute("aria-describedby")).toBe(screen.getByText("Between 9 AM and 6 PM").id);
  });
});

it("can preserve a typed minute while using a 15 minute step", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<TimeField locale="en" hourCycle={24} minuteStep={15} minuteRounding="preserve" defaultValue="09:00" onChange={onChange} />);
  part("Minute").focus();
  await user.keyboard("59");
  expect(onChange).toHaveBeenLastCalledWith("09:59");
  expect(part("Minute").getAttribute("aria-valuemax")).toBe("59");
});
