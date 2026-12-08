import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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
