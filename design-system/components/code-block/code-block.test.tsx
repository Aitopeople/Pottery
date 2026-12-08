import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CodeBlock } from "@/components/ui/code-block";

const code = "pnpm pottery add button table\npnpm pottery check";

describe("CodeBlock keyboard", () => {
  it("reaches the copy button with Tab and copies with Enter", async () => {
    const user = userEvent.setup(); // installs a clipboard stub on navigator
    render(<CodeBlock language="bash" code={code} />);
    await user.tab();
    const button = screen.getByRole("button", { name: "Copy" });
    expect(document.activeElement).toBe(button);
    await user.keyboard("{Enter}");
    expect(await navigator.clipboard.readText()).toBe(code);
    expect(button.textContent).toBe("Copied");
    expect(document.activeElement).toBe(button);
  });

  it("copies with Space", async () => {
    const user = userEvent.setup();
    render(<CodeBlock code="echo ok" />);
    await user.tab();
    await user.keyboard(" ");
    expect(await navigator.clipboard.readText()).toBe("echo ok");
    expect(screen.getByRole("button", { name: "Copied" })).toBe(document.activeElement);
  });
});
