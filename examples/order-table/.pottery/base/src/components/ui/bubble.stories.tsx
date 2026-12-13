import { Bubble } from "@/components/ui/bubble";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Bubble",
  component: Bubble,
  args: { children: sample({ en: "What's on my calendar today?", ko: "오늘 일정을 알려 주세요." }) },
  argTypes: { from: { options: ["user", "assistant"] } },
};

export const User = { args: { from: "user" } };
export const LongLink = {
  tags: ["reflow"],
  args: { from: "user", children: "https://example.org/documents/2026/12/weekly-research-notes-for-the-design-team" },
};

export const Assistant = {
  args: {
    from: "assistant",
    children: sample({ en: "You have a team meeting at 10 AM and a design review at 2 PM.", ko: "오전 10시에 팀 회의가 있고, 오후 2시에 디자인 리뷰가 있어요." }),
  },
};
