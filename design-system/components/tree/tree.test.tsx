import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Tree, type TreeNode } from "@/components/ui/tree";

const items: TreeNode[] = [
  {
    id: "fashion",
    label: "Fashion",
    children: [
      { id: "top", label: "Tops" },
      { id: "shoes", label: "Shoes", children: [{ id: "sneakers", label: "Sneakers" }] },
    ],
  },
  { id: "food", label: "Food" },
];

const item = (name: string) => screen.getByRole("treeitem", { name });

describe("Tree keyboard", () => {
  it("enters on the selected item and moves with the up and down arrows", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Tree items={items} defaultExpanded={["fashion"]} selected="top" aria-label="Categories" />
        <button type="button">After</button>
      </>,
    );

    await user.tab();
    expect(document.activeElement).toBe(item("Tops"));
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(item("Shoes"));
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(document.activeElement).toBe(item("Fashion"));

    // The tree is one tab stop.
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "After" }));
  });

  it("expands with the right arrow, collapses or goes to the parent with the left arrow", async () => {
    const user = userEvent.setup();
    render(<Tree items={items} defaultExpanded={["fashion"]} selected="shoes" aria-label="Categories" />);

    await user.tab();
    const shoes = item("Shoes");
    expect(document.activeElement).toBe(shoes);
    expect(shoes.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("treeitem", { name: "Sneakers" })).toBeNull();

    await user.keyboard("{ArrowRight}");
    expect(shoes.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(shoes);

    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(item("Sneakers"));
    expect(item("Sneakers").getAttribute("aria-level")).toBe("3");

    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(shoes);
    await user.keyboard("{ArrowLeft}");
    expect(shoes.getAttribute("aria-expanded")).toBe("false");
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(item("Fashion"));
  });

  it("calls onSelect with Enter and Space", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Tree items={items} defaultExpanded={["fashion"]} onSelect={onSelect} aria-label="Categories" />);

    await user.tab();
    expect(document.activeElement).toBe(item("Fashion"));
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith(items[0].children![0]);
    await user.keyboard("{ArrowDown} ");
    expect(onSelect).toHaveBeenLastCalledWith(items[0].children![1]);
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it("opens the branches above the selected item, now and when the selection or the items change", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Tree items={items} selected="sneakers" aria-label="Categories" />);
    expect(item("Sneakers").getAttribute("aria-selected")).toBe("true");
    await user.tab();
    expect(document.activeElement).toBe(item("Sneakers"));

    // Closing a branch by hand stays closed while the selection is the same.
    await user.click(item("Fashion"));
    rerender(<Tree items={[...items]} selected="sneakers" aria-label="Categories" />);
    expect(screen.queryByRole("treeitem", { name: "Sneakers" })).toBeNull();
    rerender(<Tree items={items} selected="top" aria-label="Categories" />);
    expect(item("Tops").getAttribute("aria-selected")).toBe("true");

    rerender(<Tree key="late" items={[]} selected="sneakers" aria-label="Categories" />);
    rerender(<Tree key="late" items={items} selected="sneakers" aria-label="Categories" />);
    expect(item("Sneakers")).toBeTruthy();
  });

  it("swaps the left and right arrows in right-to-left text", async () => {
    const user = userEvent.setup();
    render(<div dir="rtl" style={{ direction: "rtl" }}><Tree items={items} aria-label="Categories" /></div>);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(item("Fashion").getAttribute("aria-expanded")).toBe("false");
    await user.keyboard("{ArrowLeft}");
    expect(item("Fashion").getAttribute("aria-expanded")).toBe("true");
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(item("Tops"));
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(item("Fashion").getAttribute("aria-expanded")).toBe("false");
  });

  it("jumps to the first and last visible item with Home and End, and to an item by typing its first letters", async () => {
    const user = userEvent.setup();
    render(<Tree items={items} defaultExpanded={["fashion", "shoes"]} aria-label="Categories" />);
    await user.tab();
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(item("Food"));
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(item("Fashion"));
    await user.keyboard("s");
    expect(document.activeElement).toBe(item("Shoes"));
    await user.keyboard("s");
    expect(document.activeElement).toBe(item("Sneakers")); // the same letter again moves to the next match
    await user.keyboard("t");
    expect(document.activeElement).toBe(item("Sneakers")); // "st" matches nothing: focus stays
  });


  it("draws the branch chevron as a hidden inline SVG", () => {
    render(<Tree items={items} aria-label="Categories" />);
    expect(item("Fashion").textContent).toBe("Fashion");
    expect(item("Fashion").querySelector("[aria-hidden] svg")).not.toBeNull();
  });
});

describe("Tree selection from outside", () => {
  it("takes the Tab stop to the newly selected item", async () => {
    const user = userEvent.setup();
    const items = [{ id: "a", label: "A" }, { id: "b", label: "B" }];
    const { rerender } = render(<Tree items={items} selected="a" aria-label="Pages" />);
    rerender(<Tree items={items} selected="b" aria-label="Pages" />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("treeitem", { name: "B" }));
  });
});
