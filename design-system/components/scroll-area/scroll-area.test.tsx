import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { ScrollArea } from "@/components/ui/scroll-area";

it("draws the viewport focus outline inside the clipped scroll area", () => {
  const { container } = render(<ScrollArea>Chapters</ScrollArea>);
  const viewport = container.querySelector<HTMLElement>('[data-slot="scroll-area"] [tabindex]');
  expect(viewport?.classList.contains("focus-visible:-outline-offset-2")).toBe(true);
  expect(viewport?.classList.contains("focus-visible:outline-focus")).toBe(true);
});
