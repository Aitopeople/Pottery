import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Pagination, PaginationLinks } from "@/components/ui/pagination";

function Controlled({ initial, pageCount }: { initial: number; pageCount: number }) {
  const [page, setPage] = React.useState(initial);
  return <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />;
}

const current = () => document.querySelector('[aria-current="page"]');

describe("Pagination keyboard", () => {
  it("moves with Tab from Previous through the page numbers to Next", async () => {
    const user = userEvent.setup();
    render(<Pagination page={3} pageCount={12} onPageChange={vi.fn()} />);
    const summary = screen.getByText("3 / 12");
    const previous = screen.getByRole("button", { name: "Previous page" });
    const next = screen.getByRole("button", { name: "Next page" });
    expect(previous.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(summary.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await user.tab();
    expect(document.activeElement).toBe(previous);
    for (const p of ["1", "2", "3", "4", "5"]) {
      await user.tab();
      expect(document.activeElement).toBe(screen.getByRole("button", { name: p }));
    }
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Next page" }));
  });

  it("changes page with Enter and Space and marks the new page current", async () => {
    const user = userEvent.setup();
    render(<Controlled initial={3} pageCount={12} />);
    expect(current()?.textContent).toBe("3");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(current()?.textContent).toBe("2");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Previous page" }));
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "4" }));
    await user.keyboard(" ");
    expect(current()?.textContent).toBe("4");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "4" }));
  });

  it("keeps focus on Next when it moves onto the last page, and Previous stays reachable but inert on page 1", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Controlled initial={2} pageCount={3} />);
    const next = screen.getByRole("button", { name: "Next page" });
    next.focus();
    await user.keyboard("{Enter}");
    expect(current()?.textContent).toBe("3");
    expect(document.activeElement).toBe(next);
    expect(next.getAttribute("aria-disabled")).toBe("true");
    await user.keyboard("{Enter}");
    expect(current()?.textContent).toBe("3");

    const previous = screen.getByRole("button", { name: "Previous page" });
    previous.focus();
    await user.keyboard("{Enter}{Enter}");
    expect(current()?.textContent).toBe("1");
    expect(document.activeElement).toBe(previous);
    expect(previous.getAttribute("aria-disabled")).toBe("true");
    await user.keyboard(" ");
    expect(current()?.textContent).toBe("1");
    previous.blur();
    await user.tab();
    expect(document.activeElement).toBe(previous); // still in the tab order while disabled
    const change = vi.fn();
    rerender(<Pagination page={1} pageCount={0} onPageChange={change} />);
    expect(current()).toBeNull();
    for (const button of screen.getAllByRole("button")) {
      expect(button.getAttribute("aria-disabled")).toBe("true");
      button.focus();
      await user.keyboard("{Enter}");
    }
    expect(change).not.toHaveBeenCalled();
  });
});

it("holds focus and blocks repeat requests until a page arrives", async () => {
  const onPageChange = vi.fn();
  const user = userEvent.setup();
  const props = { pageCount: 12, onPageChange, visiblePages: 0 };
  const { rerender } = render(<Pagination {...props} page={3} />);
  const next = screen.getByRole("button", { name: "Next page" });
  expect(screen.getAllByRole("button")).toHaveLength(2);
  await user.click(next);
  rerender(<Pagination {...props} page={3} pending />);
  expect(document.activeElement).toBe(next);
  await user.keyboard("{Enter}");
  expect(onPageChange).toHaveBeenCalledTimes(1);
  rerender(<Pagination {...props} page={4} />);
  expect(document.activeElement).toBe(next);
  expect(screen.getByText("4 / 12").getAttribute("aria-live")).toBe("polite");
});

it("preserves native URLs, gaps and current page through a router adapter", () => {
  const href = (page: number) => "/items/" + page;
  const view = render(<PaginationLinks page={8} pageCount={16} href={href} renderLink={props => <a {...props} />} />);
  expect(current()?.getAttribute("href")).toBe("/items/8");
  expect(screen.getByRole("link", { name: "Previous page" }).getAttribute("rel")).toBe("prev");
  expect(screen.getByRole("link", { name: "Next page" }).getAttribute("href")).toBe("/items/9");
  expect(screen.getAllByText("…")).toHaveLength(2);
  view.rerender(<PaginationLinks page={1} pageCount={2} href={href} />);
  expect(screen.queryByRole("link", { name: "Previous page" })).toBeNull();
  expect(screen.getAllByRole("link")).toHaveLength(3);
  view.rerender(<PaginationLinks page={1} pageCount={1} href={href} />);
  expect(screen.queryByRole("navigation")).toBeNull();
});

it.each([0, 1, 3])("shows no position and disables both buttons with zero pages, on page %i", async (page) => {
  const user = userEvent.setup();
  const onPageChange = vi.fn();
  const { rerender } = render(<Pagination page={page} pageCount={0} onPageChange={onPageChange} />);
  const nav = screen.getByRole("navigation", { name: "Pagination" });
  expect(nav.textContent).toBe("PreviousNext");
  for (const name of ["Previous page", "Next page"]) {
    expect(screen.getByRole("button", { name }).getAttribute("aria-disabled")).toBe("true");
    await user.click(screen.getByRole("button", { name }));
  }
  expect(onPageChange).not.toHaveBeenCalled();
  // The live region stays in place, so the first real position is announced.
  const live = nav.querySelector("[aria-live]");
  rerender(<Pagination page={1} pageCount={2} onPageChange={onPageChange} />);
  expect(screen.getByText("1 / 2")).toBe(live);
});

it("uses explicit boundaries when the total is unknown", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const v = render(<Pagination page={1} hasNext onPageChange={change} summary="1–10" />);
  expect(screen.getByText("1–10")).toBeTruthy();
  await user.click(screen.getByRole("button",{name:"Next page"}));
  v.rerender(<Pagination page={2} hasNext={false} onPageChange={change}/>);
  await user.click(screen.getByRole("button",{name:"Next page"}));
  expect(change.mock.calls).toEqual([[2]]);
});
