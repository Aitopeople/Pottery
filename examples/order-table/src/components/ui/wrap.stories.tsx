import { Badge } from "@/components/ui/badge";
import { Wrap } from "@/components/ui/wrap";
import { sample } from "@/lib/sample";

export default { title: "Layout/Wrap", component: Wrap };

export const Tags = {
  render: () => (
    <Wrap className="max-w-[16rem]">
      {sample({
        en: ["Paid", "Shipping", "Delayed", "Canceled", "Return requested", "Exchange", "Partial refund"],
        ko: ["결제 완료", "배송 중", "지연", "취소", "반품 요청", "교환", "부분 환불"],
      }).map((t) => (
        <Badge key={t}>{t}</Badge>
      ))}
    </Wrap>
  ),
};
