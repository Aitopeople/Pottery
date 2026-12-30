import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Stepper } from "@/components/ui/stepper";

describe("Stepper semantics", () => {
  it("reads a completed step as a word, not a check glyph", () => {
    render(<Stepper steps={["Received", "Packed", "Shipped"]} current={1} labels={{ complete: "완료" }} />);
    const [done, current] = screen.getAllByRole("listitem");
    expect(done.textContent).toBe("완료,Received");
    expect(done.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(current.getAttribute("aria-current")).toBe("step");
    expect(current.textContent).toBe("2Packed");
  });
});

describe("Stepper step that needs another look", () => {
  const steps = [{ label: "Business details", state: "error" as const }, "Payout account", "Review"];

  it("shows an exclamation mark for the check and says so in visible words", () => {
    render(<Stepper steps={steps} current={2} />);
    const [flagged, done] = screen.getAllByRole("listitem");
    expect(flagged.textContent).toBe("Business details, Needs attention");
    expect(flagged.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    // Visible text, not a screen-reader-only word like "Completed,".
    expect(screen.getByText("Needs attention").className).not.toContain("sr-only");
    expect(done.textContent).toBe("Completed,Payout account");
  });

  it("takes the words from labels.error", () => {
    render(<Stepper steps={steps} current={2} labels={{ error: "확인 필요" }} />);
    expect(screen.getAllByRole("listitem")[0].textContent).toBe("Business details, 확인 필요");
  });

  it("ignores the state on the current step and on later ones", () => {
    const { rerender } = render(<Stepper steps={steps} current={0} />);
    expect(screen.getAllByRole("listitem")[0].textContent).toBe("1Business details");
    rerender(<Stepper steps={["Start", ...steps]} current={0} />);
    expect(screen.getAllByRole("listitem")[1].textContent).toBe("2Business details");
    expect(screen.queryByText("Needs attention")).toBeNull();
  });
});

describe("Stepper keyboard", () => {
  const steps = ["Business details", { label: "Payout account", state: "error" as const }, "Schedule", "Review"];

  it("holds nothing to focus without onStepSelect", async () => {
    const user = userEvent.setup();
    render(<Stepper steps={steps} current={2} />);
    expect(screen.queryByRole("button")).toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });

  it("reaches the finished steps with Tab, and never the current or a later one", async () => {
    const user = userEvent.setup();
    render(<Stepper steps={steps} current={2} onStepSelect={vi.fn()} />);
    expect(screen.getAllByRole("button")).toHaveLength(2);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Completed,\s*Business details$/ }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Payout account\s*,\s*Needs attention$/ }));
    await user.tab();
    expect(document.activeElement).toBe(document.body);
    expect(screen.getAllByRole("listitem")[2].getAttribute("aria-current")).toBe("step");
  });

  it("calls onStepSelect with the step's index on Enter and on Space", async () => {
    const user = userEvent.setup();
    const onStepSelect = vi.fn();
    render(<Stepper steps={steps} current={2} onStepSelect={onStepSelect} />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onStepSelect).toHaveBeenLastCalledWith(0);
    await user.tab();
    await user.keyboard(" ");
    expect(onStepSelect).toHaveBeenLastCalledWith(1);
    expect(onStepSelect).toHaveBeenCalledTimes(2);
  });
});

it("keeps vertical steps and local label styling at every width", () => {
  render(<Stepper steps={["Choose", "Finish"]} current={0} direction="vertical" classNames={{ label: "text-center" }} />);
  expect(screen.getByRole("list").className).not.toContain("flex-row");
  expect(screen.getByText("Choose").classList.contains("text-center")).toBe(true);
});

it("restores focus to the requested step unless the caller already moved focus", async () => {
  const user = userEvent.setup();
  const view = (current: number) => <><Stepper steps={["A", "B", "C"]} current={current} onStepSelect={() => {}} /><input /></>;
  const { rerender } = render(view(2));
  await user.tab();
  await user.keyboard("{Enter}");
  rerender(view(0));
  expect(document.activeElement).toBe(screen.getAllByRole("listitem")[0]);
  rerender(view(2));
  await user.click(screen.getAllByRole("button")[0]);
  screen.getByRole("textbox").focus();
  rerender(view(0));
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
});

it("supports non-linear steps with independent current errors and disabled states", () => {
  render(<Stepper navigation="all" current={0} steps={[{label:"Start",error:"Missing"}, {label:"Later",completed:true},{label:"Locked",disabled:true}]}
    onStepSelect={() => {}} />);
  expect(screen.getByText("Missing")).toBeTruthy();
  expect(screen.getAllByRole("button")).toHaveLength(1);
  expect(screen.getByRole("button").textContent).toContain("Later");
});
