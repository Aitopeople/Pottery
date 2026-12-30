import { Chip } from "@/components/ui/badge-chip";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { sample } from "@/lib/sample";

export default {
  title: "Data Display/Badge",
  component: Badge,
  args: { size: "md", variant: "soft", children: sample({ en: "In progress", ko: "진행 중" }) },
  argTypes: { size: { options: ["sm", "md", "lg"] }, variant: { options: ["soft", "outline"] }, tone: { options: ["neutral", "primary", "success", "warning", "danger", "info"] } },
};

export const LongLabel = {
  tags: ["reflow", "narrow"],
  render: () => (
    <div className="max-w-[12rem]" data-pottery-contain="">
      <Badge>{sample({ en: "Awaiting administrator approval", ko: "관리자 최종 승인 대기 중" })}</Badge>
    </div>
  ),
};

export const Neutral = { args: { tone: "neutral" } };
export const Tones = {
  render: () => (
    <div className="flex flex-wrap gap-xs">
      <Badge tone="neutral">{sample({ en: "Draft", ko: "임시 저장" })}</Badge>
      <Badge tone="primary">{sample({ en: "New", ko: "신규" })}</Badge>
      <Badge tone="info">{sample({ en: "In progress", ko: "진행 중" })}</Badge>
      <Badge tone="success">{sample({ en: "Complete", ko: "완료" })}</Badge>
      <Badge tone="warning">{sample({ en: "Delayed", ko: "지연" })}</Badge>
      <Badge tone="danger">{sample({ en: "Canceled", ko: "취소" })}</Badge>
    </div>
  ),
};

function Choice() {
  const [active, toggle] = React.useState(false);
  const [visible, show] = React.useState(true);
  return visible ? <Chip selected={active} onPress={() => toggle(!active)}
    onRemove={() => show(false)} removeLabel={sample({ en: "Remove jazz", ko: "재즈 삭제" })}>
    {sample({ en: "Jazz", ko: "재즈" })}
  </Chip> : <button type="button" onClick={() => show(true)}>{sample({ en: "Undo", ko: "되돌리기" })}</button>;
}

export const ChoiceChip = { render: () => <Choice /> };
