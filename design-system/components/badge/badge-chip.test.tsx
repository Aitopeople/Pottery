import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect } from "vitest";
import { Chip } from "@/components/ui/badge-chip";

it("removal never triggers selection", async () => {
  const events: string[] = [];
  render(<Chip selected onPress={()=>events.push("press")} onRemove={()=>events.push("remove")} removeLabel="Remove tag">Tag</Chip>);
  fireEvent.click(screen.getByRole("button",{name:"Remove tag"}));
  expect(events).toEqual(["remove"]);
  expect(screen.getByRole("button",{name:"Tag"}).getAttribute("aria-pressed")).toBe("true");
});
