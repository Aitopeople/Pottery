import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "@/components/ui/switch";

describe("Switch keyboard", () => {
  it("takes focus with Tab and toggles with Space and Enter", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="Auto print" onCheckedChange={onCheckedChange} />);
    await user.tab();
    const sw = screen.getByRole("switch", { name: "Auto print" });
    expect(document.activeElement).toBe(sw);
    await user.keyboard(" ");
    expect(sw.getAttribute("aria-checked")).toBe("true");
    await user.keyboard("{Enter}");
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
  });

  it("skips a disabled switch", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Switch aria-label="Off" disabled />
        <Switch aria-label="On" />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("switch", { name: "On" }));
  });
});
