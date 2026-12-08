import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "@/components/ui/pagination";

function Controlled({ initial, pageCount }: { initial: number; pageCount: number }) {
  const [page, setPage] = React.useState(initial);
  return <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />;
}

const current = () => document.querySelector('[aria-current="page"]');

describe("Pagination keyboard", () => {
  it("moves with Tab from Previous through the page numbers to Next", async () => {
    const user = userEvent.setup();
    render(<Pagination page={3} pageCount={12} onPageChange={vi.fn()} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Previous page" }));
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

  it("skips Previous on the first page and Next on the last", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const { rerender } = render(<Pagination page={1} pageCount={3} onPageChange={onPageChange} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "1" }));

    rerender(<Pagination page={3} pageCount={3} onPageChange={onPageChange} />);
    (document.activeElement as HTMLElement).blur();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "3" }));
    await user.keyboard("{Enter}");
    expect(onPageChange).toHaveBeenCalledWith(3);
    expect(screen.getByRole("button", { name: "Next page" }).hasAttribute("disabled")).toBe(true);
  });
});
