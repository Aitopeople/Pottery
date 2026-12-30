import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Link } from "@/components/ui/typography-link";

it("retains native navigation semantics and current location", () => {
  render(<Link href="#notes" aria-current="location">Notes</Link>);
  expect(screen.getByRole("link",{current:"location"}).getAttribute("href")).toBe("#notes");
});
