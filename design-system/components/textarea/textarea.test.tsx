import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Textarea } from "@/components/ui/textarea";

describe("Textarea keyboard", () => {
  it("takes focus with Tab and inserts a line break on Enter", async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Delivery note" />);
    await user.tab();
    const textarea = screen.getByRole("textbox", { name: "Delivery note" }) as HTMLTextAreaElement;
    expect(document.activeElement).toBe(textarea);
    await user.keyboard("Leave at door{Enter}Ring twice");
    expect(textarea.value).toBe("Leave at door\nRing twice");
  });

  it("skips a disabled textarea", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Textarea aria-label="Off" disabled />
        <Textarea aria-label="On" />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "On" }));
  });
});

describe("Textarea states", () => {
  it("opts in to native growth without replacing custom styles or the native row fallback", () => {
    const { rerender } = render(<Textarea autoGrow rows={4} style={{ width: "100%" }} aria-label="Body" />);
    const control = screen.getByRole("textbox") as HTMLTextAreaElement;
    expect(control.rows).toBe(4);
    expect(control.classList.contains("field-sizing-content")).toBe(true);
    expect(control.style.minHeight).toContain("4lh");
    expect(control.style.width).toBe("100%");
    rerender(<Textarea rows={4} aria-label="Body" />);
    expect(control.classList.contains("field-sizing-content")).toBe(false);
    expect(control.style.minHeight).toBe("");
  });

  it("passes through focus and releases the callback ref when measuring a placeholder", () => {
    const release = vi.fn();
    const attach = vi.fn((_input: HTMLTextAreaElement | null) => release);
    const { unmount } = render(<Textarea autoGrow ref={attach} aria-label="Note" placeholder="Leave a note" />);
    const input = screen.getByRole("textbox");
    expect(attach).toHaveBeenCalledWith(input);
    input.focus();
    expect(document.activeElement).toBe(input);
    unmount();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it("greys the text of a disabled textarea like other inputs", () => {
    render(<Textarea aria-label="Note" disabled defaultValue="Leave at the door" />);
    expect(screen.getByRole("textbox", { name: "Note" }).className).toContain("disabled:text-fg-disabled");
  });
});

describe("Textarea IME", () => {
  it("keeps the Enter that commits a composition from a send-on-Enter handler", async () => {
    const user = userEvent.setup();
    const send = vi.fn();
    render(<Textarea aria-label="Message" onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()} />);
    const textarea = screen.getByRole("textbox", { name: "Message" });
    fireEvent.keyDown(textarea, { key: "Enter", isComposing: true });
    fireEvent.keyDown(textarea, { key: "Enter", keyCode: 229 });
    expect(send).not.toHaveBeenCalled();
    await user.click(textarea);
    await user.keyboard("{Enter}");
    expect(send).toHaveBeenCalledTimes(1);
  });
});
