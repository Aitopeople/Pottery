import { Badge } from "@/components/ui/badge";
import { Wrap } from "@/components/ui/wrap";

export default { title: "Layout/Wrap", component: Wrap };

export const Tags = {
  render: () => (
    <Wrap className="max-w-[16rem]">
      {["결제 완료", "배송 중", "지연", "취소", "반품 요청", "교환", "부분 환불"].map((t) => (
        <Badge key={t}>{t}</Badge>
      ))}
    </Wrap>
  ),
};
