import { Separator } from "@/components/ui/separator";

export default { title: "Foundation/Separator", component: Separator };

export const Both = {
  render: () => (
    <div className="flex max-w-[20rem] flex-col gap-sm text-body-sm">
      <span>주문 정보</span>
      <Separator />
      <div className="flex h-[1.25rem] items-center gap-sm">
        <span>배송</span>
        <Separator orientation="vertical" />
        <span>결제</span>
      </div>
    </div>
  ),
};
