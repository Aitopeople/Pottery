import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { Kbd, KbdShortcut } from "@/components/ui/kbd";

it("keeps key order without adding tab stops", () => {
  const { container } = render(<><Kbd>Alt</Kbd><Kbd>Enter</Kbd></>);
  const keys = Array.from(container.querySelectorAll("kbd"));
  expect(keys.map(key => key.textContent)).toEqual(["Alt", "Enter"]);
  expect(keys.every(key => key.tabIndex < 0)).toBe(true);
});

it("keeps repeated keys readable with independent emphasis", () => {
  const { container } = render(<button>Go <KbdShortcut keys={["G", "G"]} variant="subtle" /></button>);
  expect(container.textContent).toBe("Go G G");
  expect(container.querySelectorAll("kbd.border-line-subtle")).toHaveLength(2);
  expect(container.querySelectorAll("button")).toHaveLength(1);
});
