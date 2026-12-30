import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { formatStatValue, Stat, StatGroup, statChange } from "@/components/ui/stat";

afterEach(() => {
  document.documentElement.lang = "en";
});

describe("formatStatValue", () => {
  it("writes the four formats in English", () => {
    expect(formatStatValue(1204, "number", { locale: "en" })).toBe("1,204");
    expect(formatStatValue(1283400, "compact", { locale: "en" })).toBe("1.3M");
    expect(formatStatValue(48200000, "currency", { locale: "en" })).toBe("₩48,200,000");
    expect(formatStatValue(2.4, "percent", { locale: "en" })).toBe("2.4%");
  });

  it("writes the four formats in Korean", () => {
    expect(formatStatValue(1204, "number", { locale: "ko" })).toBe("1,204");
    expect(formatStatValue(1283400, "compact", { locale: "ko" })).toBe("128.34만");
    expect(formatStatValue(48200000, "currency", { locale: "ko" })).toBe("48,200,000원");
    expect(formatStatValue(2.4, "percent", { locale: "ko" })).toBe("2.4%");
  });

  it("takes another currency, and percent takes points rounded to one decimal", () => {
    expect(formatStatValue(36120.5, "currency", { currency: "USD", locale: "en" })).toBe("$36,120.50");
    expect(formatStatValue(3.27, "percent", { locale: "en" })).toBe("3.3%");
  });
});

describe("statChange", () => {
  it("is null without a value or a previous one", () => {
    expect(statChange(null, 10)).toBeNull();
    expect(statChange(10, null)).toBeNull();
    expect(statChange(10, undefined)).toBeNull();
    expect(statChange(10, 0)?.direction).toBe("up");
    expect(statChange(-4, -2)?.direction).toBe("down");
  });

  it("writes a rise with a plus and a fall with a minus sign, in the Stat's format", () => {
    expect(statChange(48200000, 44600000, { format: "currency", goodWhen: "up", locale: "ko" })).toEqual({ direction: "up", tone: "good", text: "+3,600,000원" });
    expect(statChange(44600000, 48200000, { format: "currency", goodWhen: "up", locale: "en" })).toEqual({ direction: "down", tone: "bad", text: "−₩3,600,000" });
    expect(statChange(1283400, 1100000, { format: "compact", locale: "en" })?.text).toBe("+183.4K");
  });

  it("writes a percent's change in points", () => {
    expect(statChange(2.4, 2.9, { format: "percent", goodWhen: "down", locale: "ko" })).toEqual({ direction: "down", tone: "good", text: "−0.5%p" });
    expect(statChange(2.9, 2.4, { format: "percent", goodWhen: "down", locale: "en" })).toEqual({ direction: "up", tone: "bad", text: "+0.5 pp" });
  });

  it("takes its tone from goodWhen", () => {
    expect(statChange(5, 4, { goodWhen: "up" })?.tone).toBe("good");
    expect(statChange(5, 4, { goodWhen: "down" })?.tone).toBe("bad");
    expect(statChange(3, 4, { goodWhen: "down" })?.tone).toBe("good");
    expect(statChange(5, 4, { goodWhen: "neutral" })).toMatchObject({ direction: "up", tone: "neutral", text: "+1" });
  });

  it("is flat when equal or when the format rounds the difference to zero", () => {
    expect(statChange(1204, 1204)).toMatchObject({ direction: "flat", tone: "neutral" });
    expect(statChange(2.41, 2.38, { format: "percent", goodWhen: "down" })).toMatchObject({ direction: "flat", tone: "neutral" });
    expect(statChange(0.1 + 0.2, 0.3)).toMatchObject({ direction: "flat" });
  });
});

