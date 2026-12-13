import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/ui/field";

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

describe("Switch states", () => {
  it("moves the checked thumb toward the left in RTL", async () => {
    const user = userEvent.setup();
    render(<div dir="rtl"><Switch aria-label="Auto print" /></div>);
    const control = screen.getByRole("switch", { name: "Auto print" });
    await user.click(control);
    const thumb = control.querySelector("[data-checked]");
    expect(thumb?.classList.contains("rtl:data-checked:-translate-x-[1rem]")).toBe(true);
    await user.click(control);
    expect(thumb?.hasAttribute("data-checked")).toBe(false);
  });

  it("shows a danger ring inside an invalid Field", () => {
    render(
      <Field invalid>
        <Switch aria-label="Auto-print" />
      </Field>,
    );
    const toggle = screen.getByRole("switch", { name: "Auto-print" });
    expect(toggle.hasAttribute("data-invalid")).toBe(true);
    expect(toggle.className).toContain("data-invalid:ring-danger-fg");
  });
});
