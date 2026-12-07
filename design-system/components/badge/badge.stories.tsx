import { Badge } from "@/components/ui/badge";

export default {
  title: "Data Display/Badge",
  component: Badge,
  args: { children: "배송 중" },
  argTypes: { tone: { options: ["neutral", "primary", "success", "warning", "danger", "info"] } },
};

export const Neutral = { args: { tone: "neutral" } };
export const Tones = {
  render: () => (
    <div className="flex flex-wrap gap-xs">
      <Badge tone="neutral">임시 저장</Badge>
      <Badge tone="primary">신규</Badge>
      <Badge tone="info">배송 중</Badge>
      <Badge tone="success">배송 완료</Badge>
      <Badge tone="warning">지연</Badge>
      <Badge tone="danger">취소</Badge>
    </div>
  ),
};
