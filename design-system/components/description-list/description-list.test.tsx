import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";

describe("DescriptionList", () => {
  it("pairs each term with its value in a <dl>", () => {
    render(
      <DescriptionList>
        <DescriptionItem term="Email">jordan@example.com</DescriptionItem>
        <DescriptionItem term="Plan">Pro</DescriptionItem>
      </DescriptionList>,
    );
    const list = document.querySelector("dl")!;
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual(["Email", "Plan"]);
    expect(screen.getAllByRole("definition").map((d) => d.textContent)).toEqual(["jordan@example.com", "Pro"]);
    expect(list.querySelectorAll(":scope > div > dt + dd")).toHaveLength(2);
  });

  it("goes to two columns by its own width unless columns is 1", () => {
    const { rerender } = render(<DescriptionList><DescriptionItem term="A">1</DescriptionItem></DescriptionList>);
    expect(document.querySelector('[data-slot="description-list"]')?.className).toContain("@container");
    expect(document.querySelector("dl")?.className).toContain("@md:grid-cols-2");
    rerender(<DescriptionList columns={1}><DescriptionItem term="A">1</DescriptionItem></DescriptionList>);
    expect(document.querySelector("dl")?.className).not.toContain("@md:grid-cols-2");
  });

  it.each(["auto", 1] as const)("spans existing grid tracks without creating a second column for columns=%s", (columns) => {
    render(
      <DescriptionList columns={columns}>
        <DescriptionItem term="Address" span="full">1450 Market Street</DescriptionItem>
      </DescriptionList>,
    );
    const item = document.querySelector('[data-slot="description-item"]')!;
    expect(item.classList.contains("col-span-full")).toBe(true);
    expect(item.className).not.toContain("col-span-2");
  });

  it("shows a missing value as a dash read as words, in the labels' language", () => {
    render(
      <DescriptionList labels={{ empty: "입력되지 않음" }}>
        <DescriptionItem term="Phone">{null}</DescriptionItem>
        <DescriptionItem term="Company">{""}</DescriptionItem>
        <DescriptionItem term="Visits">{0}</DescriptionItem>
      </DescriptionList>,
    );
    const values = screen.getAllByRole("definition");
    expect(values[0].querySelector('[aria-hidden="true"]')?.textContent).toBe("—");
    expect(values[0].querySelector(".sr-only")?.textContent).toBe("입력되지 않음");
    expect(values[1].querySelector(".sr-only")?.textContent).toBe("입력되지 않음");
    expect(values[2].textContent).toBe("0");
  });
});

it("keeps actions with the value and permits a field-specific empty state", () => {
  render(<DescriptionList><DescriptionItem term="Memo" empty="Unspecified" actions={<button>Edit</button>} /></DescriptionList>);
  expect(screen.getByRole("button").closest("dd")?.textContent).toContain("Unspecified");
});
