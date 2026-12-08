import { Tree } from "@/components/ui/tree";

const categories = [
  { id: "fashion", label: "패션", children: [{ id: "top", label: "상의" }, { id: "bottom", label: "하의" }, { id: "shoes", label: "신발", children: [{ id: "sneakers", label: "스니커즈" }, { id: "boots", label: "부츠" }] }] },
  { id: "living", label: "리빙", children: [{ id: "kitchen", label: "주방" }, { id: "bath", label: "욕실" }] },
  { id: "food", label: "식품" },
];

export default {
  title: "Data Display/Tree",
  component: Tree,
  args: { items: categories, defaultExpanded: ["fashion"], selected: "top", "aria-label": "카테고리", className: "max-w-[16rem]" },
};

export const Default = {};

export const Collapsed = { args: { defaultExpanded: [], selected: undefined } };

export const FocusVisible = {
  render: (args: Parameters<typeof Tree>[0]) => (
    <div ref={(el) => el?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')?.focus()}>
      <Tree {...args} />
    </div>
  ),
};
