import { render, screen } from "@testing-library/react";
import * as React from "react";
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

describe("Meter value text", () => {
  it("shows valueLabel where the percentage was and reads it as aria-valuetext", () => {
    const valueLabel = (value: number, max: number) => `${value} / ${max}`;
    const { rerender } = render(<Meter label="Messages sent" value={8200} max={10000} />);
    const meter = screen.getByRole("meter", { name: "Messages sent" });
    expect(meter.getAttribute("aria-valuetext")).toBe("82%");
    expect(screen.getByText("82%")).toBeTruthy();
    rerender(<Meter label="Messages sent" value={8200} max={10000} valueLabel={valueLabel} />);
    expect(meter.getAttribute("aria-valuetext")).toBe("8200 / 10000");
    expect(screen.getByText("8200 / 10000")).toBeTruthy();
    expect(screen.queryByText("82%")).toBeNull();
    expect(meter.hasAttribute("data-status")).toBe(false);
  });

  it("still gives the bar its value text when there is no visible label", () => {
    render(<Meter aria-label="Messages sent" value={8200} max={10000} valueLabel={(value, max) => `${value} / ${max}`} />);
    expect(screen.getByRole("meter", { name: "Messages sent" }).getAttribute("aria-valuetext")).toBe("8200 / 10000");
    expect(screen.queryByText("8200 / 10000")).toBeNull();
  });
});

describe("Meter status", () => {
  const status = (props: Partial<React.ComponentProps<typeof Meter>>) => {
    const { unmount } = render(<Meter label="Messages sent" value={0} max={10000} {...props} />);
    const meter = screen.getByRole("meter");
    const out = { status: meter.getAttribute("data-status"), text: meter.getAttribute("aria-valuetext"), now: meter.getAttribute("aria-valuenow") };
    unmount();
    return out;
  };

  it("has none without warnAt, however full", () => {
    expect(status({ value: 9900 }).status).toBeNull();
    expect(status({ value: 12000 }).status).toBeNull();
  });

  it("is near from warnAt's share of the range up, and over past max", () => {
    expect(status({ value: 7999, warnAt: 0.8 }).status).toBeNull();
    expect(status({ value: 8000, warnAt: 0.8 }).status).toBe("near");
    expect(status({ value: 10000, warnAt: 0.8 }).status).toBe("near");
    expect(status({ value: 10001, warnAt: 0.8 }).status).toBe("over");
    // The share is of the range, not of max.
    expect(status({ value: 180, min: 100, max: 200, warnAt: 0.8 }).status).toBe("near");
    expect(status({ value: 170, min: 100, max: 200, warnAt: 0.8 }).status).toBeNull();
  });

  it("says the status in words after the value, for sighted people and in aria-valuetext", () => {
    render(<Meter label="Messages sent" value={8200} max={10000} warnAt={0.8} valueLabel={(value, max) => `${value} / ${max}`} />);
    const meter = screen.getByRole("meter");
    expect(meter.getAttribute("aria-valuetext")).toBe("8200 / 10000, Close to the limit");
    const words = screen.getByText("Close to the limit");
    expect(words.previousElementSibling?.textContent).toBe("8200 / 10000");
    expect(words.className).not.toContain("sr-only");
  });

  it("takes the words from labels, and keeps the percentage when there is no valueLabel", () => {
    expect(status({ value: 8200, warnAt: 0.8, labels: { near: "한도에 가까워요" } }).text).toBe("82%, 한도에 가까워요");
    expect(status({ value: 12000, warnAt: 0.8, labels: { over: "한도를 넘었어요" } }).text).toBe("100%, 한도를 넘었어요");
  });

  it("keeps the bar full past max", () => {
    const over = status({ value: 12000, warnAt: 0.8 });
    expect(over.status).toBe("over");
    expect(over.now).toBe("10000");
  });

  it("shows the words even without a visible label", () => {
    render(<Meter aria-label="Messages sent" value={12000} max={10000} warnAt={0.8} />);
    expect(screen.getByText("Over the limit")).toBeTruthy();
    expect(screen.getByRole("meter", { name: "Messages sent" }).getAttribute("data-status")).toBe("over");
  });
});

it("keeps the accessible value with project-defined track and fill", () => {
  const { container } = render(<Meter label="Amount" value={42} unstyled classNames={{ track: "rail", indicator: "fill" }} />);
  expect(screen.getByRole("meter", { name: "Amount" }).getAttribute("aria-valuenow")).toBe("42");
  expect(container.querySelector(".rail > .fill")?.className).toBe("fill");
});
