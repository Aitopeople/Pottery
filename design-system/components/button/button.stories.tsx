import { Button } from "@/components/ui/button";

export default {
  title: "Actions/Button",
  component: Button,
  args: { children: "저장" },
  argTypes: {
    variant: { options: ["primary", "secondary", "ghost", "danger"] },
    size: { options: ["sm", "md", "lg"] },
  },
};

export const Primary = { args: { variant: "primary" } };
export const Secondary = { args: { variant: "secondary" } };
export const Ghost = { args: { variant: "ghost" } };
export const Danger = { args: { variant: "danger", children: "삭제" } };
export const Disabled = { args: { disabled: true } };
export const Sizes = {
  render: () => (
    <div className="flex items-center gap-sm">
      <Button size="sm">작게</Button>
      <Button size="md">기본</Button>
      <Button size="lg">크게</Button>
    </div>
  ),
};
export const FocusVisible = { args: { autoFocus: true } };
export const Loading = { args: { disabled: true, focusableWhenDisabled: true, children: "저장 중…" } };
