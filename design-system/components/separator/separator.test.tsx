import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Separator } from "@/components/ui/separator";

it("keeps vertical and horizontal separators outside the tab order", () => {
  render(<><Separator /><Separator orientation="vertical" /></>);
  const bars = screen.getAllByRole("separator");
  expect(bars.map(bar => bar.getAttribute("aria-orientation") ?? "horizontal")).toEqual(["horizontal", "vertical"]);
  expect(bars.every(bar => bar.tabIndex < 0)).toBe(true);
});
