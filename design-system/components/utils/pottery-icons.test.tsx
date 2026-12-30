import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Search, X } from "lucide-react";
import { PotteryIcon, PotteryIcons, type PotteryGlyphProps } from "@/lib/pottery-icons";
import { Checkbox } from "@/components/ui/checkbox";

function Custom(props: PotteryGlyphProps) {
  return <span data-custom="" aria-hidden={props["aria-hidden"]}>{props.size}</span>;
}

it("defaults to the 4px canvas scale and preserves an explicit size", () => {
  const { container } = render(<>
    <PotteryIcon name="search" glyph={Search} />
    <PotteryIcon name="close" glyph={X} size="xl" />
    <PotteryIcon name="search" glyph={Search} size={19} />
  </>);
  const icons = Array.from(container.querySelectorAll("svg"));
  expect(icons.map(icon => icon.getAttribute("width"))).toEqual(["16", "24", "19"]);
  expect(icons[1].classList.contains("size-icon-xl")).toBe(true);
  expect(icons[2].className.baseVal).not.toContain("size-icon-");
});

it("scopes replacements without changing the names of icon buttons", () => {
  render(<>
    <button aria-label="Outside"><PotteryIcon name="search" glyph={Search} /></button>
    <PotteryIcons icons={{ search: Custom }}>
      <button aria-label="Outer"><PotteryIcon name="close" glyph={X} /></button>
      <PotteryIcons icons={{ close: Custom }}>
        <button aria-label="Search"><PotteryIcon name="search" glyph={Search} /></button>
        <button aria-label="Close"><PotteryIcon name="close" glyph={X} size="sm" /></button>
      </PotteryIcons>
    </PotteryIcons>
  </>);
  const button = (name: string) => screen.getByRole("button", { name });
  expect(button("Outside").querySelector("svg.lucide-search")?.getAttribute("aria-hidden")).toBe("true");
  expect(button("Outer").querySelector("svg.lucide-x")).not.toBeNull();
  expect(button("Search").querySelector("[data-custom]")?.textContent).toBe("16");
  expect(button("Close").querySelector("[data-custom]")?.textContent).toBe("12");
});

it("keeps an explicit component slot ahead of scoped icon defaults", () => {
  render(<PotteryIcons icons={{ check: Custom }}>
    <Checkbox aria-label="Inherited" defaultChecked />
    <Checkbox aria-label="Explicit" defaultChecked renderIndicator={() => <span>Local mark</span>} />
  </PotteryIcons>);
  expect(screen.getByRole("checkbox", { name: "Inherited" }).querySelector("[data-custom]")).not.toBeNull();
  expect(screen.getByRole("checkbox", { name: "Explicit" }).textContent).toBe("Local mark");
});
