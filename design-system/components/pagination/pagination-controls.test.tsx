import { render, screen, fireEvent } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PageSize, PageJump } from "@/components/ui/pagination-controls";

it("separates page size from direct page requests", () => {
  const jump = vi.fn(), size = vi.fn();
  render(<><PageJump label="Go" page={1} pageCount={3} onPageChange={jump} />
    <PageSize label="Rows" value={10} sizes={[10,20]} onSizeChange={size} /></>);
  fireEvent.change(screen.getByRole("combobox"),{target:{value:"20"}});
  expect(size).toHaveBeenCalledWith(20);
  for (const value of ["4","2"]) {
    fireEvent.change(screen.getByRole("textbox"),{target:{value}});
    fireEvent.keyDown(screen.getByRole("textbox"),{key:"Enter"});
  }
  expect(jump.mock.calls).toEqual([[2]]);
});
