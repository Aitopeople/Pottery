import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";

export default {
  title: "Overlay/Popover",
  component: Popover,
};

export const Default = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="secondary" />}>배송 지연 사유</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>물류센터 출고 지연</PopoverTitle>
        <PopoverDescription>12월 7일 오후 입고분이 다음 날 오전에 출고된다.</PopoverDescription>
      </PopoverContent>
    </Popover>
  ),
};

export const Open = {
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger render={<Button variant="secondary" />}>정산 예정일</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>12월 15일 정산</PopoverTitle>
        <PopoverDescription>구매 확정 후 7일이 지나면 정산 대상이 된다.</PopoverDescription>
      </PopoverContent>
    </Popover>
  ),
};
