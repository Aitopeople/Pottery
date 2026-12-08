import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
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
  it("greys the text of a disabled textarea like other inputs", () => {
    render(<Textarea aria-label="Note" disabled defaultValue="Leave at the door" />);
    expect(screen.getByRole("textbox", { name: "Note" }).className).toContain("disabled:text-fg-disabled");
  });
});
