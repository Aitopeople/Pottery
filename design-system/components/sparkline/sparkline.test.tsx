import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Sparkline, MiniBar } from "@/components/ui/sparkline";
import { SparkCursor } from "@/components/ui/sparkline-cursor";

it("restores the pinned observation on Escape and lets Tab leave the plot", async () => {
  const user = userEvent.setup();
  const select = vi.fn();
  const values = [5, null, 12];
  render(<>
    <SparkCursor values={values} selected={0} aria-label="Visits" onSelect={select}
      format={(index, value) => `Day ${index + 1}, ${value}`}>
      {() => <Sparkline values={values} aria-label="5, missing, 12" />}
    </SparkCursor>
    <button>Next</button>
  </>);
  const cursor = screen.getByRole("slider", { name: "Visits" });
  await user.tab();
  expect(document.activeElement).toBe(cursor);
  await user.keyboard("{ArrowRight}");
  expect(cursor.getAttribute("aria-valuetext")).toBe("Day 3, 12");
  await user.keyboard("{Escape}");
  expect(cursor.getAttribute("aria-valuetext")).toBe("Day 1, 5");
  expect(select).not.toHaveBeenCalled();
  await user.keyboard("{End} ");
  expect(select.mock.calls).toEqual([[2]]);
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
});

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
