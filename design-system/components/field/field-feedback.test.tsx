import { render, screen } from "@testing-library/react";
import { it, expect } from "vitest";
import { FieldWarning } from "@/components/ui/field-warning";
import { FieldCount, countText } from "@/components/ui/field-count";

it("keeps a warning descriptive and submittable", () => {
  render(<form><input aria-describedby="warn" defaultValue="test" /><FieldWarning id="warn">Check spelling</FieldWarning></form>);
  expect(screen.getByRole("textbox").closest("form")?.checkValidity()).toBe(true);
  expect(screen.getByRole("textbox").hasAttribute("aria-invalid")).toBe(false);
});
it("counts graphemes and words without truncating the draft", () => {
  expect(countText("한👩‍💻é")).toBe(3);
  expect(countText("one two!", "word","en")).toBe(2);
  expect(countText("한", s => new TextEncoder().encode(s).length)).toBe(3);
  render(<FieldCount value="가나다" limit={2} />);
  expect(screen.getByText("3 / 2").hasAttribute("data-over")).toBe(true);
});
