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

export const Open = {
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger render={<Button variant="secondary" />}>{sample({ en: "Settlement date", ko: "정산 예정일" })}</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>{sample({ en: "Settles on Dec 15", ko: "12월 15일 정산" })}</PopoverTitle>
        <PopoverDescription>{sample({ en: "An order becomes eligible for settlement 7 days after the purchase is confirmed.", ko: "구매 확정 후 7일이 지나면 정산 대상이 된다." })}</PopoverDescription>
      </PopoverContent>
    </Popover>
  ),
};

/** `fit`: sized to its content with compact padding, for a calendar or a small set of choices. */
export const Fit = {
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger render={<Button variant="secondary" />}>{sample({ en: "Label color", ko: "라벨 색" })}</PopoverTrigger>
      <PopoverContent fit>
        <PopoverTitle>{sample({ en: "Label color", ko: "라벨 색" })}</PopoverTitle>
        <PopoverDescription>{sample({ en: "Blue · Green · Gray", ko: "파랑 · 초록 · 회색" })}</PopoverDescription>
      </PopoverContent>
    </Popover>
  ),
};
