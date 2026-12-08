import { useEffect, useRef } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";

export default {
  title: "Overlay/Hover Card",
  component: HoverCard,
};

export const Default = {
  render: () => (
    <p className="text-body-sm text-fg">
      담당자{" "}
      <HoverCard>
        <HoverCardTrigger href="#">김하늘</HoverCardTrigger>
        <HoverCardContent>
          <p className="text-body-md font-semibold">김하늘</p>
          <p className="mt-2xs text-body-sm text-fg-subtle">운영팀 · 주문 12건 처리 중</p>
        </HoverCardContent>
      </HoverCard>
      이 확인 중이다.
    </p>
  ),
};

export const Open = {
  render: () => (
    <p className="text-body-sm text-fg">
      검수자{" "}
      <HoverCard defaultOpen>
        <HoverCardTrigger href="#">이도윤</HoverCardTrigger>
        <HoverCardContent>
          <p className="text-body-md font-semibold">이도윤</p>
          <p className="mt-2xs text-body-sm text-fg-subtle">물류팀 · 오늘 출고 검수 40건</p>
        </HoverCardContent>
      </HoverCard>
      이 출고를 승인했다.
    </p>
  ),
};

function FocusedTrigger() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <HoverCard>
      <HoverCardTrigger ref={ref} href="#">
        이도윤
      </HoverCardTrigger>
      <HoverCardContent>
        <p className="text-body-md font-semibold">이도윤</p>
        <p className="mt-2xs text-body-sm text-fg-subtle">물류팀 · 오늘 출고 검수 40건</p>
      </HoverCardContent>
    </HoverCard>
  );
}

export const FocusVisible = {
  render: () => (
    <p className="text-body-sm text-fg">
      검수자 <FocusedTrigger />이 출고를 승인했다.
    </p>
  ),
};
