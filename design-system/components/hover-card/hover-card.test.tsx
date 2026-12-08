import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";

describe("HoverCard keyboard", () => {
  it("opens when the link takes keyboard focus and closes with Escape", async () => {
    const user = userEvent.setup();
    render(
      <p>
        Assigned to{" "}
        <HoverCard>
          <HoverCardTrigger href="#kim" delay={0}>
            Kim Haneul
          </HoverCardTrigger>
          <HoverCardContent>Operations, 12 open orders</HoverCardContent>
        </HoverCard>
      </p>,
    );
    expect(screen.queryByText("Operations, 12 open orders")).toBeNull();
    await user.tab();
    const link = screen.getByRole("link", { name: "Kim Haneul" });
    expect(document.activeElement).toBe(link);
    await screen.findByText("Operations, 12 open orders");
    // Focus stays on the link: the card is a visual preview, not a stop in the tab order.
    expect(document.activeElement).toBe(link);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("Operations, 12 open orders")).toBeNull());
    expect(document.activeElement).toBe(link);
  });
});
