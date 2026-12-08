import { Spinner } from "@/components/ui/spinner";
import { sample } from "@/lib/sample";

export default {
  title: "Feedback/Spinner",
  component: Spinner,
  argTypes: { size: { options: ["sm", "md", "lg"] } },
  args: { size: "md", label: sample({ en: "Loading", ko: "불러오는 중" }) },
};

export const Default = {};
export const Sizes = {
  render: () => (
    <div className="flex items-center gap-sm">
      <Spinner size="sm" label={sample({ en: "Loading, small", ko: "작게 불러오는 중" })} />
      <Spinner size="md" label={sample({ en: "Loading, default size", ko: "기본 크기로 불러오는 중" })} />
      <Spinner size="lg" label={sample({ en: "Loading, large", ko: "크게 불러오는 중" })} />
    </div>
  ),
};
