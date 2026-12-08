import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CheckboxGroup, CheckboxGroupItem } from "@/components/ui/checkbox-group";

describe("CheckboxGroup keyboard", () => {
  it("tabs through each checkbox, skipping disabled ones, and toggles values with Space", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <CheckboxGroup defaultValue={["paid"]} onValueChange={onValueChange} aria-label="Status">
        <CheckboxGroupItem value="paid">Paid</CheckboxGroupItem>
        <CheckboxGroupItem value="archived" disabled>
          Archived
        </CheckboxGroupItem>
        <CheckboxGroupItem value="shipping">Shipping</CheckboxGroupItem>
      </CheckboxGroup>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("checkbox", { name: "Paid" }));
    await user.tab();
    const shipping = screen.getByRole("checkbox", { name: "Shipping" });
    expect(document.activeElement).toBe(shipping);
    await user.keyboard(" ");
    expect(shipping.getAttribute("aria-checked")).toBe("true");
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual(["paid", "shipping"]);
  });


  it("submits every checked value under the group's name", async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="Filters">
        <CheckboxGroup name="status" defaultValue={["paid"]} aria-label="Statuses">
          <CheckboxGroupItem value="paid">Paid</CheckboxGroupItem>
          <CheckboxGroupItem value="shipping" className="custom-row">
            Shipping
          </CheckboxGroupItem>
        </CheckboxGroup>
      </form>,
    );
    await user.click(screen.getByRole("checkbox", { name: "Shipping" }));
    const data = new FormData(screen.getByRole("form", { name: "Filters" }) as HTMLFormElement);
    expect(data.getAll("status")).toEqual(["paid", "shipping"]);
    expect(screen.getByText("Shipping").closest("label")?.className).toContain("custom-row");
  });
});
