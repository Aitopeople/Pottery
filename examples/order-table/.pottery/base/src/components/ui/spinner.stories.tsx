import { Spinner } from "@/components/ui/spinner";

export default {
  title: "Feedback/Spinner",
  component: Spinner,
  argTypes: { size: { options: ["sm", "md", "lg"] } },
  args: { size: "md" },
};

export const Default = {};
