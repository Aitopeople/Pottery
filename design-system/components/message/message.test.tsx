import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Message } from "@/components/ui/message";

it("keeps identity independent from placement, portrait and tone", () => {
  const { container, rerender } = render(<Message from="team" name="Lee" avatar={<span>01</span>}
    align="end" bubble={{ tone: "muted", corner: "none" }}>Hello</Message>);
  expect(screen.getByText("01")).toBeTruthy();
  const bubble = screen.getByText("Hello");
  expect(bubble.className).toContain("bg-surface-muted");
  expect(bubble.className).toContain("ms-auto");
  expect(bubble.className).not.toContain("rounded-ee");
  rerender(<Message from="assistant" avatar={null} header="Notice" bubble={false} align="center">Body</Message>);
  expect(container.querySelector("[data-slot=bubble], [data-slot=avatar]")).toBeNull();
  expect(screen.getByText("Notice").parentElement?.className).toContain("items-center");
});
