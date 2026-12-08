import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { NativeSelect } from "@/components/ui/native-select";

const options = [
  <option key="cj" value="cj">
    CJ
  </option>,
  <option key="hj" value="hj">
    Hanjin
  </option>,
];

describe("NativeSelect keyboard", () => {
  it("takes focus with Tab on the native select", async () => {
    const user = userEvent.setup();
    render(<NativeSelect aria-label="Carrier">{options}</NativeSelect>);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Carrier" }));
  });

  it("is skipped by Tab when disabled", async () => {
    const user = userEvent.setup();
    render(
      <>
        <NativeSelect aria-label="Off" disabled>
          {options}
        </NativeSelect>
        <NativeSelect aria-label="On">{options}</NativeSelect>
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "On" }));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(document.body);
  });
});
