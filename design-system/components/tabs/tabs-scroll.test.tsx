import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect } from "vitest";
import { TabsScroll } from "@/components/ui/tabs-scroll";

it("places scroll controls outside the tablist", async () => {
  render(<TabsScroll previous="Back" next="More"><div role="tablist">Tabs</div></TabsScroll>);
  const list = screen.getByRole("tablist");
  Object.defineProperty(list,"scrollWidth",{value:800});
  fireEvent.scroll(list);
  expect(list.contains(screen.getByRole("button",{name:"More"}))).toBe(false);
});
