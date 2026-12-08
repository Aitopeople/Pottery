import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

describe("Collapsible keyboard", () => {
  it("takes focus with Tab and toggles the panel with Enter and Space", async () => {
    const user = userEvent.setup();
    render(
      <Collapsible>
        <CollapsibleTrigger>Advanced filters</CollapsibleTrigger>
        <CollapsibleContent>
          <a href="#payment">Payment method</a>
        </CollapsibleContent>
      </Collapsible>,
    );
    const trigger = screen.getByRole("button", { name: "Advanced filters" });

    await user.tab();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("link", { name: "Payment method" })).toBeNull();

    await user.keyboard("{Enter}");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(trigger);

    // The open panel's content is next in the tab order.
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Payment method" }));

    await user.tab({ shift: true });
    await user.keyboard(" ");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("leaves a disabled trigger out of the tab order", async () => {
    const user = userEvent.setup();
    render(
      <Collapsible disabled>
        <CollapsibleTrigger>Advanced filters</CollapsibleTrigger>
        <CollapsibleContent>Filters</CollapsibleContent>
      </Collapsible>,
    );
    await user.tab();
    expect(document.activeElement).toBe(document.body);
    expect(screen.getByRole("button", { name: "Advanced filters" }).getAttribute("aria-expanded")).toBe("false");
  });
});
