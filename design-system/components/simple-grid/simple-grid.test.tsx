import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { SimpleGrid } from "@/components/ui/simple-grid";

it("keeps the requested minimum in both repeat modes", () => {
  const { container } = render(<><SimpleGrid minChildWidth="18ch"/><SimpleGrid repeat="auto-fit" minChildWidth="18ch"/></>);
  for (const [i, el] of Array.from(container.children).entries()) {
    expect(el.className).toContain(i ? "auto-fit" : "auto-fill");
    expect((el as HTMLElement).style.getPropertyValue("--ptry-cell-min")).toBe("18ch");
  }
});

it("keeps the document order in column flow without forcing grid tracks", () => {
  const { container } = render(<SimpleGrid columnWidth="14rem"><p>A</p><p>B</p></SimpleGrid>);
  const grid = container.firstElementChild as HTMLElement;
  expect(grid.style.columnWidth).toBe("14rem");
  expect(grid.classList.contains("grid")).toBe(false);
  expect(grid.textContent).toBe("AB");
});
