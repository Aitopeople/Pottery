import { render, screen } from "@testing-library/react";
import { it, expect } from "vitest";
import { HeadingScope, useHeadingLevel } from "@/components/ui/section-outline";
function Level() { return <span>{useHeadingLevel()}</span>; }
it("increments deliberate heading scopes and respects explicit overrides", () => {
  render(<HeadingScope><Level/><HeadingScope level={5}><HeadingScope><Level/></HeadingScope></HeadingScope></HeadingScope>);
  expect(screen.getByText("2")).toBeTruthy();
  expect(screen.getByText("6")).toBeTruthy();
});
