import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Slider } from "@/components/ui/slider";

describe("Slider keyboard", () => {
  it("moves by step with arrows, by largeStep with Shift and Page keys, and to the ends with Home and End", async () => {
    const user = userEvent.setup();
    render(<Slider defaultValue={40} aria-label="Discount" />);
    await user.tab();
    const thumb = screen.getByRole("slider", { name: "Discount" });
    expect(document.activeElement).toBe(thumb);
    const value = () => thumb.getAttribute("aria-valuenow");
    await user.keyboard("{ArrowRight}");
    expect(value()).toBe("41");
    await user.keyboard("{ArrowDown}");
    expect(value()).toBe("40");
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(value()).toBe("50");
    await user.keyboard("{PageDown}");
    expect(value()).toBe("40");
    await user.keyboard("{End}");
    expect(value()).toBe("100");
    await user.keyboard("{Home}");
    expect(value()).toBe("0");
  });

  it("skips a disabled slider", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Slider defaultValue={40} aria-label="Off" disabled />
        <button type="button">Next</button>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next" }));
  });


  it("draws one named thumb per value for a range, each moving on its own", async () => {
    const user = userEvent.setup();
    render(<Slider defaultValue={[20, 60]} aria-label="Price" />);
    const min = screen.getByRole("slider", { name: "Price, minimum" });
    const max = screen.getByRole("slider", { name: "Price, maximum" });
    await user.tab();
    expect(document.activeElement).toBe(min);
    await user.keyboard("{ArrowRight}");
    expect(min.getAttribute("aria-valuenow")).toBe("21");
    await user.tab();
    expect(document.activeElement).toBe(max);
    await user.keyboard("{ArrowLeft}");
    expect(max.getAttribute("aria-valuenow")).toBe("59");
  });
});
