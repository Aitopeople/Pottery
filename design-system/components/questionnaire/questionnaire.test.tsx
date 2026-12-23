import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Questionnaire } from "@/components/ui/questionnaire";

const options = ["고객에게 지연 안내", "다른 센터로 재배정", "그대로 두기"];

describe("Questionnaire keyboard", () => {
  it("answers with Enter on an option, then locks the others", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    render(<Questionnaire question="지연 주문 4건을 어떻게 처리할까?" options={options} onAnswer={onAnswer} />);
    await user.tab();
    await user.tab();
    const chosen = screen.getByRole("button", { name: "다른 센터로 재배정" });
    expect(document.activeElement).toBe(chosen);
    await user.keyboard("{Enter}");

    expect(onAnswer).toHaveBeenCalledWith("다른 센터로 재배정");
    expect(chosen.getAttribute("aria-pressed")).toBe("true");
    expect(document.activeElement).toBe(chosen);
    for (const other of [options[0], options[2]]) {
      expect(screen.getByRole("button", { name: other }).hasAttribute("disabled")).toBe(true);
    }
    expect(screen.queryByRole("textbox", { name: "Write your own answer" })).toBeNull();
  });

  it("answers with Space on an option", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    render(<Questionnaire question="지연 주문 4건을 어떻게 처리할까?" options={options} onAnswer={onAnswer} />);
    await user.tab();
    await user.keyboard(" ");
    expect(onAnswer).toHaveBeenCalledWith("고객에게 지연 안내");
  });

  it("tabs past the options to the text field and submits a typed answer with Enter", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn();
    render(<Questionnaire question="지연 주문 4건을 어떻게 처리할까?" options={options} onAnswer={onAnswer} />);
    for (let i = 0; i < options.length + 1; i++) await user.tab();
    const field = screen.getByRole("textbox", { name: "Write your own answer" });
    expect(document.activeElement).toBe(field);

    await user.keyboard("   {Enter}");
    expect(onAnswer).not.toHaveBeenCalled();

    await user.keyboard("  내일 다시 확인 {Enter}");
    expect(onAnswer).toHaveBeenCalledWith("내일 다시 확인");
    expect(screen.queryByRole("textbox", { name: "Write your own answer" })).toBeNull();
  });


  it("starts answered with defaultAnswer and does not report it", () => {
    const onAnswer = vi.fn();
    render(<Questionnaire question="지연 주문 4건을 어떻게 처리할까?" options={options} defaultAnswer="그대로 두기" onAnswer={onAnswer} />);
    expect(screen.getByRole("button", { name: "그대로 두기" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "고객에게 지연 안내" }).hasAttribute("disabled")).toBe(true);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(onAnswer).not.toHaveBeenCalled();
  });
});

it("reports an answer once, even when the chosen option is pressed again", async () => {
  const user = userEvent.setup();
  const onAnswer = vi.fn();
  render(<Questionnaire question="지연 주문 4건을 어떻게 처리할까?" options={options} onAnswer={onAnswer} />);
  const chosen = screen.getByRole("button", { name: options[0] });
  await user.dblClick(chosen);
  await user.keyboard("{Enter}");
  expect(onAnswer).toHaveBeenCalledTimes(1);
  expect(chosen.getAttribute("aria-pressed")).toBe("true");
});
