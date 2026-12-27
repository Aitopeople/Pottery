import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FilterBar } from "@/components/ui/filter-bar";

const button = (name: string) => screen.getByRole("button", { name });
const input = () => screen.getByRole("textbox", { name: "From" });
const form = () => screen.getByRole("form", { name: "Search" });

describe("FilterBar", () => {
  it("keeps the applied summary separate from a draft, a failed apply and an external restoration", async () => {
    const user = userEvent.setup();
    const apply = vi.fn(), reset = vi.fn(), remove = vi.fn();
    const view = (value: string, draft: string, error?: string) => (
      <FilterBar label="Search" dirty={value !== draft} error={error}
        applied={[{ id: "a", label: value }, { id: "b", label: "Fixed", removable: false }]}
        onApply={apply} onReset={reset} onRemove={remove}>
        <input aria-label="From" value={draft} onChange={() => undefined} />
      </FilterBar>
    );
    const { rerender } = render(view("Jan", "Feb"));
    expect(screen.getByRole("status").textContent).toContain("not been applied");
    expect(screen.queryByRole("button", { name: "Remove Fixed" })).toBeNull();
    expect(fireEvent.keyDown(input(), { key: "Enter", keyCode: 229 })).toBe(false);
    expect(apply).not.toHaveBeenCalled();
    await user.click(input());
    await user.keyboard("{Enter}");
    expect(apply).toHaveBeenCalledTimes(1);
    rerender(view("Jan", "Feb", "No connection"));
    expect(screen.getByRole("alert").textContent).toBe("No connection");
    expect(button("Remove Jan")).toBeTruthy();
    expect((input() as HTMLInputElement).value).toBe("Feb");
    await user.click(button("Apply"));
    expect(apply).toHaveBeenCalledTimes(2);
    rerender(view("Feb", "Feb"));
    expect(screen.getByRole("status").textContent).toBe("");
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(button("Remove Feb"));
    expect(remove).toHaveBeenCalledWith("a");
    expect(document.activeElement).toBe(button("Apply"));
    await user.click(button("Reset"));
    expect(reset).toHaveBeenCalledOnce();
    rerender(view("Jan", "Jan"));
    expect((input() as HTMLInputElement).value).toBe("Jan");
  });

  it.each(["pending", "disabled"])("locks fields, submit, reset and removal while %s", async state => {
    const user = userEvent.setup();
    const action = vi.fn();
    render(<FilterBar label="Search" applied={[{ id: "1", label: "Jan" }]}
      pending={state === "pending"} disabled={state === "disabled"}
      onApply={action} onReset={action} onRemove={action}>
      <input aria-label="From" />
    </FilterBar>);
    await user.type(input(), "a");
    expect((input() as HTMLInputElement).value).toBe("");
    fireEvent.submit(form());
    fireEvent.reset(form());
    await user.click(button("Remove Jan"));
    await user.click(button("Reset"));
    await user.click(button(state === "pending" ? "Applying…" : "Apply"));
    expect(action).not.toHaveBeenCalled();
  });
});

it("leaves sizing to the fields and accepts an independent action row", () => {
  render(<FilterBar label="Search" growFields={false} classNames={{ actions: "justify-center" }} onApply={vi.fn()} onReset={vi.fn()}>
    <input aria-label="From" />
  </FilterBar>);
  expect(input().parentElement!.className).not.toContain("[&>*]:grow");
  expect(form().querySelector(".justify-center button")?.getAttribute("type")).toBe("reset");
});
