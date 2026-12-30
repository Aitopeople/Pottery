import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { LayoutScope } from "@/components/ui/box-scope";

it("scopes medium controls without changing touch or surrounding sizes", () => {
  render(<><LayoutScope density="compact" surface="raised">Inner</LayoutScope><LayoutScope>Outer</LayoutScope></>);
  const inner=screen.getByText("Inner");
  expect(inner.style.getPropertyValue("--spacing-control-md")).toBe("var(--spacing-control-sm)");
  expect(inner.style.getPropertyValue("--spacing-touch")).toBe("");
  expect(screen.getByText("Outer").style.getPropertyValue("--spacing-control-md")).toBe("");
});
