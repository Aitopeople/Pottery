import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card, CardTitle, CardHeader, CardContent } from "@/components/ui/card";

describe("Card semantics", () => {
  it("renders the title as h3 by default and at the level asked for", () => {
    const { rerender } = render(
      <Card>
        <CardTitle>Orders today</CardTitle>
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Orders today" })).toBeTruthy();
    rerender(
      <Card>
        <CardTitle headingLevel={2}>Orders today</CardTitle>
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Orders today" })).toBeTruthy();
  });
});

it("lets callers style the frame and direct slots independently", () => {
  const {container} = render(<Card classNames={{root:"p-0 bg-amber-400",header:"px-0",content:"text-lg"}}>
    <CardHeader>Header</CardHeader><CardContent className="text-xl">Copy</CardContent></Card>);
  const card = container.firstElementChild!;
  expect(card.classList.contains("p-lg")).toBe(false);
  expect(card.classList.contains("bg-surface-raised")).toBe(false);
  expect(screen.getByText("Header").classList.contains("px-0")).toBe(true);
  expect(screen.getByText("Copy").className).not.toMatch(/text-lg|text-body-sm/);
  expect(screen.getByText("Copy").classList.contains("text-xl")).toBe(true);
});
