import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Empty } from "@/components/ui/empty";
import userEvent from "@testing-library/user-event";

it("adds a tab stop only for a provided action", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<Empty title="No messages" />);
  await user.tab();
  expect(document.activeElement).toBe(document.body);
  rerender(<Empty title="No messages" action={<button>Write</button>} />);
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("button"));
});

describe("Empty semantics", () => {
  it("renders the title as a heading and hides the icon from screen readers", () => {
    const { container } = render(<Empty title="No orders yet" description="Orders show up here." icon="📦" />);
    expect(screen.getByRole("heading", { level: 3, name: "No orders yet" })).toBeTruthy();
    const icon = container.querySelector('[aria-hidden="true"]');
    expect(icon?.textContent).toBe("📦");
  });

  it("takes the heading level that fits the page", () => {
    render(<Empty title="조건에 맞는 주문이 없다" headingLevel={2} />);
    expect(screen.getByRole("heading", { level: 2, name: "조건에 맞는 주문이 없다" })).toBeTruthy();
  });
});