describe("Stat", () => {
  it("uses the caller’s unit, locale and rounding for both the value and its signed difference", () => {
    document.documentElement.lang = "ko";
    const seconds = (n: number, locale: string) => `${n.toFixed(1)}${locale === "ko" ? "초" : " s"}`;
    const { rerender } = render(<Stat label="응답 시간" value={4.6} previous={5.1} format={seconds} goodWhen="down" labels={{ vsPrevious: "기준 대비" }} />);
    expect(screen.getByText("4.6초")).toBeTruthy();
    expect(document.querySelector('[data-slot="stat-change"]')?.textContent).toBe("기준 대비 −\u20600.5초");
    expect(document.querySelector('[data-slot="stat"]')?.getAttribute("data-tone")).toBe("good");
    rerender(<Stat label="응답 시간" value={4.6} previous={4.61} format={seconds} labels={{ noChange: "변화 없음" }} />);
    expect(screen.getByText("변화 없음")).toBeTruthy();
  });

  it("does not present an invalid reading as a signed change", () => {
    render(<Stat label="Latency" value={NaN} previous={3} format={() => { throw new Error("no reading"); }} />);
    expect(screen.getByText("No data")).toBeTruthy();
    expect(statChange(2, Infinity)).toBeNull();
    expect(statChange(Number.MAX_VALUE, -Number.MAX_VALUE)).toBeNull();
  });

  it("reads the change as words and a signed amount, in the order the labels give", () => {
    document.documentElement.lang = "ko";
    render(<Stat label="매출" value={48200000} format="currency" goodWhen="up" previous={44600000} labels={{ vsPrevious: "이전 대비" }} />);
    const change = document.querySelector('[data-slot="stat-change"]')!;
    // The word joiner after the sign keeps it on the amount's line; it is silent.
    expect(change.textContent).toBe("이전 대비 +\u20603,600,000원");
    expect(change.textContent?.replace("\u2060", "")).toBe("이전 대비 +3,600,000원");
    expect(screen.getByText("48,200,000원").querySelectorAll("wbr")).toHaveLength(2);
    expect(change.querySelectorAll("wbr")).toHaveLength(2);
    expect(document.querySelector('[data-slot="stat"]')?.getAttribute("data-tone")).toBe("good");
  });

  it("writes no change in words and shows nothing without a previous value", () => {
    const { rerender } = render(<Stat label="Orders" value={1204} previous={1204} />);
    expect(document.querySelector('[data-slot="stat-change"]')?.textContent).toBe("No change");
    rerender(<Stat label="Orders" value={1204} />);
    expect(document.querySelector('[data-slot="stat-change"]')).toBeNull();
  });

  it("shows a missing value as a dash that screen readers hear as words", () => {
    render(<Stat label="Visitors" value={null} previous={18240} labels={{ missing: "값 없음" }} />);
    const value = document.querySelector('[data-slot="stat-value"]')!;
    expect(value.querySelector('[aria-hidden="true"]')?.textContent).toBe("—");
    expect(screen.getByText("값 없음").className).toContain("sr-only");
    expect(document.querySelector('[data-slot="stat-change"]')).toBeNull();
  });

  it("names its group for screen readers", () => {
    render(
      <StatGroup label="This month">
        <Stat label="Orders" value={3} />
      </StatGroup>,
    );
    expect(screen.getByRole("region", { name: "This month" })).toBeTruthy();
  });
});


it("does not assume an increase is positive", () => {
  render(<Stat label="Errors" value={14} previous={3} />);
  expect(document.querySelector('[data-slot="stat"]')?.getAttribute("data-tone")).toBe("neutral");
  expect(statChange(3, 14)?.tone).toBe("neutral");
});

it("displays a caller visual and a missing value without calculating a change", () => {
  render(<Stat label="Total" value={null} previous={1} missingValue="Waiting" visual={<span>Series</span>} />);
  expect(screen.getByText("Waiting")).toBeTruthy();
  expect(screen.getByText("Series")).toBeTruthy();
  expect(document.querySelector("[data-slot=stat-change]")).toBeNull();
});
