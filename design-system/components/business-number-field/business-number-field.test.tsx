import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { BusinessNumberField, type BusinessVerifyResult, businessNumberDigits, formatBusinessNumber, isValidBusinessNumber } from "@/components/ui/business-number-field";

// 123-45-67891 passes the check digit; 123-45-67890 does not.
const VALID = "1234567891";

describe("business number helpers", () => {
  it("keeps ten digits and formats as far as the digits go", () => {
    expect(businessNumberDigits("123-45-678901234")).toBe("1234567890");
    expect(formatBusinessNumber("12")).toBe("12");
    expect(formatBusinessNumber("12345")).toBe("123-45");
    expect(formatBusinessNumber("123456")).toBe("123-45-6");
    expect(formatBusinessNumber(VALID)).toBe("123-45-67891");
  });

  it("checks the National Tax Service check digit", () => {
    expect(isValidBusinessNumber(VALID)).toBe(true);
    expect(isValidBusinessNumber("123-45-67891")).toBe(true);
    expect(isValidBusinessNumber("1234567890")).toBe(false);
    expect(isValidBusinessNumber("123456789")).toBe(false);
    // Passes the arithmetic, but no business has it.
    expect(isValidBusinessNumber("000-00-00000")).toBe(false);
  });
});

function Demo({ onVerify, initial = "", onValidityChange }: { onVerify?: (d: string) => Promise<BusinessVerifyResult>; initial?: string; onValidityChange?: (v: boolean) => void }) {
  const [value, setValue] = React.useState(initial);
  return (
    <>
      <BusinessNumberField value={value} onChange={setValue} onVerify={onVerify} onValidityChange={onValidityChange} />
      <input aria-label="Next field" />
    </>
  );
}

const box = () => screen.getByRole("textbox", { name: "Business registration number" }) as HTMLInputElement;

