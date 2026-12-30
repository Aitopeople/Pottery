import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Progress } from "@/components/ui/progress";

describe("Progress semantics", () => {
  it("is named by its visible label, or by aria-label without one", () => {
    const { rerender } = render(<Progress value={40} label="Printing labels" aria-label="ignored" />);
    expect(screen.getByRole("progressbar", { name: "Printing labels" })).toBeTruthy();
    rerender(<Progress value={40} aria-label="송장 출력" />);
    expect(screen.getByRole("progressbar", { name: "송장 출력" }).getAttribute("aria-valuenow")).toBe("40");
  });

  it("marks an indeterminate bar so it does not look like 0%", () => {
    const { container, rerender } = render(<Progress value={null} aria-label="Preparing" />);
    expect(screen.getByRole("progressbar", { name: "Preparing" }).hasAttribute("aria-valuenow")).toBe(false);
    const indicator = container.querySelector("[role=progressbar] [data-indeterminate] > [data-indeterminate]") as HTMLElement; // the track holds the indicator
    // A third of the track slides across; with reduced motion the whole track shows at half opacity instead.
    expect(indicator.className).toContain("motion-safe:data-indeterminate:animate-progress");
    expect(indicator.className).toContain("motion-reduce:data-indeterminate:w-full");
    rerender(<Progress value={100} label="Preparing" />);
    expect(screen.getByRole("progressbar", { name: "Preparing" }).getAttribute("aria-valuenow")).toBe("100");
    expect(screen.getByText("100%")).toBeTruthy();
  });


  it("reads an indeterminate bar with the text from labels", () => {
    const { rerender } = render(<Progress value={null} aria-label="Preparing" />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("Indeterminate progress");
    rerender(<Progress value={null} aria-label="준비 중" labels={{ indeterminate: "진행 중" }} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("진행 중");
    rerender(<Progress value={40} aria-label="준비 중" labels={{ indeterminate: "진행 중" }} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("40%");
  });
});

it("keeps the accessible value with project-defined track and fill", () => {
  const { container } = render(<Progress label="Amount" value={42} unstyled classNames={{ track: "rail", indicator: "fill" }} />);
  expect(screen.getByRole("progressbar", { name: "Amount" }).getAttribute("aria-valuenow")).toBe("42");
  expect(container.querySelector(".rail > .fill")?.className).toBe("fill");
});

it("exposes original units and failure context", () => {
  render(<Progress label="Transfer" value={2} max={8} status="error" statusText="Paused" formatValue={(v,m)=>v+"/"+m+" MB"}/>);
  const bar=screen.getByRole("progressbar");
  expect(bar.getAttribute("aria-valuemax")).toBe("8");
  expect(bar.getAttribute("aria-valuetext")).toBe("2/8 MB, Paused");
});
