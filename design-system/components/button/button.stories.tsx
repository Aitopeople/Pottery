import { Button } from "@/components/ui/button";
import { sample } from "@/lib/sample";

export default {
  title: "Actions/Button",
  component: Button,
  args: { children: sample({ en: "Save", ko: "저장" }) },
  argTypes: {
    variant: { options: ["primary", "secondary", "ghost", "danger"] },
    size: { options: ["sm", "md", "lg"] },
  },
};

export const Primary = { args: { variant: "primary" } };
export const Secondary = { args: { variant: "secondary" } };
export const Ghost = { args: { variant: "ghost" } };
export const Danger = { args: { variant: "danger", children: sample({ en: "Delete", ko: "삭제" }) } };
export const Disabled = { args: { disabled: true } };
export const Sizes = {
  render: () => (
    <div className="flex flex-wrap items-center gap-sm">
      <Button size="sm">{sample({ en: "Small", ko: "작게" })}</Button>
      <Button size="md">{sample({ en: "Default", ko: "기본" })}</Button>
      <Button size="lg">{sample({ en: "Large", ko: "크게" })}</Button>
    </div>
  ),
};
export const FocusVisible = { args: { autoFocus: true } };
export const Loading = { args: { disabled: true, focusableWhenDisabled: true, children: sample({ en: "Saving…", ko: "저장 중…" }) } };
