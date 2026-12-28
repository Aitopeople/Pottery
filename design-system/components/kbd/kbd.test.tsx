import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { Kbd } from "@/components/ui/kbd";

it("keeps key order without adding tab stops", () => {
  const { container } = render(<><Kbd>Alt</Kbd><Kbd>Enter</Kbd></>);
  const keys = Array.from(container.querySelectorAll("kbd"));
  expect(keys.map(key => key.textContent)).toEqual(["Alt", "Enter"]);
  expect(keys.every(key => key.tabIndex < 0)).toBe(true);
});
