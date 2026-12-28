import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { Label } from "@/components/ui/label";

it("focuses its named input on activation", async () => {
  const user = userEvent.setup();
  render(<><Label htmlFor="city">City</Label><input id="city" /></>);
  await user.click(screen.getByText("City"));
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "City" }));
});
