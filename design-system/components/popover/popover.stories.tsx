import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { sample } from "@/lib/sample";

export default {
  title: "Overlay/Popover",
  component: Popover,
};

export const Default = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="secondary" />}>{sample({ en: "Why is shipping delayed?", ko: "배송 지연 사유" })}</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>{sample({ en: "Fulfillment center outbound delay", ko: "물류센터 출고 지연" })}</PopoverTitle>
        <PopoverDescription>
          {sample({ en: "Stock received on the afternoon of Dec 7 ships the next morning.", ko: "12월 7일 오후 입고분이 다음 날 오전에 출고된다." })}
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  ),
};
