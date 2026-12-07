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
