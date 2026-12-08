import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Alert, AlertTitle } from "@/components/ui/alert";

describe("Alert semantics", () => {
  it("draws its status mark as a hidden inline SVG and keeps the role by tone", () => {
    const { rerender } = render(
      <Alert tone="success">
        <AlertTitle>Saved</AlertTitle>
      </Alert>,
    );
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Saved");
    expect(status.querySelector("[aria-hidden] svg")).not.toBeNull();
    rerender(
      <Alert tone="danger">
        <AlertTitle>Payment failed</AlertTitle>
      </Alert>,
    );
    expect(screen.getByRole("alert").textContent).toBe("Payment failed");
  });
});
