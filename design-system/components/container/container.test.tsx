import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { Container } from "@/components/ui/container";

it("restores automatic gutters after a local length", () => {
  const { container } = render(<Container respondTo="container" gutter={{ base: "6cqi", md: "group", lg: "auto" }}/>);
  const el = container.firstElementChild as HTMLElement;
  expect(el.style.getPropertyValue("--ptry-fluid-px")).toBe("6cqi");
  expect(el.className).toContain("@min-[42rem]:px-(--layout-group)");
  expect(el.style.getPropertyValue("--ptry-fluid-px-lg")).toBe("var(--ptry-gutter)");
});
