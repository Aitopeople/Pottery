import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Sparkline, MiniBar } from "@/components/ui/sparkline";
import { sparkShape } from "@/components/ui/sparkline-shape";
import { sparkMarks, sparkTrend } from "@/components/ui/sparkline-marks";
import { SparkCursor } from "@/components/ui/sparkline-cursor";

it("closes each area at the baseline without bridging gaps", () => {
  const props = { values: [1, 3, null, 4, 2], "aria-label": "Trend" };
  const { container, rerender } = render(<Sparkline {...props} draw={sparkShape({ area: true, curve: "smooth" })} />);
  const paths = container.querySelectorAll("path");
  expect(paths[0].getAttribute("d")?.match(/Z/g)).toHaveLength(2);
  expect(paths[1].getAttribute("d")?.match(/C/g)).toHaveLength(2);
  rerender(<Sparkline {...props} draw={sparkShape({ curve: "step" })} />);
  expect(container.querySelector("path")?.getAttribute("d")?.match(/H/g)).toHaveLength(2);
});

it("marks observed extrema and in-range references on signed bars", () => {
  const values = [null, -2, 3, 1, Infinity];
  const colors = { up: "a", down: "b", flat: "c" };
  expect(sparkTrend(values, colors)).toBe("a");
  expect(sparkTrend([3, null, 2], colors)).toBe("b");
  expect(sparkTrend([null], colors)).toBe("c");
  const { container, rerender } = render(<MiniBar aria-label="Change" values={values}
    overlay={sparkMarks({ extrema: true, reference: 0 })} />);
  expect(container.querySelectorAll("circle")).toHaveLength(2);
  expect(container.querySelectorAll("path")).toHaveLength(1);
  rerender(<MiniBar aria-label="Change" values={values} overlay={sparkMarks({ reference: -5 })} />);
  expect(container.querySelector("path")).toBeNull();
});

it("inspects valid points and confirms the original index", () => {
  const onSelect = vi.fn();
  const plot = (values: (number | null)[]) => <SparkCursor values={values} aria-label="Day"
    format={(i, v) => i + ": " + v} selected={0} onSelect={onSelect}>{i => <span>{i}</span>}</SparkCursor>;
  const { rerender } = render(plot([0, null, Infinity, 4, 5]));
  const slider = screen.getByRole("slider");
  const key = (key: string) => fireEvent.keyDown(slider, { key });
  fireEvent.focus(slider);
  key("ArrowRight");
  expect(slider.getAttribute("aria-valuetext")).toBe("3: 4");
  expect(onSelect).not.toHaveBeenCalled();
  key("Enter");
  expect(onSelect).toHaveBeenCalledWith(3);
  key("End");
  key(" ");
  expect(onSelect).toHaveBeenLastCalledWith(4);
  key("Escape");
  expect(slider.getAttribute("aria-valuetext")).toBe("0: 0");
  rerender(plot([null]));
  expect(screen.queryByRole("slider")).toBeNull();
});
