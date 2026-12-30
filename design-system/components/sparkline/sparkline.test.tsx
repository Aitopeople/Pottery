import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Sparkline, MiniBar } from "@/components/ui/sparkline";

it("keeps gaps and a signed baseline in compact plots", () => {
  const { rerender } = render(<Sparkline aria-label="Trend" values={[0, 3, null, 0, Infinity, 5]} />);
  const plot = screen.getByRole("img", { name: "Trend" });
  expect(plot.querySelector("path")?.getAttribute("d")?.match(/M/g)).toHaveLength(3);
  rerender(<Sparkline aria-label="Trend" values={[3]} />);
  expect(plot.querySelector("circle")?.getAttribute("cy")).toBe("16");
  rerender(<MiniBar aria-label="Change" values={[-1, 0, 1]} />);
  const bars = screen.getByRole("img").querySelectorAll("rect");
  expect(Array.from(bars, item => item.getAttribute("height"))).toEqual(["14", "0", "14"]);
  expect(bars[0].getAttribute("y")).toBe("16");
  expect(bars[2].getAttribute("y")).toBe("2");
});
