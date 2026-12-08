import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card, CardTitle } from "@/components/ui/card";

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
