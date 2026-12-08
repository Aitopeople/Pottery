import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Meter } from "@/components/ui/meter";

describe("Meter semantics", () => {
  it("is named by its visible label, or by aria-label without one", () => {
    const { rerender } = render(<Meter value={72} label="Shipping limit" />);
    expect(screen.getByRole("meter", { name: "Shipping limit" })).toBeTruthy();
    rerender(<Meter value={72} aria-label="이번 달 발송 한도" />);
    expect(screen.getByRole("meter", { name: "이번 달 발송 한도" }).getAttribute("aria-valuenow")).toBe("72");
  });
});
