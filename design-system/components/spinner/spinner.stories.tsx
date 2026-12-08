import { Spinner } from "@/components/ui/spinner";

export default {
  title: "Feedback/Spinner",
  component: Spinner,
  argTypes: { size: { options: ["sm", "md", "lg"] } },
  args: { size: "md" },
};

export const Default = {};
export const Sizes = {
  render: () => (
    <div className="flex items-center gap-sm">
      <Spinner size="sm" label="작게 불러오는 중" />
      <Spinner size="md" label="기본 크기로 불러오는 중" />
      <Spinner size="lg" label="크게 불러오는 중" />
    </div>
  ),
};
