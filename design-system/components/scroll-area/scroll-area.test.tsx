import { render, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ScrollArea } from "@/components/ui/scroll-area";

it("draws the viewport focus outline inside the clipped scroll area", () => {
  const { container } = render(<ScrollArea>Chapters</ScrollArea>);
  const viewport = container.querySelector<HTMLElement>('[data-slot="scroll-area"] [tabindex]');
  expect(viewport?.classList.contains("focus-visible:-outline-offset-2")).toBe(true);
  expect(viewport?.classList.contains("focus-visible:outline-focus")).toBe(true);
  expect(viewport?.hasAttribute("role")).toBe(false);
});

it("names only the scroller and gives an existing visible heading precedence", () => {
  const view = render(<ScrollArea aria-label="Chapters">One</ScrollArea>);
  const viewport = view.getByRole("region", { name: "Chapters" });
  expect(viewport.dataset.slot).toBe("scroll-area-viewport");
  view.rerender(<>
    <h2 id="title">Sections</h2>
    <ScrollArea aria-label="Chapters" aria-labelledby="title">Two</ScrollArea>
  </>);
  expect(view.getByRole("region", { name: "Sections" }).hasAttribute("aria-label")).toBe(false);
  view.rerender(<ScrollArea aria-label="  ">Three</ScrollArea>);
  expect(view.queryByRole("region")).toBeNull();
});

it("draws a scrollbar for each direction that overflows", async () => {
  const sizes = { scrollWidth: 400, clientWidth: 100, scrollHeight: 100, clientHeight: 100 };
  for (const [name, value] of Object.entries(sizes)) vi.spyOn(Element.prototype, name as "scrollWidth", "get").mockReturnValue(value);
  const { container } = render(<ScrollArea>Wide</ScrollArea>);
  await waitFor(() => expect(container.querySelector('[data-orientation="horizontal"]')).toBeTruthy());
  expect(container.querySelector('[data-orientation="vertical"]')).toBeNull();
  vi.restoreAllMocks();
});
