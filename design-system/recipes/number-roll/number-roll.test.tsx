import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { formatRollValue, NumberRoll } from "./number-roll";

afterEach(() => {
  delete document.documentElement.dataset.motion;
});

const columns = () => [...document.querySelectorAll<HTMLElement>('[data-slot="number-roll-column"]')];
/** The digit each column shows, read from its transform (-10% per digit). */
const shown = () => columns().map((c) => Math.abs(Math.round(Number(/translateY\((-?[\d.]+)%\)/.exec(c.style.transform)?.[1] ?? 0) / 10)));

describe("formatRollValue", () => {
  it("writes numbers the way @/lib/format does, in Korean and English", () => {
    expect(formatRollValue(1234567, "number", "ko")).toBe("1,234,567");
    expect(formatRollValue(12345678, "compact", "ko")).toBe("1234.57만");
    expect(formatRollValue(1234567, "compact", "en")).toBe("1.2M");
    expect(formatRollValue(1234567, "money", "ko")).toBe("1,234,567원");
    expect(formatRollValue(1234567, "money", "en")).toBe("₩1,234,567");
    expect(formatRollValue(0.5, (v) => `${v * 100}%`, "en")).toBe("50%");
  });
});

describe("NumberRoll", () => {
  it("is read as one value: an sr-only string, aria-hidden digits in tabular figures", () => {
    render(<NumberRoll value={1284500} format="money" locale="ko" />);
    const root = document.querySelector<HTMLElement>('[data-slot="number-roll"]')!;
    expect(root.className).toContain("tabular-nums");
    expect(root.querySelector(".sr-only")!.textContent).toBe("1,284,500원");
    expect(root.querySelector('[aria-hidden="true"]')!.textContent).toContain("원");
    expect(columns()).toHaveLength(7);
    expect(screen.getByText("1,284,500원").getAttribute("aria-live")).toBeNull();
  });

  it("server HTML has the value as text", () => {
    const html = renderToString(<NumberRoll value={42} locale="en" />);
    expect(html).toContain(">42<");
  });

  it("does not move on the first render: each column already shows its digit", () => {
    render(<NumberRoll value={907} locale="en" />);
    expect(shown()).toEqual([9, 0, 7]);
  });

  it("rolls the digits to the new value when it changes", async () => {
    const { rerender } = render(<NumberRoll value={1290} locale="en" />);
    rerender(<NumberRoll value={1377} locale="en" />);
    expect(screen.getByText("1,377", { selector: ".sr-only" })).toBeTruthy();
    await waitFor(() => expect(shown()).toEqual([1, 3, 7, 7]), { timeout: 3000 });
  });

  it("keeps the ones in the ones' column when the number grows a digit", () => {
    const { rerender } = render(<NumberRoll value={999} locale="en" />);
    const ones = columns()[2];
    rerender(<NumberRoll value={1000} locale="en" />);
    expect(columns()[3]).toBe(ones);
  });

  it("keeps separators and units with their groups without changing the accessible value", () => {
    render(<NumberRoll value={1312900} format="money" locale="ko" />);
    const root = document.querySelector('[data-slot="number-roll"]')!;
    const groups = root.querySelector('[aria-hidden="true"]')!.children;
    expect(Array.from(groups, el => el.querySelectorAll('[data-slot="number-roll-digit"]').length)).toEqual([1, 3, 3]);
    expect(groups[0].textContent).toMatch(/,$/);
    expect(groups[2].textContent).toMatch(/원$/);
    expect(root.querySelector(".sr-only")!.textContent).toBe("1,312,900원");
  });

  it("under reduced motion the new value is there at once", async () => {
    document.documentElement.dataset.motion = "reduce";
    const { rerender } = render(<NumberRoll value={12} locale="en" />);
    rerender(<NumberRoll value={85} locale="en" />);
    await waitFor(() => expect(shown()).toEqual([8, 5]), { timeout: 200 });
  });

  it("announces changes politely only when asked", () => {
    render(<NumberRoll value={3} locale="en" live="polite" />);
    expect(screen.getByText("3", { selector: ".sr-only" }).getAttribute("aria-live")).toBe("polite");
  });

  it("changes from the keyboard the same way as from a click", async () => {
    function Counter() {
      const [n, setN] = React.useState(9);
      return (
        <>
          <NumberRoll value={n} locale="en" />
          <button type="button" onClick={() => setN((v) => v + 1)}>
            Add
          </button>
        </>
      );
    }
    const user = userEvent.setup();
    render(<Counter />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByText("10", { selector: ".sr-only" })).toBeTruthy();
  });
});
