import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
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
    expect(screen.getByRole("status").textContent).toBe("Copied");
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

  it("reports a clipboard failure instead of throwing", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new DOMException("Denied", "NotAllowedError"));
    render(<CodeBlock code="echo ok" labels={{ copyFailed: "복사하지 못했다" }} />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "복사하지 못했다" })).toBe(document.activeElement);
    expect(screen.getByRole("status").textContent).toBe("복사하지 못했다");
  });

  describe("when a line is wider than the block", () => {
    afterEach(() => {
      delete (HTMLPreElement.prototype as { scrollWidth?: number }).scrollWidth;
    });

    it("puts the scrolling code in the tab order as a named region", async () => {
      Object.defineProperty(HTMLPreElement.prototype, "scrollWidth", { configurable: true, get: () => 800 });
      const user = userEvent.setup();
      render(<CodeBlock language="bash" code={code} />);
      await user.tab();
      await user.tab();
      const region = screen.getByRole("region", { name: "bash code" });
      expect(document.activeElement).toBe(region);
      expect(region.className).toContain("focus-visible:outline-focus");
    });
  });

  it("leaves code that fits out of the tab order", async () => {
    const user = userEvent.setup();
    render(<CodeBlock code="echo ok" />);
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(document.body);
    expect(screen.queryByRole("region")).toBeNull();
  });


  it("focuses the copy button on mount with autoFocus", () => {
    render(<CodeBlock code="echo ok" autoFocus />);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy" }));
  });


  it("shows labels.noLanguage in the header when no language is given", () => {
    render(<CodeBlock code="echo ok" labels={{ noLanguage: "코드" }} />);
    expect(screen.getByText("코드")).toBeTruthy();
  });
});

it("copies the original independently of collapsed lines", async () => {
  const user=userEvent.setup();
  render(<CodeBlock code={code} collapsedLines={1} copyText="raw" wrap />);
  expect(screen.getByText("pnpm pottery add button table")).toBeTruthy();
  await user.click(screen.getByText("Copy"));
  expect(await navigator.clipboard.readText()).toBe("raw");
  await user.click(screen.getByText("Show more"));
  expect(screen.getByText("Show less")).toBeTruthy();
});
