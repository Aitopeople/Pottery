import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect } from "vitest";
import { ItemList } from "@/components/ui/item-list";

it("renders a bounded window with stable row positions", async () => {
  render(<ItemList items={Array.from({length:100},(_,i)=>i)} label="Results" itemKey={i=>i} windowing={{height:100,rowHeight:20,overscan:0}}>{i=>String(i)}</ItemList>);
  const list = screen.getByRole("list");
  expect(screen.getAllByRole("listitem")).toHaveLength(5);
  fireEvent.scroll(list, {target:{scrollTop:200}});
  expect(screen.getByText("10").getAttribute("aria-posinset")).toBe("11");
});

it("restores the visible range after a search empties the list", () => {
  const results = (length: number) => (
    <ItemList items={Array.from({length}, (_, i) => i)} itemKey={i => i} label="Results"
      windowing={{height: 100, rowHeight: 20, overscan: 0}}>{i => String(i)}</ItemList>
  );
  const { rerender } = render(results(100));
  fireEvent.scroll(screen.getByRole("list"), { target: { scrollTop: 200 } });
  rerender(results(0));
  rerender(results(1));
  expect(screen.getByText("0").getAttribute("aria-posinset")).toBe("1");
  rerender(results(100));
  expect(screen.getByText("0")).toBeTruthy();
});
