import { Spinner } from "@/components/ui/spinner";
import { sample } from "@/lib/sample";

export default {
  title: "Feedback/Spinner",
  component: Spinner,
  argTypes: { size: { options: ["sm", "md", "lg"] } },
  args: { size: "md", label: sample({ en: "Loading", ko: "불러오는 중" }) },
};

export const Default = {};
