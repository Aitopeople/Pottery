import { Avatar } from "@/components/ui/avatar";
import { sample } from "@/lib/sample";

export default {
  title: "Data Display/Avatar",
  component: Avatar,
  args: { name: sample({ en: "Olivia Park", ko: "김하늘" }) },
  argTypes: { size: { options: ["sm", "md", "lg"] } },
};

export const Initials = {};
// Korean demonstration, kept in every language: Hangul names show two initials, Latin names one.
export const Sizes = {
  render: () => (
    <div className="flex items-center gap-sm">
      <Avatar name="김하늘" size="sm" />
      <Avatar name="이도윤" size="md" />
      <Avatar name="Park" size="lg" />
    </div>
  ),
};