describe("BusinessNumberField keyboard", () => {
  it("formats while typing and keeps the caret after the same digit when editing the middle", async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.tab();
    await user.keyboard("1234567891");
    expect(box().value).toBe("123-45-67891");
    // Delete the 5 (after "123-4"), then type it back.
    box().setSelectionRange(6, 6);
    await user.keyboard("{Backspace}");
    expect(box().value).toBe("123-46-7891");
    expect(box().selectionStart).toBe(5);
    await user.keyboard("5");
    expect(box().value).toBe("123-45-67891");
    expect(box().selectionStart).toBe(6);
  });

  it("checks on blur: too few digits, then a wrong check digit, then clears once fixed", async () => {
    const user = userEvent.setup();
    const onValidityChange = vi.fn();
    render(<Demo onValidityChange={onValidityChange} />);
    await user.tab();
    await user.keyboard("12345");
    expect(screen.queryByText("Enter all 10 digits of the business registration number.")).toBeNull();
    await user.tab();
    expect(screen.getByText("Enter all 10 digits of the business registration number.")).toBeTruthy();
    expect(box().getAttribute("aria-invalid")).toBe("true");
    expect(onValidityChange).toHaveBeenLastCalledWith(false);
    await user.click(box());
    await user.keyboard("67890");
    await user.tab();
    expect(screen.getByText(/isn't a valid business registration number/)).toBeTruthy();
    await user.click(box());
    await user.keyboard("{Backspace}1");
    // The fix clears the error at once.
    expect(screen.queryByText(/isn't a valid/)).toBeNull();
    await user.tab();
    expect(onValidityChange).toHaveBeenLastCalledWith(true);
    expect(box().getAttribute("aria-invalid")).toBeNull();
  });

  it("checks the status from the keyboard once the number is valid", async () => {
    const user = userEvent.setup();
    const onVerify = vi.fn(() => Promise.resolve<BusinessVerifyResult>({ status: "closed" }));
    render(<Demo onVerify={onVerify} />);
    await user.tab();
    await user.keyboard("12345");
    await user.tab();
    const check = screen.getByRole("button", { name: "Check status" });
    expect(document.activeElement).toBe(check);
    expect(check.getAttribute("aria-disabled")).toBe("true");
    await user.click(box());
    await user.keyboard("67891");
    await user.tab();
    expect(check.getAttribute("aria-disabled")).not.toBe("true");
    await user.keyboard("{Enter}");
    expect(onVerify).toHaveBeenCalledWith(VALID);
    expect(await screen.findByText("This business has closed.")).toBeTruthy();
    expect(document.querySelector('[data-slot="business-number-field-status"]')?.getAttribute("data-status")).toBe("closed");
  });
});

describe("BusinessNumberField states", () => {
  it("clears completed and pending checks when the parent resets the number", async () => {
    const user = userEvent.setup();
    let reply!: (result: BusinessVerifyResult) => void;
    const onVerify = vi.fn().mockResolvedValueOnce({ status: "active" }).mockImplementation(() => new Promise<BusinessVerifyResult>((resolve) => { reply = resolve; }));
    const view = (value: string) => <BusinessNumberField value={value} onChange={() => undefined} onVerify={onVerify} />;
    const { rerender } = render(view(VALID));
    await user.click(screen.getByRole("button", { name: "Check status" }));
    expect(await screen.findByText("Active business")).toBeTruthy();
    rerender(view(""));
    expect(screen.queryByText("Active business")).toBeNull();
    rerender(view(VALID));
    await user.click(screen.getByRole("button", { name: "Check status" }));
    rerender(view(""));
    await act(async () => reply({ status: "active" }));
    expect(screen.queryByText("Active business")).toBeNull();
  });

  it("says it is checking, then a failure the person can retry", async () => {
    const user = userEvent.setup();
    let fail: (e: Error) => void = () => undefined;
    const onVerify = vi.fn().mockImplementationOnce(() => new Promise((_, reject) => (fail = reject))).mockResolvedValueOnce({ status: "active" });
    render(<Demo initial={VALID} onVerify={onVerify} />);
    await user.click(screen.getByRole("button", { name: "Check status" }));
    expect(screen.getByText("Checking the business status…")).toBeTruthy();
    fail(new Error("timeout"));
    expect(await screen.findByText("Couldn't check the business status. Try again.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Check status" }));
    expect(await screen.findByText("Active business")).toBeTruthy();
  });

  it("forgets a status when the number changes", async () => {
    const user = userEvent.setup();
    render(<Demo initial={VALID} onVerify={() => Promise.resolve({ status: "active", message: "계속사업자 (일반과세자)" })} />);
    await user.click(screen.getByRole("button", { name: "Check status" }));
    await screen.findByText("계속사업자 (일반과세자)");
    await user.click(box());
    await user.keyboard("{Backspace}");
    expect(screen.queryByText("계속사업자 (일반과세자)")).toBeNull();
  });

  it("shows a form error and the labels' words", () => {
    render(<BusinessNumberField value="" onChange={() => undefined} invalid error="사업자등록번호를 입력해 주세요" labels={{ label: "사업자등록번호" }} />);
    expect(screen.getByRole("textbox", { name: "사업자등록번호" }).getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("사업자등록번호를 입력해 주세요")).toBeTruthy();
  });
});

describe("BusinessNumberField hyphens", () => {
  it("steps over a hyphen with Backspace or Delete, then removes the digit next to it", async () => {
    const user = userEvent.setup();
    render(<Demo initial="1234567890" />);
    await user.click(box());
    box().setSelectionRange(4, 4);
    await user.keyboard("{Backspace}");
    expect(box().value).toBe("123-45-67890");
    expect(box().selectionStart).toBe(3);
    await user.keyboard("{Backspace}");
    expect(box().value).toBe("124-56-7890");
    expect(box().selectionStart).toBe(2);
  });

  it("moves past a hyphen with Delete", async () => {
    const user = userEvent.setup();
    render(<Demo initial="1234567890" />);
    await user.click(box());
    box().setSelectionRange(3, 3);
    await user.keyboard("{Delete}");
    expect(box().value).toBe("123-45-67890");
    expect(box().selectionStart).toBe(4);
    await user.keyboard("{Delete}");
    expect(box().value).toBe("123-56-7890");
  });
});
