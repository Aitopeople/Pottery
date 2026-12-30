import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect } from "vitest";
import { Rating } from "@/components/ui/radio-group-rating";

it("submits a chosen fractional rating", async () => {
  render(<form aria-label="Review"><Rating label="Score" name="rating" options={[{value:0.5,label:"Half"},{value:1,label:"One"}]} /></form>);
  fireEvent.click(screen.getByRole("radio",{name:"Half"}));
  expect(new FormData(screen.getByRole("form") as HTMLFormElement).get("rating")).toBe("0.5");
});
