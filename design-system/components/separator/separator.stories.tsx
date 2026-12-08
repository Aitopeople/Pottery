import { Separator } from "@/components/ui/separator";
import { sample } from "@/lib/sample";

export default { title: "Foundation/Separator", component: Separator };

export const Both = {
  render: () => (
    <div className="flex max-w-[20rem] flex-col gap-sm text-body-sm">
      <span>{sample({ en: "Order info", ko: "주문 정보" })}</span>
      <Separator />
      <div className="flex h-[1.25rem] items-center gap-sm">
        <span>{sample({ en: "Shipping", ko: "배송" })}</span>
        <Separator orientation="vertical" />
        <span>{sample({ en: "Payment", ko: "결제" })}</span>
      </div>
    </div>
  ),
};
