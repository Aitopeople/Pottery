import { Bubble } from "@/components/ui/bubble";
import { sample } from "@/lib/sample";

export default {
  title: "Communication/Bubble",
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

export const Align = {
  tags: ["narrow"],
  render: () => <div className="flex flex-col gap-sm">
    <Bubble align="start">01</Bubble>
    <Bubble align="center">02</Bubble>
    <Bubble align="end">03</Bubble>
  </div>,
};

export const Tone = {
  render: () => <div className="flex flex-col gap-sm" dir="rtl">
    <Bubble tone="primary" align="start">{sample({ en: "First note", ko: "첫 메모" })}</Bubble>
    <Bubble tone="muted" align="end">{sample({ en: "Reply", ko: "답장" })}</Bubble>
    <Bubble tone="plain" corner="none">{sample({ en: "Summary", ko: "요약" })}</Bubble>
  </div>,
};

export const MarginNote = {
  args: {
    from: "editor", align: "end", unstyled: true, className: "w-fit max-w-full border-s-2 ps-sm italic wrap-anywhere",
    children: sample({ en: "Leave this line open.", ko: "이 줄은 비워 둡니다." }),
  },
};
