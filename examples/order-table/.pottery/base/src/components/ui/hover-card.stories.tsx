import { useEffect, useRef } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { sample } from "@/lib/sample";

const assignee = sample({ en: "Olivia Park", ko: "김하늘" });
const reviewer = sample({ en: "Daniel Lee", ko: "이도윤" });

export default {
  title: "Overlay/Hover Card",
  component: HoverCard,
};

export const Default = {
  render: () => (
    <p className="text-body-sm text-fg">
      {sample({ en: "Assignee", ko: "담당자" })}{" "}
      <HoverCard>
        <HoverCardTrigger href="#">{assignee}</HoverCardTrigger>
        <HoverCardContent>
          <p className="text-body-md font-semibold">{assignee}</p>
          <p className="mt-2xs text-body-sm text-fg-subtle">{sample({ en: "UX designer", ko: "UX 디자이너" })}</p>
        </HoverCardContent>
      </HoverCard>
      {sample({ en: " is updating the draft.", ko: "이 초안을 수정하고 있어요." })}
    </p>
  ),
};

export const Open = {
  tags: ["reflow"],
  render: () => (
    <p className="text-body-sm text-fg">
      {sample({ en: "Reviewer", ko: "검토자" })}{" "}
      <HoverCard defaultOpen>
        <HoverCardTrigger href="#">{reviewer}</HoverCardTrigger>
        <HoverCardContent>
          <p className="text-body-md font-semibold">{reviewer}</p>
          <p className="mt-2xs text-body-sm text-fg-subtle">{sample({ en: "Technical editor", ko: "기술 문서 편집자" })}</p>
        </HoverCardContent>
      </HoverCard>
      {sample({ en: " approved the draft.", ko: "이 초안을 승인했어요." })}
    </p>
  ),
};

function FocusedTrigger() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <HoverCard>
      <HoverCardTrigger ref={ref} href="#">
        {reviewer}
      </HoverCardTrigger>
      <HoverCardContent>
        <p className="text-body-md font-semibold">{reviewer}</p>
        <p className="mt-2xs text-body-sm text-fg-subtle">{sample({ en: "Technical editor", ko: "기술 문서 편집자" })}</p>
      </HoverCardContent>
    </HoverCard>
  );
}

export const FocusVisible = {
  render: () => (
    <p className="text-body-sm text-fg">
      {sample({ en: "Reviewer", ko: "검토자" })} <FocusedTrigger />
      {sample({ en: " approved the draft.", ko: "이 초안을 승인했어요." })}
    </p>
  ),
};
