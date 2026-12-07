import { Kbd } from "@/components/ui/kbd";

export default { title: "Foundation/Kbd", component: Kbd };

export const Shortcut = {
  render: () => (
    <span className="inline-flex items-center gap-2xs text-body-sm text-fg-subtle">
      검색 <Kbd>Ctrl</Kbd> <Kbd>K</Kbd>
    </span>
  ),
};
