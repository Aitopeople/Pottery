import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";

describe("Checkbox keyboard", () => {
  it("takes focus with Tab and toggles with Space, not Enter", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Checkbox aria-label="Agree" onCheckedChange={onCheckedChange} />);
    await user.tab();
    const box = screen.getByRole("checkbox", { name: "Agree" });
    expect(document.activeElement).toBe(box);
    expect(box.getAttribute("aria-checked")).toBe("false");
    await user.keyboard(" ");
    expect(box.getAttribute("aria-checked")).toBe("true");
    await user.keyboard("{Enter}");
    expect(box.getAttribute("aria-checked")).toBe("true");
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
  });

  it("skips a disabled checkbox", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Checkbox aria-label="Off" disabled />
        <Checkbox aria-label="On" />
      </>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("checkbox", { name: "On" }));
  });

  it("reports the indeterminate state as mixed", () => {
    render(<Checkbox aria-label="All" indeterminate />);
    expect(screen.getByRole("checkbox", { name: "All" }).getAttribute("aria-checked")).toBe("mixed");
  });
});

describe("Checkbox states", () => {
  it("shows a danger border inside an invalid Field", () => {
    render(
      <Field invalid>
        <Checkbox aria-label="Agree" />
      </Field>,
    );
    const box = screen.getByRole("checkbox", { name: "Agree" });
    expect(box.hasAttribute("data-invalid")).toBe(true);
    expect(box.className).toContain("data-invalid:border-danger-fg");
  });
});

it("retains mixed and checked semantics with a caller-drawn mark", async () => {
  const user = userEvent.setup();
  const onCheckedChange = vi.fn();
  const props = { "aria-label": "Print", onCheckedChange, unstyled: true, renderIndicator: ({ indeterminate }: { indeterminate: boolean }) => indeterminate ? "mixed" : "yes" };
  const { rerender } = render(<Checkbox {...props} indeterminate />);
  const box = screen.getByRole("checkbox", { name: "Print" });
  expect(box.textContent).toBe("mixed");
  expect(box.getAttribute("aria-checked")).toBe("mixed");
  rerender(<Checkbox {...props} />);
  expect(box.getAttribute("aria-checked")).toBe("false");
  await user.tab();
  expect(document.activeElement).toBe(box);
  await user.keyboard(" ");
  expect(box.textContent).toBe("yes");
  expect(box.getAttribute("aria-checked")).toBe("true");
  expect(onCheckedChange.mock.calls.map(([checked]) => checked)).toEqual([true]);
});
