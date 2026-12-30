import { branchSelection } from "@/components/ui/tree-propagation";
import * as React from "react";
import { Tree } from "@/components/ui/tree";
import { sample } from "@/lib/sample";

const categories = [
  {
    id: "fashion",
    label: sample({ en: "Fashion", ko: "패션" }),
    children: [
      { id: "top", label: sample({ en: "Tops", ko: "상의" }) },
      { id: "bottom", label: sample({ en: "Bottoms", ko: "하의" }) },
      {
        id: "shoes",
        label: sample({ en: "Shoes", ko: "신발" }),
        children: [
          { id: "sneakers", label: sample({ en: "Sneakers", ko: "스니커즈" }) },
          { id: "boots", label: sample({ en: "Boots", ko: "부츠" }) },
        ],
      },
    ],
  },
  {
    id: "living",
    label: sample({ en: "Home", ko: "리빙" }),
    children: [
      { id: "kitchen", label: sample({ en: "Kitchen", ko: "주방" }) },
      { id: "bath", label: sample({ en: "Bath", ko: "욕실" }) },
    ],
  },
  { id: "food", label: sample({ en: "Food", ko: "식품" }) },
];

export default {
  title: "Data Display/Tree",
  component: Tree,
  args: { items: categories, defaultExpanded: ["fashion"], selected: "top", "aria-label": sample({ en: "Categories", ko: "카테고리" }), className: "max-w-[16rem]" },
};

export const Default = {
  keyboardFlow: () => {
    const branch = { role: "treeitem", name: sample({ en: "Shoes", ko: "신발" }) };
    return [
      { press: "Tab" }, { expectFocus: { role: "treeitem", name: sample({ en: "Tops", ko: "상의" }), selected: true } },
      { press: "ArrowDown" }, { press: "ArrowDown" }, { expectFocus: { ...branch, expanded: false } },
      { press: "ArrowRight" }, { expectFocus: { ...branch, expanded: true } },
      { press: "ArrowLeft" }, { expectFocus: { ...branch, expanded: false } },
    ];
  },
};

export const Collapsed = { args: { defaultExpanded: [], selected: undefined } };

export const FocusVisible = {
  render: (args: Parameters<typeof Tree>[0]) => (
    <div ref={(el) => el?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')?.focus()}>
      <Tree {...args} />
    </div>
  ),
};

/** `selected` sits inside a branch that `defaultExpanded` leaves out: the branches above it open. */
export const SelectedInClosedBranch = {
  args: { selected: "sneakers" },
  render: (args: Parameters<typeof Tree>[0]) => (
    <div ref={(el) => el?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')?.focus()}>
      <Tree {...args} />
    </div>
  ),
};

function CategoryChoices() {
  const [ids, select] = React.useState<string[]>([]);
  return <Tree items={categories} defaultExpanded={["fashion"]} expansionTrigger="icon"
    aria-label={sample({ en: "Categories", ko: "분류" })} selectedIds={ids}
    onSelectedIdsChange={(next, node) => select(branchSelection(categories, ids, node.id,
      next.includes(node.id), { parents: true, descendants: true }))} />;
}

export const BranchChoices = { render: () => <CategoryChoices /> };

function BrowseBranches() {
  const [selected, select] = React.useState("top");
  return <Tree items={categories} defaultExpanded={["fashion"]} selected={selected}
    aria-label={sample({ en: "Categories", ko: "카테고리" })} className="max-w-[18rem]"
    expansionTrigger="icon" disclosureSide="end" indent="1rem" rowClassName="min-h-9 pointer-coarse:min-h-touch"
    onSelect={node => select(node.id)} />;
}

export const TrailingDisclosure = { tags: ["reflow"], render: () => <BrowseBranches /> };
