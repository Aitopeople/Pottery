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
          <p className="mt-2xs text-body-sm text-fg-subtle">{sample({ en: "Operations · Handling 12 orders", ko: "운영팀 · 주문 12건 처리 중" })}</p>
        </HoverCardContent>
      </HoverCard>
      {sample({ en: " is reviewing this.", ko: "이 확인 중이다." })}
    </p>
  ),
};

export const Open = {
  render: () => (
    <p className="text-body-sm text-fg">
      {sample({ en: "Reviewer", ko: "검수자" })}{" "}
      <HoverCard defaultOpen>
        <HoverCardTrigger href="#">{reviewer}</HoverCardTrigger>
        <HoverCardContent>
          <p className="text-body-md font-semibold">{reviewer}</p>
          <p className="mt-2xs text-body-sm text-fg-subtle">{sample({ en: "Logistics · 40 shipments checked today", ko: "물류팀 · 오늘 출고 검수 40건" })}</p>
        </HoverCardContent>
      </HoverCard>
      {sample({ en: " approved this shipment.", ko: "이 출고를 승인했다." })}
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
        <p className="mt-2xs text-body-sm text-fg-subtle">{sample({ en: "Logistics · 40 shipments checked today", ko: "물류팀 · 오늘 출고 검수 40건" })}</p>
      </HoverCardContent>
    </HoverCard>
  );
}

export const FocusVisible = {
  render: () => (
    <p className="text-body-sm text-fg">
      {sample({ en: "Reviewer", ko: "검수자" })} <FocusedTrigger />
      {sample({ en: " approved this shipment.", ko: "이 출고를 승인했다." })}
    </p>
  ),
};
