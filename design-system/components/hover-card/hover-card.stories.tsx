import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { sample } from "@/lib/sample";

const assignee = sample({ en: "Olivia Park", ko: "김하늘" });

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
          <p className="mt-2xs text-body-sm text-fg-subtle">{sample({ en: "Operations · Handling 12 orders", ko: "운영팀 · 주문 12건 처리 중" })}</p>
        </HoverCardContent>
      </HoverCard>
      {sample({ en: " is reviewing this.", ko: "이 확인 중이다." })}
    </p>
  ),
};
