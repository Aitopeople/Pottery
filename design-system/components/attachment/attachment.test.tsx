import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Attachment } from "@/components/ui/attachment";

describe("Attachment keyboard", () => {
  it("removes only the chosen extensionless attachment with a repeated name", async () => {
    const user = userEvent.setup();
    const remove = vi.fn();
    render(<>{[10, 11].map(id => <Attachment key={id} name="Notes" onRemove={() => remove(id)} />)}</>);
    await user.click(screen.getAllByRole("button", { name: "Remove Notes" })[1]);
    expect(remove).toHaveBeenCalledExactlyOnceWith(11);
  });

  it("reaches the remove button with Tab and removes with Enter and Space", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(<Attachment name="주문내역_1207.xlsx" size="48 KB" onRemove={onRemove} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove 주문내역_1207.xlsx" }));
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onRemove).toHaveBeenCalledTimes(2);
  });

  it("has no tab stop without onRemove", async () => {
    const user = userEvent.setup();
    render(<Attachment name="주문내역_1207.xlsx" progress={42} />);
    expect(screen.queryByRole("button")).toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });


  it("focuses the remove button on mount with autoFocus, drawn as an inline SVG", () => {
    render(<Attachment name="orders.csv" onRemove={() => {}} autoFocus />);
    const remove = screen.getByRole("button", { name: "Remove orders.csv" });
    expect(document.activeElement).toBe(remove);
    expect(remove.textContent).toBe("");
  });
});

it.each(["README", ".gitignore", "notes."])("shows a file icon instead of letters for %s, which has no extension", (name) => {
  const { container } = render(<Attachment name={name} />);
  expect(container.textContent).toBe(name);
  expect(container.querySelector("svg[aria-hidden]")).toBeTruthy();
});

it("offers independent retry and cancellation callbacks", async () => {
  const user = userEvent.setup();
  const retry = vi.fn();
  const cancel = vi.fn();
  const { rerender } = render(<Attachment name="test.csv" status="Failed" onRetry={retry} />);
  await user.click(screen.getByRole("button", {name:"Retry test.csv"}));
  rerender(<Attachment name="test.csv" progress={25} onCancel={cancel} />);
  await user.click(screen.getByRole("button", {name:"Cancel test.csv"}));
  expect(retry).toHaveBeenCalledOnce();
  expect(cancel).toHaveBeenCalledOnce();
});
